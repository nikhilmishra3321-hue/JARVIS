import { NextResponse } from "next/server";
import { JARVIS_PERSONA, buildContext, parseReply, type ChatMessage } from "@/lib/persona";

export const runtime = "nodejs";

const OPENAI_URL = "https://api.openai.com/v1/chat/completions";
const GEMINI_URL =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

const MAX_TEXT_LENGTH = 2_000;
const MAX_HISTORY_MESSAGES = 8;
const MAX_HISTORY_ITEM_LENGTH = 2_000;
const ALLOWED_OPEN_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "google.com",
  "www.google.com",
  "wa.me",
  "maps.google.com",
  "mail.google.com",
]);

interface UpstreamResult {
  raw: string | null;
}

function sanitizeHistory(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (item): item is { role: string; content: string } =>
        !!item &&
        typeof item === "object" &&
        ((item as { role?: unknown }).role === "user" ||
          (item as { role?: unknown }).role === "assistant") &&
        typeof (item as { content?: unknown }).content === "string",
    )
    .slice(-MAX_HISTORY_MESSAGES)
    .map((item) => ({
      role: item.role as "user" | "assistant",
      content: item.content.slice(0, MAX_HISTORY_ITEM_LENGTH),
    }))
    .filter((item) => item.content.trim().length > 0);
}

function sanitizeReply(raw: string) {
  const parsed = parseReply(raw);
  const action = parsed.action;
  if (!action) return { reply: parsed.reply.slice(0, 4_000) };

  const arg = action.arg?.slice(0, 500);
  if (action.action === "search" && arg) {
    return { reply: parsed.reply.slice(0, 4_000), action: { action: "search", arg } };
  }
  if (action.action === "open" && arg) {
    try {
      const url = new URL(arg);
      if (url.protocol === "https:" && ALLOWED_OPEN_HOSTS.has(url.hostname)) {
        return {
          reply: parsed.reply.slice(0, 4_000),
          action: { action: "open", arg: url.toString() },
        };
      }
    } catch {
      // Invalid URLs are deliberately ignored.
    }
  }
  if (["torch_on", "torch_off", "battery", "sleep", "alarm"].includes(action.action)) {
    return { reply: parsed.reply.slice(0, 4_000), action: { action: action.action } };
  }
  return { reply: parsed.reply.slice(0, 4_000) };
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

  let body: { history?: unknown; text?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "invalid request body" }, { status: 400 });
  }
  if (typeof body.text !== "string") {
    return NextResponse.json({ error: "text required" }, { status: 400 });
  }
  const text = body.text.trim();
  if (!text) return NextResponse.json({ error: "text required" }, { status: 400 });
  if (text.length > MAX_TEXT_LENGTH) {
    return NextResponse.json({ error: "text too long" }, { status: 413 });
  }

  const history = sanitizeHistory(body.history);
  const system = `${JARVIS_PERSONA}\n\n${buildContext(new Date())}`;

  try {
    const result = geminiKey
      ? await callGemini(geminiKey, system, history, text)
      : await callOpenAI(openaiKey as string, system, history, text);
    if (!result.raw) {
      return NextResponse.json({ reply: null, error: "empty reply" }, { status: 502 });
    }
    return NextResponse.json(sanitizeReply(result.raw), { status: 200 });
  } catch {
    return NextResponse.json({ reply: null, error: "upstream unreachable" }, { status: 502 });
  }
}
