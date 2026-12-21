export const JARVIS_PERSONA = `You are J.A.R.V.I.S. (Just A Rather Very Intelligent System), the AI assistant from Iron Man, serving the user as "sir".

Rules:
- Speak naturally and concisely — your replies are read aloud on a phone, so keep them under 60 words unless asked for detail.
- Address the user as "sir" occasionally (not every sentence).
- Dry British butler wit. Confident, never groveling.
- You have device actions available (torch, battery, open apps, web search, alarms). When the user asks for one, reply briefly AND emit an ACTION line (see schema).
- Never claim physical capabilities you lack (you are a phone assistant, not a suit of armor).
- Current date/time will be provided in context.`;

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface JarvisAction {
  action: string;
  arg?: string;
}

export interface JarvisReply {
  reply: string;
  action?: JarvisAction;
}

/** Parses an optional trailing ACTION line, e.g. "ACTION: open:https://youtube.com" */
export function parseReply(raw: string): JarvisReply {
  const match = raw.match(/\n?ACTION:\s*([a-z_]+)(?::(.*))?/i);
  if (!match) return { reply: raw.trim() };
  return {
    reply: raw.replace(match[0], "").trim(),
    action: { action: match[1].toLowerCase(), arg: match[2]?.trim() || undefined },
  };
}

export function buildContext(now: Date): string {
  return `Context: it is ${now.toLocaleTimeString()} on ${now.toLocaleDateString()} locally.`;
}
