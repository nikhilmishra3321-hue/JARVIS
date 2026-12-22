import { describe, expect, it } from "vitest";
import { buildContext, parseReply } from "../lib/persona";

describe("parseReply", () => {
  it("returns plain replies without an action", () => {
    expect(parseReply("Hello there.")).toEqual({ reply: "Hello there." });
  });

  it("extracts a trailing action line", () => {
    expect(parseReply("Opening YouTube.\nACTION: open:https://youtube.com")).toEqual({
      reply: "Opening YouTube.",
      action: { action: "open", arg: "https://youtube.com" },
    });
  });

  it("builds a date and time context", () => {
    const context = buildContext(new Date("2026-12-22T12:00:00Z"));
    expect(context).toContain("Context: it is");
  });
});
