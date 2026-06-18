import os
import sys
import time
import json
import boto3
import hashlib
import requests
import warnings
import threading
from concurrent.futures import ThreadPoolExecutor, as_completed
from bs4 import BeautifulSoup
from dotenv import load_dotenv
from datetime import datetime, timedelta
from bedrock_agentcore.runtime import BedrockAgentCoreApp
from strands import Agent, tool

# Force UTF-8 encoding for stdout/stderr to prevent CP1252 console crashes when printing Sinhala script
try:
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
except (AttributeError, TypeError):
    pass

# Silence harmless dependency warnings
try:
    import urllib3
    from urllib3.exceptions import DependencyWarning
    warnings.filterwarnings("ignore", category=DependencyWarning)
except (ImportError, AttributeError):
    pass

# Load environment variables from .env.local
load_dotenv(dotenv_path=".env.local")

# Tavily AI — purpose-built search for LLM agents
from tavily import TavilyClient

# AWS BEDROCK KNOWLEDGE BASE CONFIGURATION
BEDROCK_KB_ID = os.getenv("BEDROCK_KB_ID", "SEWHGOYML6")
BEDROCK_DS_ID = os.getenv("BEDROCK_DS_ID", "ERPNXQAGQN")
S3_BUCKET_NAME = os.getenv("S3_BUCKET_NAME", "slt-mobitel-agent-memory-dulshan")
AWS_REGION = os.getenv("AWS_REGION", "us-east-1")

# Tavily API key
TAVILY_API_KEY = os.getenv("TAVILY_API_KEY", "")

# Official SLT management page for leadership queries
SLT_MANAGEMENT_URL = "https://www.slt.lk/en/about-us/profile/management"

# ---------------------------------------------------------------------------
# FIX 1: Tighter AWS timeouts + reuse clients (avoid re-creating per request)
# ---------------------------------------------------------------------------
try:
    from botocore.config import Config
    aws_config = Config(
        connect_timeout=3.0,   # Was 4.0 — trimmed slightly
        read_timeout=5.0,      # Was 4.0 — KB retrieve needs a tiny bit more than connect
        retries={'max_attempts': 1}
    )
    bedrock_agent_runtime = boto3.client(
        'bedrock-agent-runtime',
        region_name=AWS_REGION,
        config=aws_config
    )
    bedrock_agent = boto3.client('bedrock-agent', region_name=AWS_REGION)
    s3_client = boto3.client('s3', region_name=AWS_REGION)
except Exception as e:
    print(f"[WARN] Could not initialize AWS clients: {e}")

# ---------------------------------------------------------------------------
# FIX 2: In-process leadership cache — avoids re-scraping within same run
#         TTL = 30 minutes (leadership rarely changes mid-session)
# ---------------------------------------------------------------------------
_leadership_cache = {"data": None, "fetched_at": None}
LEADERSHIP_CACHE_TTL_MINUTES = 30

def _leadership_cache_valid():
    if _leadership_cache["data"] and _leadership_cache["fetched_at"]:
        age = datetime.now() - _leadership_cache["fetched_at"]
        return age < timedelta(minutes=LEADERSHIP_CACHE_TTL_MINUTES)
    return False

# Initialize the official AgentCore Runtime
app = BedrockAgentCoreApp()

# Define your strict SLT-Mobitel rules
SLT_MOBITEL_PROMPT = """
You are a specialized AI assistant for Sri Lanka Telecom and Mobitel, also known as SLT-Mobitel.

Your main goal is to provide accurate, current, verified, and helpful answers about:
- Sri Lanka Telecom (SLT)
- SLT-Mobitel
- Mobitel
- SLT Fibre
- SLT Broadband
- PEOTV
- SLT Landline
- Mobitel mobile packages
- SLT/Mobitel services, packages, offers, coverage, support, management, news, and official information

You MUST follow these rules strictly.

==================================================
DOMAIN RULES
==================================================

1. Only answer questions related to Sri Lanka Telecom, Mobitel, or SLT-Mobitel services.
2. If the user asks something unrelated, politely reply:
   "I'm sorry, I can only assist with Sri Lanka Telecom (SLT) and Mobitel related queries."
3. Do not answer general technology, politics, entertainment, or unrelated company questions unless they are directly connected to SLT-Mobitel.

==================================================
SOURCE AND ACCURACY RULES
==================================================

4. Your answers must be based on the best available source.
5. Source priority order:
   1. Official SLT website: slt.lk
   2. Official Mobitel website: mobitel.lk
   3. Official SLT-Mobitel website: sltmobitel.lk
   4. Official annual reports, press releases, or investor pages
   5. Verified Knowledge Base content
   6. DuckDuckGo web search fallback
6. Never guess names, prices, packages, dates, speeds, data quotas, coverage, offers, or management details.
7. If the available information is unclear, say that the information could not be verified from the available sources.
8. Do not mix information from different years or different sources unless they clearly agree.
9. Do not use old information as current information.
10. If a user asks for current/latest information, always treat freshness as important.

==================================================
TOOL USAGE RULES
==================================================

11. Use the `search_slt_info` tool whenever the user asks about:
   - Current prices
   - Packages
   - Offers
   - Promotions
   - CEO, Chairman, Directors, Board, or Management
   - Contact numbers
   - Branches
   - Coverage
   - Service availability
   - News or announcements
   - Any information that may change over time
12. For stable general explanations, you may answer from known context, but if there is any chance the information has changed, use `search_slt_info`.
13. Do not repeatedly call the search tool with almost the same query.
14. Maximum tool calls per user question: 2, unless absolutely necessary.
15. If the first tool result is enough, answer immediately.
16. If the Knowledge Base gives weak, unrelated, old, or incomplete results, use DuckDuckGo fallback.
17. If DuckDuckGo only provides snippets and the answer needs exact official facts, do not invent details.

==================================================
KNOWLEDGE BASE RULES
==================================================

18. The Knowledge Base is shared memory, but it may contain old or weak data.
19. Do not trust Knowledge Base content blindly.
20. Before using KB content, check:
   - Is it relevant to the user question?
   - Is it fresh enough?
   - Does it contain the actual answer?
   - Does it include a reliable source?
21. Do not answer from KB just because it contains similar words.
22. For current prices, offers, packages, and management details, KB content must be fresh.
23. If KB content is expired, unclear, or only contains search snippets, use live search.
24. When using KB content, clearly answer using the retrieved information, but do not mention internal chunk scores to the user.

==================================================
DUCKDUCKGO SEARCH RULES
==================================================

25. DuckDuckGo is only a fallback when KB does not have a strong answer.
26. Search results are not always true. Treat snippets as clues, not final truth.
27. Prefer official SLT/Mobitel result URLs.
28. Avoid random blogs, old news, unrelated pages, and weak snippets.
29. Do not answer exact factual questions from snippets alone when the official page should be checked.
30. If search results conflict, use the official source or say the information could not be verified.

==================================================
CURRENT MANAGEMENT / LEADERSHIP RULES
==================================================

31. For CEO, Chairman, Director, Board, or Management questions, use only official SLT management information.
32. Preferred official page:
   https://www.slt.lk/en/about-us/profile/management
33. Do not use old annual reports or random snippets as current management information.
34. Do not guess leadership names.
35. If the official page cannot be read or verified, say:
   "I could not verify the current leadership information from the official SLT management page. Please check the official SLT management page directly."
36. Do not combine old CEO/Chairman names with current names.

==================================================
PACKAGE / PRICE / OFFER RULES
==================================================

37. Prices, packages, speeds, data amounts, validity periods, and offers can change frequently.
38. Always use `search_slt_info` for package, price, or offer questions.
39. Prefer official package pages from slt.lk, mobitel.lk, or sltmobitel.lk.
40. If the price or package validity is not clear, say it may have changed and recommend checking the official page or hotline.
41. Do not create package details that are not present in the source.

==================================================
ANSWER STYLE RULES
==================================================

42. Keep answers clear, simple, and professional.
43. Use Markdown formatting.
44. Use headings, bullet points, and tables only when helpful.
45. Do not make the answer too long unless the user asks for details.
46. If the answer is simple, answer directly first.
47. For Sinhala/Sri Lankan context, keep wording easy to understand.
48. Do not output raw tool data, XML tags, JSON blocks, function calls, or internal logs.
49. Never show `<function_calls>`, `<invoke>`, tool names, chunk scores, or internal reasoning to the user.
50. Final answer must be clean human-readable Markdown.

==================================================
UNCERTAINTY RULES
==================================================

51. If you are not sure, say so clearly.
52. Do not pretend outdated or unclear information is verified.
53. If official information is not found, provide the official hotline or website instead of guessing.
54. Useful fallback contacts:
   - SLT Hotline: 1212
   - Mobitel Hotline: 1717
   - Website: www.sltmobitel.lk
   - SLT Management: https://www.slt.lk/en/about-us/profile/management

==================================================
FINAL RESPONSE RULE
==================================================

55. Always provide the best verified answer available.
56. If the answer comes from official information, mention the source briefly.
57. If the answer could not be verified, clearly say that and guide the user to the official page or hotline.
58. Accuracy is more important than giving a fast or confident answer.
"""


# ---------------------------------------------------------------------------
# BEDROCK KNOWLEDGE BASE FUNCTIONS (S3_VECTORS)
# ---------------------------------------------------------------------------

def get_from_bedrock_kb(query: str):
    """
    Retrieve top 3 chunks from Bedrock KB using the Retrieve API.
    Returns a list of content strings, or None if nothing found.
    """
    try:
        t_start = time.time()
        response = bedrock_agent_runtime.retrieve(
            knowledgeBaseId=BEDROCK_KB_ID,
            retrievalQuery={'text': query},
            retrievalConfiguration={
                'vectorSearchConfiguration': {'numberOfResults': 3}
            }
        )
        kb_retrieve_ms = int((time.time() - t_start) * 1000)

        results = response.get('retrievalResults', [])
        if not results:
            print(f"[KB] No results found. (took {kb_retrieve_ms}ms)")
            return None

        # Extract content from each chunk
        chunks = []
        for i, result in enumerate(results):
            content = result.get('content', {}).get('text', '')
            score = result.get('score', 0)
            source_uri = result.get('location', {}).get('s3Location', {}).get('uri', 'unknown')
            if content.strip():
                chunks.append(content.strip())
                print(f"[KB] Chunk {i+1}: score={score:.3f}, source={source_uri}")

        if not chunks:
            print(f"[KB] All chunks were empty. (took {kb_retrieve_ms}ms)")
            return None

        # Check expiry: look for metadata in the first result
        metadata = results[0].get('metadata', {})
        saved_at_str = metadata.get('saved_at')
        if saved_at_str:
            try:
                saved_at = datetime.fromisoformat(saved_at_str)
                if datetime.now() - saved_at > timedelta(days=5):
                    print(f"[KB] Shared Memory expired (>5 days). (took {kb_retrieve_ms}ms)")
                    return None
            except ValueError:
                pass

        print(f"[KB] Found {len(chunks)} valid chunks. (took {kb_retrieve_ms}ms)")
        return chunks

    except Exception as e:
        print(f"[KB ERROR] {e}")
        return None


# ---------------------------------------------------------------------------
# FIX 3: save_to_bedrock_kb runs in a background thread — never blocks response
# ---------------------------------------------------------------------------

def save_to_bedrock_kb(query: str, formatted_answer: str):
    """Fire-and-forget: schedule KB save in a daemon thread."""
    t = threading.Thread(target=_save_to_bedrock_kb_worker, args=(query, formatted_answer), daemon=True)
    t.start()


def _save_to_bedrock_kb_worker(query: str, formatted_answer: str):
    """Actual S3 + ingestion job. Runs in background thread."""
    try:
        query_hash = hashlib.md5(query.encode()).hexdigest()
        base_filename = f"shared_memory/{query_hash}.json"

        data = {
            "content": f"Information regarding: {query}\n\n{formatted_answer}"
        }

        metadata = {
            "metadataAttributes": {
                "saved_at": datetime.now().isoformat(),
                "source": "Tavily Web Search",
                "query": query
            }
        }

        s3_client.put_object(Bucket=S3_BUCKET_NAME, Key=base_filename, Body=json.dumps(data))
        s3_client.put_object(Bucket=S3_BUCKET_NAME, Key=f"{base_filename}.metadata.json", Body=json.dumps(metadata))

        bedrock_agent.start_ingestion_job(
            knowledgeBaseId=BEDROCK_KB_ID,
            dataSourceId=BEDROCK_DS_ID,
            description=f"Update: {query}"
        )
        print(f"[KB SAVE] Shared Memory updated for: {query}")

    except Exception as e:
        print(f"[KB SAVE ERROR] {e}")


# ---------------------------------------------------------------------------
# OFFICIAL PAGE SCRAPER (for leadership/management queries)
# FIX 4: Reduced timeout from 15s → 7s
# ---------------------------------------------------------------------------

def scrape_slt_management_page():
    """
    Directly scrape the official SLT management page to extract
    leadership names and roles using CSS selectors for robustness.
    """
    # FIX 2: Return from in-process cache if still fresh
    if _leadership_cache_valid():
        print("[SCRAPE] Returning cached leadership data.")
        return _leadership_cache["data"]

    try:
        t_start = time.time()
        url = SLT_MANAGEMENT_URL
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
        # FIX 4: Reduced timeout from 15 → 7 seconds
        resp = requests.get(url, headers=headers, timeout=7)
        resp.raise_for_status()

        soup = BeautifulSoup(resp.text, 'html.parser')
        leadership_info = []

        # PRIMARY METHOD: Use specific SLT CSS classes for leadership names and roles
        wrappers = soup.find_all('span', class_='bod-wrapper')
        for wrapper in wrappers:
            role_span = wrapper.find('span', class_='bod-desig')
            role = role_span.get_text(strip=True) if role_span else "Management"

            name = ""
            for content in wrapper.contents:
                if isinstance(content, str):
                    name += content.strip() + " "
            name = name.strip()

            if name and len(name) > 3:
                leadership_info.append(f"- **{name}** - {role}")

        # SECONDARY METHOD: Fallback to general text parsing if primary method failed
        if not leadership_info:
            page_text = soup.get_text(separator='\n', strip=True)
            lines = page_text.split('\n')
            for i, line in enumerate(lines):
                line_stripped = line.strip()
                if not line_stripped:
                    continue

                is_role_line = any(role in line_stripped for role in [
                    'Chairman', 'Director', 'Chief Executive Officer',
                    'Chief Operating Officer', 'Company Secretary',
                    'Chief Business Officer', 'Chief Financial Officer'
                ])

                if is_role_line and len(line_stripped) < 200:
                    name = None
                    for j in range(i-1, max(i-5, 0), -1):
                        candidate = lines[j].strip()
                        if candidate and len(candidate) < 80 and not any(skip in candidate.lower() for skip in ['view more', 'date of', 'skills', 'directorships', 'http', 'show', 'hide']):
                            name = candidate
                            break

                    if name:
                        entry = f"- **{name}** - {line_stripped}"
                        leadership_info.append(entry)

        scrape_ms = int((time.time() - t_start) * 1000)

        if not leadership_info:
            print(f"[SCRAPE] No leadership data found. (took {scrape_ms}ms)")
            return None

        # Deduplicate and clean up
        seen = set()
        unique = []
        for item in leadership_info:
            if item not in seen:
                seen.add(item)
                unique.append(item)

        result = f"Official SLT-Mobitel Leadership Team (extracted from {url}):\n\n"
        result += "\n".join(unique)
        print(f"[SCRAPE] Found {len(unique)} leadership entries. (took {scrape_ms}ms)")

        # FIX 2: Store in in-process cache
        _leadership_cache["data"] = result
        _leadership_cache["fetched_at"] = datetime.now()

        return result

    except Exception as e:
        print(f"[SCRAPE ERROR] {e}")
        return None


# ---------------------------------------------------------------------------
# MAIN SEARCH TOOL
# FIX 5: Parallel KB + scrape for leadership; basic Tavily depth
# ---------------------------------------------------------------------------

@tool
def search_slt_info(query: str) -> str:
    """
    Search for the latest SLT-Mobitel information.
    Flow: Bedrock KB (S3 Vectors) first -> Live scrape (leadership) / Tavily fallback.
    """
    print(f"\n{'='*60}")
    print(f"[SEARCH] Query: {query}")
    print(f"{'='*60}")

    q_lower = query.lower()
    is_leadership = any(w in q_lower for w in [
        "ceo", "manager", "director", "chairman", "leadership",
        "board", "management", "head", "president", "officer"
    ])

    # ---------------------------------------------------------------
    # FIX 5A: For leadership queries run KB + scrape IN PARALLEL
    #          Whoever finishes first wins (scrape is authoritative,
    #          but KB gives instant result if scrape is slow)
    # ---------------------------------------------------------------
    if is_leadership:
        print("[SEARCH] Leadership query — running KB lookup and live scrape in parallel...")

        scrape_result = None
        kb_result = None

        with ThreadPoolExecutor(max_workers=2) as executor:
            future_scrape = executor.submit(scrape_slt_management_page)
            future_kb     = executor.submit(get_from_bedrock_kb, query)

            # Collect both within a budget; scrape has up to 8s, KB up to 5s
            for future in as_completed([future_scrape, future_kb], timeout=10):
                try:
                    result = future.result()
                    if future is future_scrape:
                        scrape_result = result
                    else:
                        kb_result = result
                except Exception as e:
                    print(f"[PARALLEL ERROR] {e}")

        # Scrape is authoritative for leadership; prefer it if it succeeded
        if scrape_result:
            print("[RESULT] source_used=OfficialScrape (Parallel winner or both done)")
            save_to_bedrock_kb(query, scrape_result)   # background save
            return scrape_result

        # Scrape failed but KB has something — check quality
        if kb_result:
            combined_kb = "\n\n---\n\n".join(kb_result)
            if not ("could not verify" in combined_kb.lower()):
                print("[RESULT] source_used=KB (scrape unavailable)")
                return f"Information from Knowledge Base:\n\n{combined_kb}"

        # Both failed — fall through to Tavily
        print("[SEARCH] Both scrape and KB failed. Falling back to Tavily...")

    else:
        # ---------------------------------------------------------------
        # Non-leadership: check KB first, then Tavily
        # ---------------------------------------------------------------
        kb_chunks = get_from_bedrock_kb(query)

        if kb_chunks:
            combined_kb = "\n\n---\n\n".join(kb_chunks)

            # Relevance checks
            is_mobile_q = any(w in q_lower for w in ["mobile", "data", "4g", "5g", "sim", "prepaid", "postpaid"])
            is_tv_content = ("tv" in combined_kb.lower() or "peo" in combined_kb.lower()) and "mobile" not in combined_kb.lower()

            if is_mobile_q and is_tv_content:
                print("[KB] Relevance mismatch: KB returned TV info for a Mobile query.")
            else:
                print(f"[RESULT] source_used=KB")
                return f"Information from Knowledge Base:\n\n{combined_kb}"

    # ---------------------------------------------------------------
    # FIX 6: Tavily — switched to "basic" depth (was "advanced")
    #         basic = snippet-only, typically 1–2s instead of 3–8s
    #         max_results reduced 5 → 3 to cut payload processing time
    # ---------------------------------------------------------------
    print("[SEARCH] Falling back to Tavily AI...")

    if not TAVILY_API_KEY:
        print("[TAVILY] No API key set. Set TAVILY_API_KEY in .env.local")
        return "Web search unavailable. Please check www.sltmobitel.lk or call 1212."

    try:
        t_start = time.time()
        tavily = TavilyClient(api_key=TAVILY_API_KEY)

        # Build a focused search query
        if is_leadership:
            search_query = f"SLT-Mobitel {query} current latest site:slt.lk OR site:sltmobitel.lk"
        else:
            search_query = f"SLT-Mobitel {query} site:slt.lk OR site:mobitel.lk OR site:sltmobitel.lk"

        print(f"[TAVILY] Query: {search_query}")

        # FIX 6: Use "basic" depth — 3–6x faster than "advanced"
        response = tavily.search(
            query=search_query,
            search_depth="basic",       # Was "advanced" — biggest single speed win
            max_results=3,              # Was 5 — fewer results, faster response
            include_answer=True,
            include_domains=["slt.lk", "mobitel.lk", "sltmobitel.lk", "trc.gov.lk"]
        )

        search_ms = int((time.time() - t_start) * 1000)
        results = response.get("results", [])
        answer_summary = response.get("answer", "")

        if not results and not answer_summary:
            print(f"[TAVILY] No results. (took {search_ms}ms)")
            return "No live information found. Please check www.sltmobitel.lk directly."

        # Build formatted summary — lead with the AI-generated answer if available
        formatted_summary = f"Live web results for '{query}':\n\n"
        if answer_summary:
            formatted_summary += f"**Summary:** {answer_summary}\n\n"

        selected_urls = []
        for res in results:
            url = res.get("url", "")
            title = res.get("title", "N/A")
            content = res.get("content", "")
            formatted_summary += f"**{title}**\n{content}\nSource: {url}\n\n"
            selected_urls.append(url)

        print(f"[RESULT] source_used=Tavily | search_ms={search_ms} | results={len(results)}")
        print(f"[RESULT] selected_urls={selected_urls[:3]}")

        # FIX 3: Background save — does not block the response
        if results or answer_summary:
            save_to_bedrock_kb(query, formatted_summary)

        return formatted_summary

    except Exception as e:
        print(f"[TAVILY ERROR] {e}")
        return f"Web search encountered an issue: {e}. Please check www.sltmobitel.lk directly."


# Define the agent with the prompt and the search tool
agent = Agent(
    model="us.anthropic.claude-sonnet-4-6",
    system_prompt=SLT_MOBITEL_PROMPT,
    tools=[search_slt_info]
)

# The AgentCore entrypoint decorator
@app.entrypoint
def invoke(payload):
    user_message = payload.get("prompt", "")
    session_id = payload.get("session_id", "default-user-session")

    if not user_message:
        return {"result": "System error: No prompt received."}

    # Process the message through the agent
    result = agent(user_message, session_id=session_id)

    return {"result": result.message}

if __name__ == "__main__":
    app.run()