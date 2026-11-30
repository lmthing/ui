import { expect, it } from "vitest";
import { writePrompt } from "./prompt";
import { linesSchema, scopeFor } from "./scope";

it("gives the live Writer content only in its choices, prompt and output schema", () => {
  const request = "A simple list of plants";
  const scope = scopeFor(request);
  expect(scope.ids).toContain("List");
  expect(scope.ids).not.toContain("Header");
  expect(scope.ids).not.toContain("TabBar");
  expect(writePrompt(scope, request)).toContain("The host draws the screen chrome.");
  expect(writePrompt(scope, request)).not.toMatch(/\b(?:Header|TabBar)\b/);
  expect(JSON.stringify(linesSchema(scope))).not.toMatch(/"const":"(?:Header|TabBar)"/);
});
