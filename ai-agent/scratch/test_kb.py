import sys
import boto3
import os
from dotenv import load_dotenv

load_dotenv(dotenv_path=".env.local")
AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
BEDROCK_KB_ID = os.getenv("BEDROCK_KB_ID", "SEWHGOYML6")

sys.stdout.reconfigure(encoding='utf-8')

def test_kb(query):
    print(f"\n--- Querying KB for: '{query}' ---")
    try:
        bedrock_agent_runtime = boto3.client(
            'bedrock-agent-runtime',
            region_name=AWS_REGION
        )
        response = bedrock_agent_runtime.retrieve(
            knowledgeBaseId=BEDROCK_KB_ID,
            retrievalQuery={'text': query},
            retrievalConfiguration={
                'vectorSearchConfiguration': {'numberOfResults': 5}
            }
        )
        results = response.get('retrievalResults', [])
        if not results:
            print("No results found.")
            return
            
        for i, result in enumerate(results):
            content = result.get('content', {}).get('text', '')
            score = result.get('score', 0)
            source_uri = result.get('location', {}).get('s3Location', {}).get('uri', 'unknown')
            print(f"\nResult {i+1} (score={score:.3f}, source={source_uri}):")
            print(content[:300] + "..." if len(content) > 300 else content)
    except Exception as e:
        print(f"Error: {e}")

test_kb("Fibre packages")
test_kb("ෆෛබර් packages")
test_kb("slt packages")
