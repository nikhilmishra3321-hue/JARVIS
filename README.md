# J.A.R.V.I.S. — Voice Assistant PWA 🤖

An Iron Man–style voice assistant you can **install on your phone like a real app**.
Built with Next.js 15 + React 19 + TypeScript. Voice in (Web Speech API), voice out
(speech synthesis with a deep J.A.R.V.I.S. tone), arc-reactor UI, haptic feedback,
offline-capable service worker, and a fully tested command engine.

## Conversational brain (movie-style chat) 🧠

Works with **Gemini** (recommended, has a free tier) or OpenAI. Add your key in `.env.local`:

```
# Google Gemini (from https://aistudio.google.com/apikey)
GEMINI_API_KEY=AIza...

# — or, alternatively —
# OPENAI_API_KEY=sk-...
```

Gemini is used automatically when `GEMINI_API_KEY` is set; otherwise OpenAI.
On Vercel, add the same variable in Project Settings → Environment Variables.

Any utterance that isn't a known local command is sent to the model with the
J.A.R.V.I.S. persona (`lib/persona.ts`) — full open-ended chat, remembering the
last 8 turns, in the dry British-butler voice. The model can also trigger device
actions by emitting an `ACTION:` line, parsed in `lib/persona.ts`.

**Without a key, nothing breaks** — the app falls back to the offline web-search behaviour.

## What it can do (say or type)

| Command | What happens |
|---|---|
| "Hello" / "Good morning" | Greets you |
| "What time is it" / "What's the date" | Speaks the time / date |
| "Open YouTube / Google / WhatsApp / Maps / Gmail" | Opens the app/site |
| "Search for quantum computing" | Opens a web search |
| "Calculate 42 * 7" | Does math and speaks the result |
| "Turn on torch" / "torch off" | Toggles your phone's flashlight |
| "Battery status" | Speaks your real battery level |
| "Tell me a joke" / "Run diagnostics" / "Goodbye" | Fun, status & shutdown replies |

Unknown commands automatically become a web search.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # unit tests for the command engine
npm run build    # production build
```

> **Important:** microphone access requires HTTPS (or localhost). On your phone,
> use the deployed URL — do NOT open via `file://`.

## How to turn this into a phone app / assistant

### Option 1 — Install as an app directly (fastest, no stores) ✅ recommended
1. Deploy: push to GitHub, then import on [vercel.com](https://vercel.com).
2. Open the URL in **Chrome (Android)** or **Safari (iOS)**.
3. Android: ⋮ menu → **"Add to Home screen / Install app"**. iOS: Share → **"Add to Home Screen"**.
4. It now launches fullscreen with its own icon — exactly like a native app.

### Option 2 — Wrap as a real APK (Play Store / sideload)
- Use [PWABuilder.com](https://www.pwabuilder.com) → paste your deployed URL → download the
  **Android APK/AAB** (it generates the TWA project for you), then sideload or publish.

### Option 3 — Full native evolution
- **React Native (Expo)** port with `expo-speech`, `expo-speech-recognition`, `expo-brightness`
  for deeper hardware control, then build with **EAS Build**.
- Add **hotword detection** ("Hey Jarvis") via `@picovoice/porcupine-web` or Porcupine native SDK.

## Project structure

```
app/            layout, page (UI), manifest, service-worker registration, api/chat route
lib/command-engine.ts   deterministic, unit-tested command parser
lib/router.ts           local-vs-LLM dispatcher
lib/persona.ts          J.A.R.V.I.S. persona prompt + ACTION parsing
lib/speech.ts           text-to-speech + haptics
lib/action-runner.ts    opens apps, searches, torch, battery
public/                 PWA manifest, service worker, app icons
tests/                  vitest unit tests
```

## Adding new commands

Append to `COMMANDS` in `lib/command-engine.ts`:

```ts
{
  pattern: /\bweather\b/i,
  handler: () => ({ handled: true, reply: "Fetching weather…", action: "search:weather today" }),
}
```
