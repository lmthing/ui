import { expect, it } from "vitest";
import { checkSource } from "./ast";

const comments = (count: number) => Array.from({ length: count }, () => "// counted comment").join("\n");
it("does not limit function length and ignores non-source files", () => {
  expect(checkSource("/ui", "/ui/src/a.ts", `function long() {\n${comments(200)}\n}`, new Set())).toEqual([]);
  expect(checkSource("/ui", "/ui/test/a.json", comments(100), new Set())).toEqual([]);
});
