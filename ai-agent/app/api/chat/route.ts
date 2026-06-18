import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { messages, sessionId, mode, language } = body;
    
    const lastUserMessage = messages[messages.length - 1].content[0].text;

    // Build the prompt — for voice mode, force short concise answers (2-3 sentences)
    let finalPrompt = lastUserMessage;
    if (mode === "voice") {
      if (language === "si") {
        finalPrompt = `[Instruction: Reply ONLY in natural Sinhala script. Keep your answer concise — 2 to 3 sentences maximum since this is a voice conversation. You must still use your search tool to find SLT-Mobitel information. Do NOT use markdown, bullet points, lists, or emojis. Speak in flowing natural sentences.]\n\n${lastUserMessage}`;
      } else {
        finalPrompt = `[Instruction: This is a voice conversation. Keep your answer concise — 2 to 3 sentences maximum. No markdown, bullet points, lists, or formatting. Speak in natural flowing sentences only.]\n\n${lastUserMessage}`;
      }
    }

    // Send the prompt AND the sessionId to your Python AgentCore backend
    const agentResponse = await fetch("http://localhost:8080/invocations", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json" 
      },
      body: JSON.stringify({ 
        prompt: finalPrompt,
        session_id: sessionId || "default-session"
      }),
    });

    if (!agentResponse.ok) {
      throw new Error(`AgentCore Runtime failed: ${agentResponse.status}`);
    }

    const agentData = await agentResponse.json();

    // Extract the actual text string from the AWS memory object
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