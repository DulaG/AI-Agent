import requests
from bs4 import BeautifulSoup
import time

URL = "https://www.slt.lk/en/about-us/profile/management"

def test_scrape():
    print(f"--- Testing Scraper for {URL} ---")
    try:
        headers = {'User-Agent': 'Mozilla/5.0'}
        resp = requests.get(URL, headers=headers, timeout=15)
        resp.raise_for_status()
        soup = BeautifulSoup(resp.text, 'html.parser')
        text = soup.get_text(separator='\n', strip=True)
        
        # Look for the CEO
        if "M. Riyaaz Rasheed" in text:
            print("✅ SUCCESS: Found 'M. Riyaaz Rasheed'")
        if "Chief Executive Officer" in text:
            print("✅ SUCCESS: Found 'Chief Executive Officer' role")
            
        # Print a snippet of the parsed data
        lines = [l.strip() for l in text.split('\n') if l.strip()]
        for i, line in enumerate(lines):
            if "Chief Executive Officer" in line:
                print(f"Context: {lines[i-1]} | {line}")
                break
                
    except Exception as e:
        print(f"❌ FAILED: {e}")

if __name__ == "__main__":
    test_scrape()
