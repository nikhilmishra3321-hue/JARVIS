import { describe, it, expect } from "vitest";
import { processCommand, COMMANDS } from "../lib/command-engine";

describe("processCommand", () => {
  it("greets the user", () => {
    const r = processCommand("hey jarvis");
    expect(r.handled).toBe(true);
    expect(r.reply).toMatch(/service/i);
  });

  it("reports time", () => {
    const r = processCommand("what is the time");
    expect(r.handled).toBe(true);
    expect(r.reply).toMatch(/currently/i);
  });

  it("reports date", () => {
    expect(processCommand("what day is it").handled).toBe(true);
  });

  it("maps torch on/off", () => {
    expect(processCommand("turn on torch").action).toBe("torch_on");
    expect(processCommand("turn torch off").action).toBe("torch_off");
  });

  it("opens apps with urls", () => {
    expect(processCommand("open youtube").action).toBe("open:https://youtube.com");
  });

  it("builds web search actions", () => {
    const r = processCommand("search for best laptops 2026");
    expect(r.action).toBe("search:best laptops 2026");
  });

  it("does math", () => {
    expect(processCommand("calculate 12 * 4").reply).toBe("The result is 48.");
    expect(processCommand("math 10 / 2").reply).toBe("The result is 5.");
    expect(processCommand("calculate 1 / 0").reply).toMatch(/undefined/i);
  });

  it("falls back to web search with guidance", () => {
    const r = processCommand("who won the cricket world cup");
    expect(r.action).toBe("search:who won the cricket world cup");
    expect(r.reply).toMatch(/try:/i);
  });

  it("handles empty input safely", () => {
    expect(processCommand("   ").handled).toBe(false);
  });

  it("has no duplicate command patterns", () => {
    const actions = COMMANDS.map((c: { pattern: RegExp }) => c.pattern.source);
    expect(new Set(actions).size).toBe(actions.length);
  });
});
