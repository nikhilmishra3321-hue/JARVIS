import { describe, it, expect } from "vitest";
import { routeUtterance, splitAction } from "../lib/router";
import { parseReply } from "../lib/persona";

describe("routeUtterance", () => {
  it("routes known commands locally", () => {
    expect(routeUtterance("what time is it")).toEqual({ useLocal: true, action: { action: "time" } });
    expect(routeUtterance("turn on torch")).toEqual({ useLocal: true, action: { action: "torch_on" } });
  });

  it("sends open-ended questions to the LLM brain", () => {
    expect(routeUtterance("who won the cricket world cup").useLocal).toBe(false);
    expect(routeUtterance("explain quantum entanglement like I am five").useLocal).toBe(false);
  });

  it("converts flat action strings", () => {
    expect(splitAction("open:https://youtube.com")).toEqual({
      action: "open",
      arg: "https://youtube.com",
    });
    expect(splitAction("sleep")).toEqual({ action: "sleep" });
  });
});

describe("parseReply", () => {
  it("extracts ACTION lines and strips them from speech", () => {
    const r = parseReply("Right away, sir.\nACTION: open:https://youtube.com");
    expect(r.reply).toBe("Right away, sir.");
    expect(r.action).toEqual({ action: "open", arg: "https://youtube.com" });
  });

  it("handles replies without actions", () => {
    const r = parseReply("Merely a flesh wound, sir.");
    expect(r.reply).toBe("Merely a flesh wound, sir.");
    expect(r.action).toBeUndefined();
  });

  it("handles action-only lines", () => {
    expect(parseReply("ACTION: torch_on").action).toEqual({ action: "torch_on" });
  });
});
