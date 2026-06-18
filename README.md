# AWS Bedrock AI Agent 🤖

A secure, full-stack AI assistant built with Next.js and AWS Bedrock. This project demonstrates advanced LLM orchestration, secure API routing, and a modern, responsive user interface. 

The agent is powered by Anthropic's **Claude Sonnet 4.6** via AWS Bedrock and features a custom backend tool-use loop, allowing the AI to autonomously fetch external data (like weather) before responding to the user.

## ✨ Key Features

* **Advanced LLM Orchestration:** Implements a backend loop that allows the AI to trigger custom tools (e.g., `get_weather`) and process the results autonomously.
* **Enterprise-Grade Security:** * Custom API key handshake between the frontend and backend.
  * Strict input payload validation to prevent injection.
  * Array length limits to prevent massive token billing spikes.
  * Environment variables to keep AWS credentials out of the browser.
* **Modern UI/UX:** * Glassmorphism design system using Tailwind CSS.
  * Real-time Markdown rendering (`react-markdown`) for code blocks, lists, and bold text.
  * Custom SVG animations (floating and blinking bot avatars).
  * Contextual "Suggestion Chips" for quick-start prompts.
* **Custom AI Persona:** Injected System Prompts to guide the AI's behavior, formatting, and domain expertise (configured for technology and automotive mechanics).

## 🛠️ Tech Stack

* **Frontend:** Next.js (App Router), React, Tailwind CSS, React Markdown
* **Backend:** Next.js Route Handlers (Node.js)
* **Cloud / AI:** AWS SDK for JavaScript (`@aws-sdk/client-bedrock-runtime`), AWS Bedrock (Claude Sonnet 4.6)
* **Language:** TypeScript

## 🚀 Getting Started

### Prerequisites
You must have Node.js installed and an AWS account with Bedrock model access configured locally via the AWS CLI (`aws configure`).

### 1. Clone the repository
\`\`\`bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
cd YOUR_REPO_NAME
\`\`\`

### 2. Install dependencies
\`\`\`bash
npm install
\`\`\`

### 3. Configure Environment Variables
Create a `.env.local` file in the root directory and add your secure keys. (See `.env.example` for reference).

\`\`\`env
# Protects the backend API route from unauthorized requests
MY_SECRET_API_KEY=your_custom_password_here

# Injected into the frontend to complete the handshake
NEXT_PUBLIC_AGENT_PASSWORD=your_custom_password_here
\`\`\`

### 4. Run the development server
\`\`\`bash
npm run dev
\`\`\`
Open [http://localhost:3000](http://localhost:3000) in your browser to interact with the agent.

## 📂 Project Structure

* \`app/page.tsx\`: The main frontend chat interface and state management.
* \`app/api/chat/route.ts\`: The secure backend API that handles the AWS Bedrock connection, security validation, and tool orchestration.
* \`app/AnimatedBots.tsx\`: Reusable, animated SVG components for the UI.
* \`next.config.ts\`: Next.js configuration (dev indicators disabled for a cleaner UI).
* \`DEVELOPER_GUIDE.md\`: Detailed technical documentation, including AWS Architecture and security flow.

## 🔒 Security Note
This project explicitly keeps all AWS SDK calls on the server side (`route.ts`). AWS credentials are never exposed to the client browser. The API route is further protected by a custom header validation check to prevent unauthorized external requests.
