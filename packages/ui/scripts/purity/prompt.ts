import { parsePrompt } from "../build/entries";
import type { PurityFinding } from "./walk";

const unsafe = /[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029]|:\/\//;
const maxLength = 4000;

/** A part's prompt file is plain text in the catalog's Purpose / Pick / Writer layout: no links or control characters. */
export function checkPrompt(file: string, source: string): PurityFinding[] {
  const finding = (reason: string): PurityFinding[] => [{ file, line: 1, rule: "prompt", reason }];
  let text;
  try {
    text = parsePrompt(file, source);
  } catch {
    return finding("expected the Purpose, Pick and optional Writer layout");
  }
  const fields = [text.purpose, text.pick, ...(text.writeHints ?? [])];
  if (fields.join("").length > maxLength)
    return finding(`prompt text is longer than ${maxLength} characters`);
  const bad = fields.find((field) => unsafe.test(field));
  if (bad === undefined) return [];
  const line = source.split("\n").findIndex((row) => row.includes(bad)) + 1;
  return [
    {
      file,
      line: Math.max(line, 1),
      rule: "prompt",
      reason: "prompt text may not hold links or control characters",
    },
  ];
}
