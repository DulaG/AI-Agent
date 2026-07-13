# SLT-Mobitel Full-Stack AI Agent 🤖

This repository contains a secure, full-stack AI assistant tailored specifically for Sri Lanka Telecom and Mobitel (SLT-Mobitel). It uses a sophisticated backend tool-use loop to provide accurate, verified information about SLT-Mobitel services, packages, prices, and leadership.

## 🚀 Architecture & Technology Stack

The project relies on a modern, high-performance stack combining Next.js on the frontend with Python and AWS services on the backend.

### Core Technologies
*   **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS v4, React Markdown.
*   **LLM Orchestration**: AWS Bedrock using Anthropic's Claude models (`us.anthropic.claude-sonnet-4-6`).
*   **Agent Framework**: `bedrock-agentcore` and `strands-agents` for agent routing, session memory, and tool invocation.

### Memory & Search
*   **Knowledge Base**: AWS Bedrock Knowledge Base backed by **Amazon S3** (`slt-mobitel-agent-memory-dulshan`) for long-term shared memory and vector storage.
*   **Web Search**: **Tavily AI** is integrated as a fallback search mechanism to fetch the latest live data regarding prices, packages, and offers.
*   **Live Web Scraping**: Python `BeautifulSoup4` is used to directly scrape the official SLT management page in real-time, complete with in-process caching to optimize latency.

### Text-to-Speech (Voice Agent)
The agent features advanced conversational voice capabilities leveraging multiple cloud TTS providers:
*   **Azure Cognitive Services Neural TTS**: 
    *   Primary engine for **Sinhala** (Thilini Neural voice).
    *   Primary engine for **English** (Dragon HD Latest Neural voice).
*   **Deepgram Aura API**: High-quality, ultra-low latency fallback TTS for English.
*   **Browser SpeechSynthesis**: Ultimate fallback if cloud services are unavailable.

## ✨ Key Features

*   **Autonomous Tool-Use Loop**: The AI autonomously decides whether to retrieve info from the S3 Knowledge Base, scrape the SLT management page, or search the web via Tavily based on the user's query.
*   **Parallel Execution**: The `search_slt_info` tool runs Bedrock KB Vector retrieval and Live page scraping concurrently. Whoever finishes first (with authoritative data) wins, ensuring minimal latency.
*   **Self-Updating Shared Memory**: When Tavily or the web scraper finds new information, the agent automatically spawns a background daemon thread to ingest this new data into the S3 Knowledge Base without blocking the user's response.
*   **Strict AI Persona**: The agent is bound by rigid system prompts to prevent hallucinations, strictly filtering out non-telecom queries and prioritizing official SLT domains (`slt.lk`, `mobitel.lk`).

## 📂 Project Structure

*   `/agent.py` - A lightweight Python command-line Bedrock chatbot script for basic testing and validation.
*   `/DEVELOPER_GUIDE.md` - Detailed architectural diagrams and design decisions.
*   `/ai-agent/` - The main Next.js full-stack application folder.
    *   `my_agent.py` - The core `bedrock-agentcore` application. Contains the system prompt, S3 Knowledge Base interactions, web scraping logic, and the agent entrypoint.
    *   `app/api/speak/route.ts` - Next.js API route that handles the orchestration and fallbacks between Azure Neural TTS and Deepgram TTS.
    *   `app/components/VoiceAgent.tsx` - The frontend React component that captures user input, displays animated avatars, and plays back the generated audio.

## 🛠️ Getting Started

### Prerequisites
*   Node.js (v18+) & npm
*   Python 3.9+
*   AWS Account configured locally via AWS CLI (`aws configure`) with access to Bedrock and S3.
*   API Keys for Tavily, Azure Speech, and Deepgram.

### Installation

1.  **Clone the repository:**
    ```bash
    git clone https://github.com/YOUR_USERNAME/AI-Agent.git
    cd AI-Agent/ai-agent
    ```

2.  **Install Node dependencies:**
    ```bash
    npm install
    ```

3.  **Install Python dependencies:**
    ```bash
    pip install -r requirements.txt
    ```

4.  **Configure Environment Variables:**
    Create a `.env.local` file inside the `ai-agent` directory:
    ```env
    # AWS Configuration
    AWS_REGION=us-east-1
    BEDROCK_KB_ID=your_kb_id
    BEDROCK_DS_ID=your_ds_id
    S3_BUCKET_NAME=slt-mobitel-agent-memory-dulshan
    
    # Search & TTS APIs
    TAVILY_API_KEY=your_tavily_api_key
    AZURE_SPEECH_KEY=your_azure_speech_key
    AZURE_SPEECH_REGION=your_azure_region
    DEEPGRAM_API_KEY=your_deepgram_api_key
    
    # Application Security
    MY_SECRET_API_KEY=your_custom_password_here
    NEXT_PUBLIC_AGENT_PASSWORD=your_custom_password_here
    ```

5.  **Run the Development Server:**
    ```bash
    npm run dev
    ```
    Open [http://localhost:3000](http://localhost:3000) in your browser to interact with the agent.
