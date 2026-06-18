import requests
import json
import sys

sys.stdout.reconfigure(encoding='utf-8')

def test_chat():
    url = "http://localhost:3000/api/chat"
    payload = {
        "messages": [
            {
                "role": "user",
                "content": [{"text": "ෆෛබර් packages ගැන කියන්න"}]
            }
        ],
        "sessionId": "test-session-123",
        "mode": "voice",
        "language": "si"
    }
    
    print("Sending request to /api/chat...")
    try:
        response = requests.post(url, json=payload, timeout=20)
        print(f"Status Code: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print("\nResponse Received:")
            print(json.dumps(data, indent=2, ensure_ascii=False))
        else:
            print(f"Error Response: {response.text}")
    except Exception as e:
        print(f"Request failed: {e}")

test_chat()
