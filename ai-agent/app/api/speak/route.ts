import { NextRequest, NextResponse } from "next/server";

// ---------------------------------------------------------------------------
// XML HELPERS
// ---------------------------------------------------------------------------

function escapeXml(unsafe: string): string {
  return unsafe.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
      default: return c;
    }
  });
}

// ---------------------------------------------------------------------------
// NATURAL SINHALA SSML BUILDER
// Applies three layers of naturalness:
//   1. <prosody rate="-7%" pitch="-3%"> – slower, slightly deeper voice
//   2. Smart <break> tags at sentence/clause boundaries
//   3. <lang xml:lang="en-US"> wrapping for English words/phrases
// ---------------------------------------------------------------------------

/**
 * Splits a raw text string into segments of either Sinhala or Latin content.
 * Latin segments are treated as English and will be wrapped in an en-US lang tag.
 */
function segmentMixedText(text: string): Array<{ type: "si" | "en"; value: string }> {
  const segments: Array<{ type: "si" | "en"; value: string }> = [];
  // Match runs of: Sinhala chars (incl spaces/punctuation between them) vs Latin runs
  const regex = /([\u0D80-\u0DFF\s\u0964\u0965.,!?;:\-–—()[\]{}''""…]+|[A-Za-z0-9\s.,!?;:\-–—()[\]{}''""…]+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const val = match[1];
    if (!val.trim()) continue;
    const isSinhalaSegment = /[\u0D80-\u0DFF]/.test(val);
    segments.push({ type: isSinhalaSegment ? "si" : "en", value: val });
  }
  return segments;
}

/**
 * Converts a raw segment value into SSML-safe text with break tags injected
 * at sentence-ending and clause-pausing punctuation.
 */
function injectBreaks(text: string): string {
  // Escape XML special chars first
  let safe = escapeXml(text);

  // Sentence-ending punctuation → 450ms break (breath pause after full stop)
  safe = safe.replace(/([.!?।])\s*/g, '$1<break time="450ms"/> ');

  // Clause separators (comma, semicolon, em-dash) → 280ms break
  safe = safe.replace(/([,;–—])\s*/g, '$1<break time="280ms"/> ');

  // Colon (introduces a list or explanation) → 350ms break
  safe = safe.replace(/([:])\s*/g, '$1<break time="350ms"/> ');

  // Newlines → 400ms break (new paragraph rhythm)
  safe = safe.replace(/\n+/g, ' <break time="400ms"/> ');

  return safe;
}

/**
 * Builds a fully natural SSML document for Sinhala speech.
 * Uses en-US-Ava:DragonHDLatestNeural with xml:lang="si-LK" (Sinhala language skill)
 * — same Ava Dragon HD voice shown in Azure AI Foundry playground, far more natural than Thilini.
 * Mixed English words are wrapped in en-US lang tags for correct pronunciation.
 */
function buildNaturalSinhalaSSML(rawText: string): string {
  const segments = segmentMixedText(rawText);

  let innerContent = "";
  for (const seg of segments) {
    if (seg.type === "en") {
      // English words: explicitly mark as en-US so Dragon HD switches cleanly
      const safe = escapeXml(seg.value.trim());
      innerContent += `<lang xml:lang="en-US">${safe}</lang> `;
    } else {
      // Sinhala text: inject natural pause breaks at punctuation
      innerContent += injectBreaks(seg.value) + " ";
    }
  }

  // Voice: Ava Dragon HD Latest — Sinhala language skill (xml:lang="si-LK")
  // Prosody: -7% rate (deliberate), -3% pitch (removes artificial metallic tone)
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="http://www.w3.org/2001/mstts" xml:lang="si-LK">
  <voice name="en-US-Ava:DragonHDLatestNeural">
    <prosody rate="-7%" pitch="-3%">
      ${innerContent.trim()}
    </prosody>
  </voice>
</speak>`;
}

/**
 * Builds SSML for English speech using the Azure Dragon HD Neural voice.
 * en-US-Ava:DragonHDLatestNeural — ultra high-definition, most natural English voice.
 */
function buildEnglishSSML(rawText: string): string {
  const safe = escapeXml(rawText);
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-US">
  <voice name="en-US-Ava:DragonHDLatestNeural">
    ${safe}
  </voice>
</speak>`;
}

/**
 * Constructs the Azure Cognitive Services TTS REST endpoint URL.
 * Supports both a custom endpoint (AZURE_SPEECH_ENDPOINT) and a regional fallback
 * (AZURE_SPEECH_REGION) so either config style works.
 *
 * Custom endpoint format:  https://{resource}.cognitiveservices.azure.com
 * Regional endpoint format: https://{region}.tts.speech.microsoft.com
 */
function azureTtsUrl(): string | null {
  const customEndpoint = process.env.AZURE_SPEECH_ENDPOINT;
  if (customEndpoint && customEndpoint !== "your_azure_endpoint_here") {
    // Strip trailing slash then append the TTS REST path
    return `${customEndpoint.replace(/\/$/, "")}/tts/cognitiveservices/v1`;
  }
  const region = process.env.AZURE_SPEECH_REGION;
  if (region && region !== "your_azure_region_here") {
    return `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
  }
  return null;
}

export async function POST(req: NextRequest) {
  const { text } = await req.json();

  if (!text) {
    return NextResponse.json({ error: "No text provided" }, { status: 400 });
  }

  // Detect Sinhala Unicode characters
  const isSinhala = /[\u0D80-\u0DFF]/.test(text);

  if (isSinhala) {
    const azureKey = process.env.AZURE_SPEECH_KEY;
    const ttsUrl = azureTtsUrl();

    if (azureKey && azureKey !== "your_azure_speech_key_here" && ttsUrl) {
      console.log("[speak] Sinhala detected — using MS Azure Neural Speech API (natural SSML)");
      console.log(`[speak] Endpoint: ${ttsUrl}`);
      try {
        const ssml = buildNaturalSinhalaSSML(text);
        console.log("[speak] SSML built — Ava:DragonHDLatestNeural (si-LK skill), rate=-7%, pitch=-3%");

        const response = await fetch(ttsUrl, {
          method: "POST",
          headers: {
            "Ocp-Apim-Subscription-Key": azureKey,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
            "User-Agent": "SLT-Mobitel-Agent"
          },
          body: ssml
        });

        if (response.ok) {
          const audioBuffer = await response.arrayBuffer();
          console.log("[speak] Azure Sinhala TTS successful");
          return new NextResponse(audioBuffer, {
            status: 200,
            headers: { "Content-Type": "audio/mpeg" }
          });
        } else {
          const errorText = await response.text();
          console.error(`[speak] Azure Sinhala TTS failed: ${response.status} - ${errorText}`);
        }
      } catch (err) {
        console.error("[speak] Azure Sinhala TTS exception:", err);
      }
    }

    console.log("[speak] Falling back to chunked Google Translate TTS");
    try {
      const chunks = splitTextIntoChunks(text, 150);
      console.log(`[speak] Text split into ${chunks.length} chunks for Google TTS`);
      const chunkBuffers: Buffer[] = [];
      
      for (let i = 0; i < chunks.length; i++) {
        const chunk = chunks[i];
        if (i > 0) {
          // Pacing: wait 150ms between chunks to prevent connection resets
          await new Promise((resolve) => setTimeout(resolve, 150));
        }

        const encoded = encodeURIComponent(chunk);
        const gttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=si&client=tw-ob&q=${encoded}`;
        
        let gttsRes: any = null;
        let success = false;

        // Try up to 3 times in case of ECONNRESET or transient glitches
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            gttsRes = await fetch(gttsUrl, {
              headers: { 
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36" 
              }
            });
            if (gttsRes.ok) {
              success = true;
              break;
            }
          } catch (e) {
            console.warn(`[speak] Attempt ${attempt} failed for chunk "${chunk}":`, e);
          }
          // Exponential backoff: 200ms, 400ms...
          await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
        }

        if (success && gttsRes) {
          const ab = await gttsRes.arrayBuffer();
          chunkBuffers.push(Buffer.from(ab));
        } else {
          const status = gttsRes ? gttsRes.status : "unknown";
          console.error(`[speak] Google TTS chunk failed after retries (${status}) for chunk: ${chunk}`);
          throw new Error(`Google TTS failed for chunk: ${chunk}`);
        }
      }
      
      if (chunkBuffers.length > 0) {
        const combinedBuffer = Buffer.concat(chunkBuffers);
        return new NextResponse(combinedBuffer, {
          status: 200,
          headers: { "Content-Type": "audio/mpeg" }
        });
      }
    } catch (err) {
      console.error("[speak] Google TTS error:", err);
    }
    return NextResponse.json({ error: "Sinhala TTS unavailable" }, { status: 500 });
  }

  // English — Azure Dragon HD Neural (primary) → Deepgram (fallback)
  const azureKey = process.env.AZURE_SPEECH_KEY;
  const ttsUrl = azureTtsUrl();

  if (azureKey && azureKey !== "your_azure_speech_key_here" && ttsUrl) {
    console.log("[speak] English detected — using Azure en-US-Ava:DragonHDLatestNeural");
    console.log(`[speak] Endpoint: ${ttsUrl}`);
    try {
      const ssml = buildEnglishSSML(text);
      const response = await fetch(ttsUrl, {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": azureKey,
          "Content-Type": "application/ssml+xml",
          "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
          "User-Agent": "SLT-Mobitel-Agent"
        },
        body: ssml
      });

      if (response.ok) {
        const audioBuffer = await response.arrayBuffer();
        console.log("[speak] Azure English TTS successful (Dragon HD)");
        return new NextResponse(audioBuffer, {
          status: 200,
          headers: { "Content-Type": "audio/mpeg" }
        });
      } else {
        const errorText = await response.text();
        console.error(`[speak] Azure English TTS failed: ${response.status} - ${errorText}`);
        // Fall through to Deepgram fallback
      }
    } catch (err) {
      console.error("[speak] Azure English TTS exception:", err);
      // Fall through to Deepgram fallback
    }
  }

  // English fallback — Deepgram
  console.log("[speak] Falling back to Deepgram for English TTS");
  const deepgramKey = process.env.DEEPGRAM_API_KEY;
  if (!deepgramKey) {
    return NextResponse.json({ error: "No TTS engine available for English" }, { status: 500 });
  }

  const dgResponse = await fetch(
    "https://api.deepgram.com/v1/speak?model=aura-asteria-en",
    {
      method: "POST",
      headers: {
        "Authorization": `Token ${deepgramKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text }),
    }
  );

  if (!dgResponse.ok) {
    const errorText = await dgResponse.text();
    return NextResponse.json(
      { error: `Deepgram API error: ${errorText}` },
      { status: dgResponse.status }
    );
  }

  const audioBuffer = await dgResponse.arrayBuffer();
  return new NextResponse(audioBuffer, {
    status: 200,
    headers: { "Content-Type": "audio/mpeg" }
  });
}

function splitTextIntoChunks(text: string, maxLength: number = 150): string[] {
  const chunks: string[] = [];
  // Split by common punctuation and line breaks
  const sentences = text.split(/([.?!,;।\n]+)/g);
  let currentChunk = "";

  for (let i = 0; i < sentences.length; i++) {
    const part = sentences[i];
    if (!part) continue;

    if ((currentChunk + part).length <= maxLength) {
      currentChunk += part;
    } else {
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
      }
      
      if (part.length > maxLength) {
        const words = part.split(/\s+/);
        let wordChunk = "";
        for (const word of words) {
          if ((wordChunk + " " + word).length <= maxLength) {
            wordChunk = wordChunk ? wordChunk + " " + word : word;
          } else {
            if (wordChunk.trim()) chunks.push(wordChunk.trim());
            wordChunk = word;
          }
        }
        currentChunk = wordChunk;
      } else {
        currentChunk = part;
      }
    }
  }
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }
  return chunks;
}
