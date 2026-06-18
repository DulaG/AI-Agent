import boto3
import os
from dotenv import load_dotenv

load_dotenv(dotenv_path=".env.local")
AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
BEDROCK_KB_ID = os.getenv("BEDROCK_KB_ID", "SEWHGOYML6")
BEDROCK_DS_ID = os.getenv("BEDROCK_DS_ID", "ERPNXQAGQN")

def check_sync():
    client = boto3.client('bedrock-agent', region_name=AWS_REGION)
    try:
        response = client.list_ingestion_jobs(
            knowledgeBaseId=BEDROCK_KB_ID,
            dataSourceId=BEDROCK_DS_ID,
            maxResults=5
        )
        jobs = response.get('ingestionJobSummaries', [])
        for job in jobs:
            print(f"Job ID: {job['ingestionJobId']} | Status: {job['status']} | Updated: {job['updatedAt']}")
    except Exception as e:
        print(f"Error: {e}")

check_sync()
