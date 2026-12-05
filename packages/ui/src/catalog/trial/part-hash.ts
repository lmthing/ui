import { sha256Hex } from "./sha256";
import type { BuiltPart } from "./built-part";

/** JSON with object keys sorted at every depth: one text for one value, on every host. */
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value === "boolean" || typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error("Canonical JSON has finite numbers only");
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(",")}}`;
  }
  throw new Error(`Canonical JSON cannot hold ${typeof value}`);
}

/**
 * The content address of a built part: SHA-256 over the canonical JSON of everything
 * that is drawn or read (id, meta, props schema, examples, prompt text, module), not the hash.
 */
export function partHash({ part, meta, props, examples, prompt, module }: Omit<BuiltPart, "hash">): string {
  const text = canonicalJson({ part, meta, props, examples, prompt, module });
  return sha256Hex(new TextEncoder().encode(text));
}
