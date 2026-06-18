# Developer Guide: SLT-Mobitel AI Agent

Welcome to the developer guide for the **SLT-Mobitel AI Agent**. This project is a secure, full-stack AI assistant designed to leverage modern web technologies and cloud-based AI for high-performance interactions and autonomous tasks.

---

## 🏗️ Project Overview

This agent is specifically configured as a professional assistant for **Sri Lanka Telecom (SLT) and Mobitel**. It provides accurate information about prepaid plans, fiber connections, and IPTV packages using a combination of a built-in knowledge base and live web search.

### Tech Stack
- **Frontend**: [Next.js 15+](https://nextjs.org/) (App Router), [React 19](https://react.dev/), [Tailwind CSS 4](https://tailwindcss.com/) with glassmorphism.
- **Backend Orchestration**: [Python](https://www.python.org/) using `bedrock-agentcore` and `strands` libraries.
- **AI Model**: [Anthropic Claude 3.5 Sonnet](https://aws.amazon.com/bedrock/claude/) via AWS Bedrock.
- **APIs**: Deepgram (Voice TTS), DuckDuckGo (Web Search).

---

## ☁️ AWS Systems & Infrastructure

The project leverages several AWS services to provide a secure, scalable, and intelligent experience.

| AWS System | Why it is used? |
| :--- | :--- |
| **AWS Bedrock (Claude 3.5 Sonnet)** | The "brain" of the agent. It handles complex reasoning, natural language understanding, and autonomous tool usage. |
| **AWS Bedrock Knowledge Base** | Implements the **RAG (Retrieval-Augmented Generation)** system. It allows the agent to retrieve archived SLT-Mobitel data efficiently. |
| **Amazon S3** | Acts as the storage layer for the **"Shared Memory"** system. Search results from the web are saved here as JSON files to be indexed by the Knowledge Base. |
| **Amazon OpenSearch Serverless** | Provides the **Vector Database** backend for the Knowledge Base, enabling fast semantic search over stored documents. |
| **AWS IAM** | Ensures security by using roles with the "Principle of Least Privilege," restricting access to only necessary Bedrock and S3 resources. |

---

## 🎙️ How the Voice Agent Works

The Voice Agent provides a hands-free, interactive experience. It follows a specific lifecycle to ensure natural conversation.

### 1. The Interaction Loop
The voice interaction follows these phases:
1.  **Greeting**: The agent starts by speaking a pre-defined welcome message using TTS.
2.  **Listening**: The system activates the microphone and converts user speech to text (STT).
3.  **Thinking**: The text is sent to the AI backend to generate a contextually relevant response.
4.  **Speaking**: The AI's text response is converted back to audio and played to the user.

### 2. APIs & Technologies Used
| Component | Technology | Purpose |
| :--- | :--- | :--- |
| **STT (Speech-to-Text)** | **Web Speech API** (Browser) | Captures user voice directly in the browser without sending raw audio to the server, ensuring privacy and speed. |
| **TTS (Text-to-Speech)** | **Deepgram Aura API** | Converts AI text into high-quality, natural-sounding human speech. |
| **Fallback TTS** | **SpeechSynthesis** (Browser) | Acts as a backup if the Deepgram API is unavailable or the network is restricted. |
| **Orchestration** | **Next.js API Routes** | Connects the frontend UI to the Python AgentCore backend running on `localhost:8080`. |

### 3. Connection with AWS/System
The connection follows a **Dual-Layer Architecture**:
1.  **UI to Bridge**: The `VoiceAgent.tsx` component calls the `/api/chat` Next.js route.
2.  **Bridge to Agent**: The Next.js route forwards the prompt to the **Python AgentCore** server (`my_agent.py`).
3.  **Agent to AWS**: The Python backend uses the `strands` library to invoke **AWS Bedrock**.
4.  **Retrieval**: If the query requires SLT-Mobitel specific info, the agent calls the `search_slt_info` tool, which first checks the **AWS Bedrock Knowledge Base** and then falls back to a web search if needed.

---

## 🚀 Getting Started

### 1. Backend Setup (Python)
Ensure you have your AWS credentials configured.
```bash
cd ai-agent
pip install -r requirements.txt
python my_agent.py
```

### 2. Frontend Setup (Next.js)
```bash
cd ai-agent
npm install
npm run dev
```

The application will be available at `http://localhost:3000`. Ensure port `8080` is open for the Python backend.
