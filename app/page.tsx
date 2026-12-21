"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { processCommand } from "@/lib/command-engine";
import { routeUtterance, splitAction } from "@/lib/router";
import type { JarvisAction } from "@/lib/persona";
import { actionRunner } from "@/lib/action-runner";
import { speak, vibrate } from "@/lib/speech";

type Msg = { role: "user" | "jarvis"; text: string };

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

type RecogCtor = new () => SpeechRecognitionLike;

export default function Home() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "jarvis",
      text: "Good to see you again, sir. Tap the reactor and speak, or type a command below.",
    },
  ]);
  const [listening, setListening] = useState(false);
  const [wake, setWake] = useState(false);
  const [input, setInput] = useState("");
  const [supported, setSupported] = useState(true);
  const recogRef = useRef<SpeechRecognitionLike | null>(null);
  const endRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const Ctor =
      (window as unknown as { SpeechRecognition?: RecogCtor }).SpeechRecognition ??
      (window as unknown as { webkitSpeechRecognition?: RecogCtor }).webkitSpeechRecognition;
    if (!Ctor) {
      setSupported(false);
      return;
    }
    const r = new Ctor();
    r.lang = "en-US";
    r.continuous = false;
    r.interimResults = false;
    recogRef.current = r;
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const runAction = useCallback((a?: JarvisAction) => {
    if (!a) return;
    const arg = a.arg ?? "";
    if (a.action === "open" && arg) actionRunner.open(arg);
    else if (a.action === "search" && arg) actionRunner.search(arg);
    else if (a.action === "torch_on") actionRunner.torch(true);
    else if (a.action === "torch_off") actionRunner.torch(false);
    else if (a.action === "battery") actionRunner.battery();
    else if (a.action === "sleep") setWake(false);
    else if (a.action === "alarm") vibrate([120, 80, 120]);
  }, []);

  const askBrain = useCallback(
    async (text: string): Promise<{ reply: string; action?: JarvisAction }> => {
      const history = messages.slice(-8).map((m) => ({
        role: m.role === "user" ? ("user" as const) : ("assistant" as const),
        content: m.text,
      }));
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, history }),
        });
        const data = (await res.json()) as {
          reply: string | null;
          action?: JarvisAction;
          offline?: boolean;
        };
        if (data.reply) return { reply: data.reply, action: data.action };
        // No API key configured (offline:true) or upstream failure:
        // fall back to the local web-search behaviour.
        return {
          reply: `No link to the mainframe right now, sir — searching the web for "${text}" instead.`,
          action: { action: "search", arg: text },
        };
      } catch {
        return {
          reply: `Connection lost, sir. Searching the web for "${text}" instead.`,
          action: { action: "search", arg: text },
        };
      }
    },
    [messages],
  );

  const handleCommand = useCallback(
    (text: string) => {
      if (!text.trim()) return;
      setMessages((m) => [...m, { role: "user", text }]);

      const route = routeUtterance(text);
      if (route.useLocal) {
        const local = processCommand(text);
        setMessages((m) => [...m, { role: "jarvis", text: local.reply }]);
        vibrate(30);
        speak(local.reply);
        runAction(local.action ? splitAction(local.action) : undefined);
        return;
      }

      vibrate(30);
      askBrain(text).then(({ reply, action }) => {
        setMessages((m) => [...m, { role: "jarvis", text: reply }]);
        speak(reply);
        runAction(action);
      });
    },
    [runAction, askBrain],
  );

  const toggleMic = useCallback(() => {
    const r = recogRef.current;
    if (!r) return;
    if (listening) {
      r.stop();
      setListening(false);
      return;
    }
    setListening(true);
    vibrate(20);
    r.onresult = (e) => {
      const transcript = e.results[0][0].transcript;
      setListening(false);
      handleCommand(transcript);
    };
    r.onend = () => setListening(false);
    r.onerror = () => setListening(false);
    r.start();
  }, [listening, handleCommand]);

  const submit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      handleCommand(input);
      setInput("");
    },
    [input, handleCommand],
  );

  return (
    <main className={`jarvis-shell${listening ? " listening" : ""}`}>
      <header className="jarvis-header">
        <h1 className="jarvis-title">J.A.R.V.I.S.</h1>
        <p className="jarvis-sub">JUST A RATHER VERY INTELLIGENT SYSTEM</p>
      </header>

      <div
        className="reactor-wrap"
        role="button"
        aria-label="Toggle microphone"
        onClick={toggleMic}
      >
        <div className="reactor">
          <div className="reactor-core" />
        </div>
        <span className="reactor-status">
          {listening ? "LISTENING…" : wake ? "STANDBY — TAP TO SPEAK" : "TAP TO SPEAK"}
        </span>
      </div>

      <section className="transcript" aria-live="polite">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}`}>
            {m.text}
          </div>
        ))}
        <div ref={endRef as React.RefObject<HTMLDivElement>} />
      </section>

      <p className="hint">
        Try: &ldquo;what time is it&rdquo; &middot; &ldquo;open youtube&rdquo; &middot;
        &ldquo;search for quantum computing&rdquo; &middot; &ldquo;calculate 42 * 7&rdquo;
        &middot; &ldquo;torch on&rdquo; &middot; &ldquo;battery status&rdquo;
        {!supported && <><br />Voice input needs Chrome/Safari — typing works everywhere.</>}
      </p>

      <div className="controls">
        <button
          className={`mic-btn${listening ? " listening" : ""}`}
          onClick={toggleMic}
          disabled={!supported}
        >
          {listening ? "◉ STOP" : "🎤 SPEAK"}
        </button>
      </div>

      <form className="text-row" onSubmit={submit}>
        <input
          className="text-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type a command, sir…"
          aria-label="Type a command"
        />
        <button className="send-btn" type="submit" aria-label="Send">
          ➤
        </button>
      </form>
    </main>
  );
}
