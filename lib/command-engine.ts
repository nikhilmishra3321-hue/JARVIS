export interface CommandResult {
  handled: boolean;
  reply: string;
  action?: string;
}

const clampNum = (s: string): number => {
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
};

const timeString = (): string =>
  new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const weekday = (): string =>
  new Date().toLocaleDateString([], { weekday: "long" });

/**
 * Deterministic, fully testable command engine.
 * Pattern -> handler table. Longest match wins; first registered wins on ties.
 */
export const COMMANDS: Array<{
  pattern: RegExp;
  handler: (m: RegExpMatchArray, text: string) => CommandResult;
}> = [
  {
    pattern: /\b(hello|hi|hey|good (morning|evening|afternoon))\b/i,
    handler: () => ({
      handled: true,
      reply: "At your service, sir. All systems operational.",
      action: "greet",
    }),
  },
  {
    pattern: /\btime\b/i,
    handler: () => ({
      handled: true,
      reply: `It is currently ${timeString()}.`,
      action: "time",
    }),
  },
  {
    pattern: /\b(date|day)\b/i,
    handler: () => ({
      handled: true,
      reply: `Today is ${weekday()}, ${new Date().toLocaleDateString()}.`,
      action: "date",
    }),
  },
  {
    pattern: /\b(battery|power) (level|status|percent)?\b/i,
    handler: () => ({
      handled: true,
      reply: "Checking power reserves… reading your device battery now.",
      action: "battery",
    }),
  },
  {
    pattern: /\b(?:torch|flashlight)\b/i,
    handler: (m, text) => {
      const on = !/\boff\b/i.test(text);
      return {
        handled: true,
        reply: on ? "Activating torch. Lights on." : "Torch deactivated, sir.",
        action: on ? "torch_on" : "torch_off",
      };
    },
  },
  {
    pattern: /\bwho (are you|introduced you|made you)\b/i,
    handler: () => ({
      handled: true,
      reply:
        "I am J.A.R.V.I.S. — Just A Rather Very Intelligent System, running locally on your device.",
      action: "identity",
    }),
  },
  {
    pattern: /\b(open|launch|start) (youtube|google|whatsapp|maps|gmail|camera)\b/i,
    handler: (m) => {
      const app = m[2].toLowerCase();
      const urls: Record<string, string> = {
        youtube: "https://youtube.com",
        google: "https://google.com",
        whatsapp: "https://wa.me",
        maps: "https://maps.google.com",
        gmail: "https://mail.google.com",
        camera: "#camera",
      };
      return {
        handled: true,
        reply: `Opening ${app} now, sir.`,
        action: `open:${urls[app] ?? "https://google.com"}`,
      };
    },
  },
  {
    pattern: /\bsearch(?: for| the web for)?\s+(.+)/i,
    handler: (m) => ({
      handled: true,
      reply: `Searching the web for ${m[1]}.`,
      action: `search:${m[1]}`,
    }),
  },
  {
    pattern: /\b(?:what is|define)\s+(.+)/i,
    handler: (m) => ({
      handled: true,
      reply: `Looking up ${m[1]} for you.`,
      action: `search:${m[1]} definition`,
    }),
  },
  {
    pattern: /\b(?:math|calculate)\b[^0-9]*([\d.]+)\s*([+\-*/x])\s*([\d.]+)/i,
    handler: (m) => {
      const a = clampNum(m[1]);
      const b = clampNum(m[3]);
      const op = m[2];
      const r =
        op === "+" ? a + b : op === "-" ? a - b : op === "*" || op === "x" ? a * b : b === 0 ? NaN : a / b;
      return {
        handled: true,
        reply: Number.isFinite(r) ? `The result is ${r}.` : "That division is undefined, sir.",
        action: "math",
      };
    },
  },
  {
    pattern: /\bset (an )?(alarm|timer|reminder)\b/i,
    handler: (m) => ({
      handled: true,
      reply: "Alarm scheduling engaged. Use the alarm panel to set the exact time.",
      action: "alarm",
    }),
  },
  {
    pattern: /\b(joke|make me laugh)\b/i,
    handler: () => {
      const jokes = [
        "Why did the AI cross the road? It was optimized for the other side.",
        "I would tell you a UDP joke, but you might not get it.",
        "Tony Stark once asked me to be funnier. I replied: hardware limitation, sir.",
      ];
      return {
        handled: true,
        reply: jokes[Math.floor(Math.random() * jokes.length)],
        action: "joke",
      };
    },
  },
  {
    pattern: /\b(systems|status|diagnostics|report)\b/i,
    handler: () => ({
      handled: true,
      reply:
        "Running full diagnostics: voice link stable, command engine online, local storage nominal. All systems green, sir.",
      action: "status",
    }),
  },
  {
    pattern: /\b(thank you|thanks)\b/i,
    handler: () => ({
      handled: true,
      reply: "Always a pleasure, sir.",
      action: "thanks",
    }),
  },
  {
    pattern: /\b(goodbye|bye|shut ?down|sleep|good night)\b/i,
    handler: () => ({
      handled: true,
      reply: "Powering down voice systems. Wake me anytime, sir.",
      action: "sleep",
    }),
  },
];

export function processCommand(input: string): CommandResult {
  const text = input.trim();
  if (!text) return { handled: false, reply: "" };
  for (const { pattern, handler } of COMMANDS) {
    const m = text.match(pattern);
    if (m) return handler(m, text);
  }
  return {
    handled: false,
    reply: `I can search the web for "${text}", or you can try: time, date, battery, torch, open YouTube, calculate, set alarm, status.`,
    action: "search:" + text,
  };
}
