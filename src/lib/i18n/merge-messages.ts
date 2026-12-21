import { validateOverride } from "./icu";

type Messages = { [key: string]: string | Messages };

/**
 * Applies flat overrides ("Home.hero.title" -> "...") on top of the nested
 * default messages. Only keys that already exist are overridden, so a stale
 * row in the database can never inject unexpected keys, and only overrides
 * with the same ICU variables/tags as the default are applied.
 */
export function mergeMessages(defaults: Messages, overrides: Record<string, string>): Messages {
  const result: Messages = structuredClone(defaults);
  for (const [path, value] of Object.entries(overrides)) {
    const parts = path.split(".");
    let node: Messages = result;
    let valid = true;
    for (let i = 0; i < parts.length - 1; i++) {
      const next = node[parts[i]];
      if (typeof next !== "object" || next === null) {
        valid = false;
        break;
      }
      node = next;
    }
    const last = parts[parts.length - 1];
    // Defence in depth: an override that would break formatting is ignored.
    if (valid && typeof node[last] === "string" && value.trim() !== "" && validateOverride(node[last], value) === null) {
      node[last] = value;
    }
  }
  return result;
}

/** Flattens nested messages into "A.b.c" -> value pairs. */
export function flattenMessages(messages: Messages, prefix = ""): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(messages)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") out[path] = value;
    else Object.assign(out, flattenMessages(value, path));
  }
  return out;
}
