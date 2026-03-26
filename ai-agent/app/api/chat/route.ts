import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { messages, sessionId } = body;
    
    const lastUserMessage = messages[messages.length - 1].content[0].text;

    // Send the prompt AND the sessionId to your Python AgentCore backend
    const agentResponse = await fetch("http://localhost:8080/invocations", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json" 
      },
      body: JSON.stringify({ 
        prompt: lastUserMessage,
        session_id: sessionId || "default-session"
      }),
    });

    if (!agentResponse.ok) {
      throw new Error(`AgentCore Runtime failed: ${agentResponse.status}`);
    }

    const agentData = await agentResponse.json();

    // 🔥 THE FIX: Extract the actual text string from the AWS memory object
    let finalText = "";
    
    if (typeof agentData.result === "string") {
      // Sometimes it comes back as a stringified JSON object
      try {
        const parsed = JSON.parse(agentData.result);
        if (parsed.content && parsed.content[0] && parsed.content[0].text) {
          finalText = parsed.content[0].text;
        } else {
          finalText = agentData.result;
        }
      } catch (e) {
        // It's just a normal string, which is fine
        finalText = agentData.result;
      }
    } else if (typeof agentData.result === "object") {
      // It came back as a pure JSON object
      if (agentData.result.content && agentData.result.content[0]) {
        finalText = agentData.result.content[0].text;
      } else {
        finalText = "Error parsing response from agent.";
      }
    }

    // Format the response back to Next.js UI standards
    return NextResponse.json({
      fullMessage: {
        role: "assistant",
        content: [{ text: finalText }]
      }
    });

  } catch (error) {
    console.error("AgentCore Bridge Error:", error);
    return NextResponse.json(
      { error: "Failed to connect to AgentCore server on port 8080." }, 
      { status: 500 }
    );
  }
}