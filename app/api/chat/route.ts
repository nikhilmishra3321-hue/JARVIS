import { NextResponse } from "next/server";
import { JARVIS_PERSONA, buildContext, parseReply, type ChatMessage } from "@/lib/persona";

export const runtime = "nodejs";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

interface UpstreamResult {
  raw: string | null;
}

async function callOpenAI(apiKey: string, system: string, history: ChatMessage[], text: string): Promise<UpstreamResult> {
  const res = await fetch(OPENAI_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.7,
      max_tokens: 200,
      messages: [{ role: "system", content: system }, ...history, { role: "user", content: text }],
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return { raw: data.choices?.[0]?.message?.content?.trim() ?? null };
}

async function callGemini(apiKey: string, system: string, history: ChatMessage[], text: string): Promise<UpstreamResult> {
  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents: [
        ...history.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        { role: "user", parts: [{ text }] },
      ],
      generationConfig: { temperature: 0.7, maxOutputTokens: 200 },
    }),
    signal: AbortSignal.timeout(20_000),
  });
  if (!res.ok) throw new Error(`upstream ${res.status}`);
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const raw = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
  return { raw: raw || null };
}

export async function POST(req: Request) {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!geminiKey && !openaiKey) {
    return NextResponse.json({ reply: null, offline: true }, { status: 200 });
  }

  let body: { history?: ChatMessage[]; text?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const history: ChatMessage[] = Array.isArray(body.history) ? body.history.slice(-12) : [];
  const text = (body.text ?? "").trim();
  if (!text) return NextResponse.json({ error: "text required" }, { status: 400 });

  const system = `${JARVIS_PERSONA}\n\n${buildContext(new Date())}`;

  try {
    // Gemini preferred when a key is present, OpenAI fallback.
    const result = geminiKey
      ? await callGemini(geminiKey, system, history, text)
      : await callOpenAI(openaiKey as string, system, history, text);
    const raw = result.raw;
    if (!raw) return NextResponse.json({ reply: null, error: "empty reply" }, { status: 502 });

    return NextResponse.json(parseReply(raw), { status: 200 });
  } catch {
    return NextResponse.json({ reply: null, error: "upstream unreachable" }, { status: 502 });
  }
}
