import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";
import { NextResponse } from "next/server";

const client = new BedrockRuntimeClient({ region: "us-east-1" });
const modelId = "us.anthropic.claude-sonnet-4-6";

// ==========================================
// 1. DEFINE OUR AGENT'S TOOLS
// ==========================================
const myTools = {
  tools: [
    {
      toolSpec: {
        name: "get_weather",
        description: "Get the current weather for a specific city.",
        inputSchema: {
          json: {
            type: "object",
            properties: {
              city: { type: "string", description: "The name of the city, e.g., Tokyo, London, Chicago" }
            },
            required: ["city"]
          }
        }
      }
    }
  ]
};

// ==========================================
// 2. THE ACTUAL FUNCTION TO RUN
// ==========================================
function fetchDummyWeather(city: string) {
  console.log(`[BACKEND] Agent triggered weather search for: ${city}`);
  // In a real app, you would fetch data from a weather API here.
  // For now, we return dummy data so the AI has something to read.
  if (city.toLowerCase().includes("chicago")) return "Snowing, 22°F, high winds.";
  if (city.toLowerCase().includes("london")) return "Raining, 50°F.";
  return "Sunny, 72°F.";
}

export async function POST(req: Request) {
  try {
    const apiKey = req.headers.get("x-api-key");
    if (apiKey !== process.env.MY_SECRET_API_KEY) {
      return NextResponse.json({ error: "Unauthorized access" }, { status: 401 });
    }

    const body = await req.json();
    const { messages } = body;

    if (!messages || !Array.isArray(messages)) return NextResponse.json({ error: "Invalid request format" }, { status: 400 });
    if (messages.length > 20) return NextResponse.json({ error: "Conversation history too long" }, { status: 413 });

    // ==========================================
    // 3. FIRST CALL TO AWS (WITH TOOLS ATTACHED)
    // ==========================================
    let command = new ConverseCommand({
      modelId,
      messages,
      toolConfig: myTools, // Attach the tools!
    });

    let response = await client.send(command);
    let aiMessage = response.output?.message;

    // ==========================================
    // 4. THE ORCHESTRATION LOOP (CHECK FOR TOOL USE)
    // ==========================================
    if (response.stopReason === "tool_use" && aiMessage) {
      // The AI decided it needs a tool!
      // First, add the AI's tool request to the chat history
      messages.push(aiMessage);

      // Find out which tool it asked for and extract the ID and city name
      const toolUseBlock = aiMessage.content?.find(block => block.toolUse);
      
      if (toolUseBlock && toolUseBlock.toolUse) {
        const toolName = toolUseBlock.toolUse.name;
        const toolInputs = toolUseBlock.toolUse.input as any;
        const toolUseId = toolUseBlock.toolUse.toolUseId;

        let toolResultText = "";

        // Run our backend function
        if (toolName === "get_weather") {
          toolResultText = fetchDummyWeather(toolInputs.city);
        }

        // Format the result exactly how AWS Bedrock expects it
        const toolResultMessage = {
          role: "user",
          content: [{
            toolResult: {
              toolUseId: toolUseId,
              content: [{ text: toolResultText }]
            }
          }]
        };

        // Add the result back into the chat history
        messages.push(toolResultMessage);

        // Send the SECOND request back to AWS so the AI can read the weather and answer the user
        console.log("[BACKEND] Sending tool result back to AWS...");
        command = new ConverseCommand({
          modelId,
          messages,
          toolConfig: myTools
        });

        response = await client.send(command);
        aiMessage = response.output?.message;
      }
    }

    // Send the final text back to the React frontend
    return NextResponse.json({ fullMessage: aiMessage });
    
  } catch (error) {
    console.error("Internal Server Error:", error);
    return NextResponse.json({ error: "An internal server error occurred" }, { status: 500 });
  }
}