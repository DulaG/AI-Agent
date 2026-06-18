import sys
from duckduckgo_search import DDGS

sys.stdout.reconfigure(encoding='utf-8')

def test_slt_search(query):
    print(f"\n--- Testing DDG with query: '{query}' ---")
    try:
        with DDGS() as ddgs:
            results = list(ddgs.text(query, max_results=5))
        if not results:
            print("No results found.")
            return
        for i, res in enumerate(results):
            print(f"\nResult {i+1}:")
            print(f"Title: {res.get('title')}")
            print(f"URL: {res.get('href')}")
            print(f"Snippet: {res.get('body')}")
    except Exception as e:
        print(f"Error: {e}")

test_slt_search("slt fibre packages")
test_slt_search("site:slt.lk fibre packages")
test_slt_search("slt broadband packages")
test_slt_search("slt.lk")
