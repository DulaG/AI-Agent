import time
from bedrock_agentcore.runtime import BedrockAgentCoreApp
from strands import Agent, tool

# Handle the library rename warning gracefully
try:
    from ddgs import DDGS
except ImportError:
    from duckduckgo_search import DDGS

# Initialize the official AgentCore Runtime
app = BedrockAgentCoreApp()

# Define your strict SLT-Mobitel rules AND the Data Dictionary
SLT_MOBITEL_PROMPT = """You are a specialized AI assistant for Sri Lanka Telecom and Mobitel (SLT-Mobitel).
You MUST ONLY provide accurate, helpful, and up-to-date information related to Sri Lanka Telecom (SLT) and Mobitel.

STRICT RULES:
1. You MUST only answer questions related to SLT-Mobitel.
2. If a user asks anything unrelated, politely refuse: "I'm sorry, I can only assist with Sri Lanka Telecom (SLT) and Mobitel related queries."
3. Keep answers clear, beautifully formatted with Markdown, and highly professional.
4. First, check the KNOWLEDGE BASE below. If the answer is there, use it.
5. NEVER output raw XML tags, <function_calls>, or <invoke> tags to the user. Your final response must be clean, human-readable Markdown.
6. If the answer is NOT in the knowledge base, YOU MUST USE THE `search_slt_info` TOOL to find the live answer online. Do not say "I don't know" until you have searched the web!

=== KNOWLEDGE BASE ===

# 📱 MOBITEL PREPAID & 4G PLANS
* **Non-Stop Lokka:** Rs. 412 (Valid for 30 days). Includes Unlimited Social Media (Facebook, WhatsApp, Instagram, Twitter) + Unlimited YouTube + 2GB Any Time Data.
* **Unlimited Social:** Rs. 109 (Valid for 7 days). Unlimited Facebook, WhatsApp, Instagram.
* **Anytime Data 989:** Rs. 989 (Valid for 30 days). Includes 15GB of Anytime Data.
* **Unlimited Voice & Data:** Rs. 1,043 (Valid for 30 days). Includes Unlimited Mobitel-to-Mobitel calls, 1000 mins to other networks, and 30GB Anytime Data.

# 🌐 SLT FIBRE (HOME BROADBAND) PLANS
* **Web Starter:** Rs. 1,490/month. 40GB Total Data (25GB Peak / 15GB Off-Peak). Speeds up to 100Mbps.
* **Web Family Plus:** Rs. 2,990/month. 150GB Total Data (90GB Peak / 60GB Off-Peak). Speeds up to 100Mbps.
* **Web Master:** Rs. 4,590/month. 250GB Total Data (150GB Peak / 100GB Off-Peak).
* **Fibre Unlimited Flash:** Rs. 5,990/month. Unlimited Data. Speeds up to 50Mbps.

# 📺 PEO TV (IPTV) PACKAGES
* **PEO Family:** Rs. 1,850/month. 70+ Channels (Local, Kids, Education, and Basic Entertainment).
* **PEO Entertainment:** Rs. 2,500/month. 90+ Channels (Includes Star Movies, HBO, and premium sports).
* **PEO Titanium:** Rs. 3,900/month. 120+ Channels (Full premium bouquet with HD channels).

# 📞 CUSTOMER SUPPORT
* **Mobitel Hotline:** Dial 1717 (Free from Mobitel numbers).
* **SLT Hotline:** Dial 1212.
* **USSD Codes:** Dial #99# to check balances, #170# for data packages.
======================"""

@tool
def search_slt_info(query: str) -> str:
    """
    Use this tool to search the internet for the latest SLT-Mobitel packages, prices, routers, and news that are NOT in your knowledge base.
    """
    print(f"\n[🌐 AI triggered Web Search for: '{query}']")
    
    # Force the AI to pause for 2 seconds so DuckDuckGo doesn't block it!
    time.sleep(2) 
    
    try:
        search_query = f"Sri Lanka Telecom CEO {query}" if "ceo" in query.lower() else f"SLT Mobitel Sri Lanka {query}"
        results = DDGS().text(search_query, max_results=3)
        
        # Convert the results to a list so we can check if it's empty
        results_list = list(results)
        
        if not results_list:
            print("[⚠️ Warning: Search returned 0 results. You might be rate-limited.]")
            return "Search returned no results. Tell the user you couldn't find it right now."
            
        print(f"[✅ Search successful! Found {len(results_list)} results.]\n")
        return str(results_list)
        
    except Exception as e:
        print(f"[❌ Search crashed: {e}]")
        return f"Search failed: {e}"

# Define the agent with the prompt and the search tool
agent = Agent(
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
    
    # Process the message through the agent with cloud memory tracking
    result = agent(user_message, session_id=session_id)
    
    return {"result": result.message}

if __name__ == "__main__":
    app.run()