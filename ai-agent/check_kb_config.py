import boto3
import os
from dotenv import load_dotenv

load_dotenv(dotenv_path=".env.local")
AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
BEDROCK_KB_ID = os.getenv("BEDROCK_KB_ID", "SEWHGOYML6")

bedrock_agent = boto3.client('bedrock-agent', region_name=AWS_REGION)

try:
    response = bedrock_agent.get_knowledge_base(knowledgeBaseId=BEDROCK_KB_ID)
    kb = response['knowledgeBase']
    storage_type = kb['storageConfiguration']['type']
    print(f"Knowledge Base Name: {kb['name']}")
    print(f"Storage Type: {storage_type}")
    
    if storage_type == 'OPENSEARCH_SERVERLESS':
        oss_config = kb['storageConfiguration']['opensearchServerlessConfiguration']
        print(f"OpenSearch Collection ARN: {oss_config['collectionArn']}")
        print(f"Vector Index Name: {oss_config['vectorIndexName']}")
except Exception as e:
    print(f"Error: {e}")
