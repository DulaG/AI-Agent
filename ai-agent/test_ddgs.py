import time, json, sys
from duckduckgo_search import DDGS

# Force UTF-8 output
sys.stdout.reconfigure(encoding='utf-8')

queries = [
    "SLT Mobitel data plans Sri Lanka",
    "Sri Lanka Telecom mobile internet plans",
    "sltmobitel.lk mobile broadband packages",
]

for q in queries:
    print(f"\n--- Query: {q} ---")
    time.sleep(2)
    try:
        with DDGS() as ddgs:
            results = list(ddgs.text(q, max_results=3))
        if results:
            for r in results:
                title = r.get('title', '').encode('ascii', errors='replace').decode()
                href = r.get('href', '')
                body = r.get('body', '').encode('ascii', errors='replace').decode()[:100]
                print(f"  FOUND: {title}")
                print(f"     URL: {href}")
                print(f"     BODY: {body}")
        else:
            print("  NO RESULTS")
    except Exception as e:
        print(f"  ERROR: {str(e).encode('ascii', errors='replace').decode()}")
