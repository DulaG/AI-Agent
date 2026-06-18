import boto3
import os
from dotenv import load_dotenv

load_dotenv(dotenv_path=".env.local")
AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
S3_BUCKET_NAME = os.getenv("S3_BUCKET_NAME", "slt-mobitel-agent-memory-dulshan")

def list_s3():
    print(f"--- Listing S3 Bucket: {S3_BUCKET_NAME} ---")
    try:
        s3 = boto3.client('s3', region_name=AWS_REGION)
        response = s3.list_objects_v2(Bucket=S3_BUCKET_NAME)
        contents = response.get('Contents', [])
        if not contents:
            print("Bucket is empty.")
            return
        for obj in contents:
            print(f"- {obj['Key']} ({obj['Size']} bytes, modified {obj['LastModified']})")
    except Exception as e:
        print(f"Error: {e}")

list_s3()
