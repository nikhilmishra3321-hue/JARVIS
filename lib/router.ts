import { processCommand } from "./command-engine";
import type { JarvisAction } from "./persona";

/**
 * Single decision point for every user utterance:
 * known commands stay local (fast, offline, free); anything else
 * goes to the LLM brain when available.
 */
export function routeUtterance(text: string): {
  useLocal: boolean;
  action?: JarvisAction;
} {
  const local = processCommand(text);
  if (local.handled) {
    return { useLocal: true, action: local.action ? splitAction(local.action) : undefined };
  }
  return { useLocal: false };
}

/** Converts the flat "verb:arg" strings from command-engine into JarvisAction. */
export function splitAction(flat: string): JarvisAction {
  const i = flat.indexOf(":");
  if (i === -1) return { action: flat };
  return { action: flat.slice(0, i), arg: flat.slice(i + 1) };
}
