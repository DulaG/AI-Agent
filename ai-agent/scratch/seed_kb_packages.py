import sys
import os
import json
import hashlib
import boto3
from dotenv import load_dotenv

load_dotenv(dotenv_path=".env.local")
AWS_REGION = os.getenv("AWS_REGION", "us-east-1")
S3_BUCKET_NAME = os.getenv("S3_BUCKET_NAME", "slt-mobitel-agent-memory-dulshan")
BEDROCK_KB_ID = os.getenv("BEDROCK_KB_ID", "SEWHGOYML6")
BEDROCK_DS_ID = os.getenv("BEDROCK_DS_ID", "ERPNXQAGQN")

sys.stdout.reconfigure(encoding='utf-8')

# The complete and detailed packages information in both English and Sinhala
PACKAGE_CONTENT = """SLT-Mobitel Official Fibre Broadband and Mobile Packages Information:

=== SLT Fibre Speed-Based Unlimited Packages ===
These packages have no monthly line rental.
1. Unlimited Home:
   - Price: LKR 5,900 per month (excluding tax)
   - Speed: Up to 100 Mbps download / 50 Mbps upload
   - Anytime Data Quota: 1,000 GB (FUP speed after quota: 2 Mbps)
2. Unlimited Home Plus:
   - Price: LKR 9,900 per month (excluding tax)
   - Speed: Up to 300 Mbps download / 100 Mbps upload
   - Anytime Data Quota: 2,000 GB (FUP speed after quota: 5 Mbps)
3. Unlimited Twin:
   - Price: LKR 14,900 per month (excluding tax)
   - Speed: Up to 300 Mbps download / 100 Mbps upload
   - Anytime Data Quota: 2,000 GB (FUP speed after quota: 5 Mbps)
4. Unlimited Pro:
   - Price: LKR 19,900 per month (excluding tax)
   - Speed: Up to 600 Mbps download / 200 Mbps upload
   - Anytime Data Quota: 4,000 GB (FUP speed after quota: 5 Mbps)
5. Unlimited Edge:
   - Price: LKR 29,900 per month (excluding tax)
   - Speed: Up to 600 Mbps download / 200 Mbps upload
   - Anytime Data Quota: 4,000 GB (FUP speed after quota: 5 Mbps)
6. Unlimited Turbo:
   - Price: LKR 39,900 per month (excluding tax)
   - Speed: Up to 1,000 Mbps download / 300 Mbps upload
   - Anytime Data Quota: 5,000 GB (FUP speed after quota: 10 Mbps)

=== SLT Fibre Volume-Based Packages ===
1. Fibre Starter:
   - Price: LKR 2,690 per month (excluding tax)
   - Speed: Up to 100 Mbps download / 50 Mbps upload
   - Volume: 80 GB Anytime Data
2. Fiber Web Family Plus:
   - Price: LKR 1,790 per month (excluding tax)
   - Speed: Up to 100 Mbps download
   - Volume: 100 GB Total (40 GB Standard Time / 60 GB Free Off-peak Time)
3. Fiber Web Family Active:
   - Price: LKR 2,390 per month (excluding tax)
   - Speed: Up to 100 Mbps download
   - Volume: 120 GB Total (50 GB Standard / 70 GB Free Off-peak)
4. Fiber Web Family Extra:
   - Price: LKR 3,090 per month (excluding tax)
   - Speed: Up to 100 Mbps download
   - Volume: 165 GB Total (65 GB Standard / 100 GB Free Off-peak)
5. Fiber Web Pro:
   - Price: LKR 5,650 per month (excluding tax)
   - Speed: Up to 100 Mbps download
   - Volume: 260 GB Total (105 GB Standard / 155 GB Free Off-peak)
6. Fiber Web Master:
   - Price: LKR 9,790 per month (excluding tax)
   - Speed: Up to 100 Mbps download
   - Volume: 470 GB Total (190 GB Standard / 280 GB Free Off-peak)

=== SLT PEO TV Packages ===
PEO TV services can be bundled with Fibre connections (Double Play/Triple Play). ADSL router/decoder packages have special offers with warranty.

=== Mobitel Mobile Packages ===
Popular mobile combo packages:
1. Mobitel 1598 (Prepaid/Postpaid Combo):
   - Price: LKR 1,598 per month (excluding tax)
   - Benefits: Non-stop data for 9 popular apps (Facebook, YouTube, WhatsApp, TikTok, Instagram, Viber, Messenger, Telegram, Spotify), 40 GB Anytime Data, Unlimited Calls to any network, and 1,000 SMS.
2. Mobitel 1278 (Combo):
   - Price: LKR 1,278 per month (excluding tax)
   - Benefits: Non-stop data for 4 apps, 10 GB Anytime Data, Unlimited Calls, and 1,000 SMS.
3. Mobitel 368 (Prepaid Combo):
   - Price: LKR 368 per month (excluding tax)
   - Benefits: Non-stop data for 4 apps, 2.5 GB Anytime Data, Unlimited Calls, and 250 SMS.
4. Mobitel Work & Learn Plus:
   - Price: LKR 874 per month (tax included)
   - Benefits: Unlimited data for Zoom, MS Teams, Office 365, Google Meet (FUP applies).
For activation, dial #170# or reload the exact package price.

==================================================
ශ්‍රී ලංකා ටෙලිකොම් (SLT) ෆයිබර් (Fibre) සහ මොබිටෙල් පැකේජ පිළිබඳ විස්තර:

=== SLT Fibre Unlimited Packages (අන්ලිමිටඩ් පැකේජ) ===
මෙම පැකේජ සඳහා මාසික දුරකථන මාර්ග කුලියක් (Line Rental) අය නොකෙරේ.
1. Unlimited Home:
   - මාසික ගාස්තුව: රු. 5,900 + බදු (Tax)
   - වේගය: බාගත කිරීම (Download) 100 Mbps දක්වා / උඩුගත කිරීම (Upload) 50 Mbps දක්වා
   - මාසික Anytime ඩේටා ප්‍රමාණය: 1,000 GB (මෙය අවසන් වූ පසු වේගය 2 Mbps දක්වා අඩු වේ)
2. Unlimited Home Plus:
   - මාසික ගාස්තුව: රු. 9,900 + බදු (Tax)
   - වේගය: බාගත කිරීම 300 Mbps දක්වා / උඩුගත කිරීම 100 Mbps දක්වා
   - මාසික Anytime ඩේටා ප්‍රමාණය: 2,000 GB (මෙය අවසන් වූ පසු වේගය 5 Mbps දක්වා අඩු වේ)
3. Unlimited Twin:
   - මාසික ගාස්තුව: රු. 14,900 + බදු (Tax)
   - වේගය: බාගත කිරීම 300 Mbps දක්වා / උඩුගත කිරීම 100 Mbps දක්වා
   - මාසික Anytime ඩේටා ප්‍රමාණය: 2,000 GB (මෙය අවසන් වූ පසු වේගය 5 Mbps දක්වා අඩු වේ)
4. Unlimited Pro:
   - මාසික ගාස්තුව: රු. 19,900 + බදු (Tax)
   - වේගය: බාගත කිරීම 600 Mbps දක්වා / උඩුගත කිරීම 200 Mbps දක්වා
   - මාසික Anytime ඩේටා ප්‍රමාණය: 4,000 GB (මෙය අවසන් වූ පසු වේගය 5 Mbps දක්වා අඩු වේ)
5. Unlimited Edge:
   - මාසික ගාස්තුව: රු. 29,900 + බදු (Tax)
   - වේගය: බාගත කිරීම 600 Mbps දක්වා / උඩුගත කිරීම 200 Mbps දක්වා
   - මාසික Anytime ඩේටා ප්‍රමාණය: 4,000 GB (මෙය අවසන් වූ පසු වේගය 5 Mbps දක්වා අඩු වේ)
6. Unlimited Turbo:
   - මාසික ගාස්තුව: රු. 39,900 + බදු (Tax)
   - වේගය: බාගත කිරීම 1,000 Mbps (1 Gbps) දක්වා / උඩුගත කිරීම 300 Mbps දක්වා
   - මාසික Anytime ඩේටා ප්‍රමාණය: 5,000 GB (මෙය අවසන් වූ පසු වේගය 10 Mbps දක්වා අඩු වේ)

=== SLT Fibre Volume-Based Packages (ඩේටා සීමා සහිත පැකේජ) ===
1. Fibre Starter:
   - මාසික ගාස්තුව: රු. 2,690 + බදු (Tax)
   - වේගය: බාගත කිරීම 100 Mbps දක්වා / උඩුගත කිරීම 50 Mbps දක්වා
   - ඩේටා ප්‍රමාණය: 80 GB Anytime Data
2. Fiber Web Family Plus:
   - මාසික ගාස්තුව: රු. 1,790 + බදු (Tax)
   - ඩේටා ප්‍රමාණය: 100 GB (සාමාන්‍ය වෙලාව සඳහා 40 GB සහ රාත්‍රී 12 සිට උදේ 8 දක්වා නොමිලේ 60 GB)
3. Fiber Web Family Active:
   - මාසික ගාස්තුව: රු. 2,390 + බදු (Tax)
   - ඩේටා ප්‍රමාණය: 120 GB (සාමාන්‍ය වෙලාව සඳහා 50 GB සහ රාත්‍රී 12 සිට උදේ 8 දක්වා නොමිලේ 70 GB)
4. Fiber Web Family Extra:
   - මාසික ගාස්තුව: රු. 3,090 + බදු (Tax)
   - ඩේටා ප්‍රමාණය: 165 GB (සාමාන්‍ය වෙලාව සඳහා 65 GB සහ රාත්‍රී 12 සිට උදේ 8 දක්වා නොමිලේ 100 GB)
5. Fiber Web Pro:
   - මාසික ගාස්තුව: රු. 5,650 + බදු (Tax)
   - ඩේටා ප්‍රමාණය: 260 GB (සාමාන්‍ය වෙලාව සඳහා 105 GB සහ රාත්‍රී 12 සිට උදේ 8 දක්වා නොමිලේ 155 GB)
6. Fiber Web Master:
   - මාසික ගාස්තුව: රු. 9,790 + බදු (Tax)
   - ඩේටා ප්‍රමාණය: 470 GB (සාමාන්‍ය වෙලාව සඳහා 190 GB සහ රාත්‍රී 12 සිට උදේ 8 දක්වා නොමිලේ 280 GB)

=== මොබිටෙල් (Mobitel) මොබයිල් පැකේජ ===
1. Mobitel 1598 Combo:
   - මාසික ගාස්තුව: රු. 1,598 + බදු (Tax)
   - ප්‍රතිලාභ: ඇප්ස් 9ක් සඳහා සීමාවක් රහිත ඩේටา (Facebook, YouTube, WhatsApp, TikTok, Instagram, Viber, Messenger, Telegram, Spotify), 40 GB Anytime ඩේටා, ඕනෑම ජාලයකට සීමාවක් රහිත ඇමතුම් (Unlimited Calls), 1,000 SMS.
2. Mobitel 1278 Combo:
   - මාසික ගාස්තුව: රු. 1,278 + බදු (Tax)
   - ප්‍රතිලාභ: ඇප්ස් 4ක් සඳහා සීමාවක් රහිත ඩේටา, 10 GB Anytime ඩේටා, සීමාවක් රහිත ඇමතුම්, 1,000 SMS.
3. Mobitel 368 Combo (Prepaid):
   - මාසික ගාස්තුව: රු. 368 + බදු (Tax)
   - ප්‍රතිලාභ: ඇප්ස් 4ක් සඳහා සීමාවක් රහිත ඩේටา, 2.5 GB Anytime ඩේටා, සීමාවක් රහිත ඇමතුම්, 250 SMS.
4. Work & Learn Plus:
   - මාසික ගාස්තුව: රු. 874 (බදු ඇතුළුව)
   - ප්‍රතිලාභ: Zoom, Teams, Office 365, Google Meet සඳහා සීමාවක් රහිත ඩේටา.

සක්‍රිය කර ගැනීමට #170# අමතන්න හෝ අදාළ මුදල රීලෝඩ් කරන්න.
SLT ක්ෂණික ඇමතුම් අංකය 1212 වන අතර Mobitel ක්ෂණික ඇමතුම් අංකය 1717 වේ.
"""

queries_to_seed = [
    "slt fiber packages",
    "ෆෛබර් packages",
    "ෆෛබර් packages ගැන කියන්න",
    "slt.lk ෆෛබර් packages ගැන කියන්න",
    "SLT-Mobitel ෆෛබර් packages ගැන කියන්න",
    "slt packages",
    "SLT packages ගැන කියන්න",
    "slt fiber packages prices plans broadband",
    "mobitel.lk ෆෛබර් packages ගැන කියන්න",
    "fiber packages",
    "broadband packages"
]

def seed_kb():
    s3_client = boto3.client('s3', region_name=AWS_REGION)
    bedrock_agent = boto3.client('bedrock-agent', region_name=AWS_REGION)
    
    print(f"Uploading files to S3 bucket: {S3_BUCKET_NAME}...")
    
    # Upload static packages document
    static_key = "shared_memory/slt_packages_static_reference.json"
    static_data = {"content": PACKAGE_CONTENT}
    static_metadata = {
        "metadataAttributes": {
            "saved_at": "2026-06-11T12:00:00",
            "source": "Official SLT-Mobitel Packages Reference Data",
            "query": "static_reference_slt_mobitel_packages"
        }
    }
    s3_client.put_object(Bucket=S3_BUCKET_NAME, Key=static_key, Body=json.dumps(static_data))
    s3_client.put_object(Bucket=S3_BUCKET_NAME, Key=f"{static_key}.metadata.json", Body=json.dumps(static_metadata))
    print(f"Uploaded static reference file to S3: {static_key}")

    for q in queries_to_seed:
        query_hash = hashlib.md5(q.encode()).hexdigest()
        base_filename = f"shared_memory/{query_hash}.json"
        
        data = {
            "content": f"Information regarding: {q}\n\n{PACKAGE_CONTENT}"
        }
        
        metadata = {
            "metadataAttributes": {
                "saved_at": "2026-06-11T12:00:00",
                "source": "Official SLT-Mobitel Web Query Cache",
                "query": q
            }
        }
        
        # Upload
        s3_client.put_object(Bucket=S3_BUCKET_NAME, Key=base_filename, Body=json.dumps(data))
        s3_client.put_object(Bucket=S3_BUCKET_NAME, Key=f"{base_filename}.metadata.json", Body=json.dumps(metadata))
        print(f"Seeded S3 file for query: '{q}' (Hash: {query_hash})")
        
    print("Triggering Knowledge Base ingestion sync...")
    try:
        response = bedrock_agent.start_ingestion_job(
            knowledgeBaseId=BEDROCK_KB_ID,
            dataSourceId=BEDROCK_DS_ID,
            description="Seeding verified SLT-Mobitel Fibre and Mobile packages data"
        )
        job_id = response['ingestionJob']['ingestionJobId']
        print(f"Ingestion job started successfully. Job ID: {job_id}")
    except Exception as e:
        print(f"Error starting ingestion job: {e}")

if __name__ == "__main__":
    seed_kb()
