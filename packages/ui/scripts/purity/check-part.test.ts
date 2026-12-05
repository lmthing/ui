import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { describe, expect, it } from "vitest";
import { checkPart } from "./check-part";

const fixtures = fileURLToPath(new URL("./fixtures/", import.meta.url));
const prompt =
  "## Purpose\n\nA card with a title and a note.\n\n## Pick\n\nChoose it for a titled note, not a list.\n";

function load(folder: string) {
  return readdirSync(join(fixtures, folder))
    .filter((name) => name.endsWith(".tsx.txt"))
    .map((name) => {
      const raw = readFileSync(join(fixtures, folder, name), "utf8");
      const [expectLine = "", triesLine = ""] = raw.split("\n");
      const own = join(fixtures, folder, name.replace(/\.tsx\.txt$/, ".prompt.md.txt"));
      let partPrompt = prompt;
      try {
        partPrompt = readFileSync(own, "utf8");
      } catch {
        // most fixtures share the plain prompt
      }
      return {
        name: name.replace(/\.txt$/, ""),
        expected: expectLine.replace("// expect: ", "").split(", "),
        tries: triesLine.replace("// tries: ", ""),
        part: { file: `src/components/${name.replace(/\.txt$/, "")}`, source: raw, prompt: partPrompt },
      };
    });
}

describe("checkPart: clean fixtures", () => {
  it.each(load("clean"))("$name passes ($tries)", ({ part }) => {
    expect(checkPart(part)).toEqual([]);
  });
});

describe("checkPart: hostile fixtures", () => {
  const hostile = load("hostile");
  it("has at least 25 hostile parts", () => expect(hostile.length).toBeGreaterThanOrEqual(25));
  it.each(hostile)("$name fails for $expected ($tries)", ({ part, expected }) => {
    const rules = [...new Set(checkPart(part).map((finding) => finding.rule))].sort();
    expect(rules).toEqual([...expected].sort());
  });
});

describe("checkPart: inputs", () => {
  const source = readFileSync(join(fixtures, "clean/Plain.tsx.txt"), "utf8");
  it("fails a part without its prompt", () => {
    const findings = checkPart({ file: "src/components/Plain.tsx", source, prompt: undefined });
    expect(findings.map((finding) => finding.rule)).toEqual(["prompt"]);
  });
  it("fails a file that is not one PascalCase .tsx", () => {
    expect(checkPart({ file: "src/components/plain.ts", source, prompt })[0]?.rule).toBe("parse");
  });
  it("fails a part whose view is not exported under its id", () => {
    const findings = checkPart({ file: "src/components/Other.tsx", source, prompt });
    expect(findings.map((finding) => finding.rule)).toEqual(["top-level", "meta"]);
  });
  it("reports file, line and a plain reason", () => {
    const bad = source.replace("const density", "fetch(title);\n  const density");
    const [finding] = checkPart({ file: "src/components/Plain.tsx", source: bad, prompt });
    expect(finding).toMatchObject({
      file: "src/components/Plain.tsx",
      rule: "global",
      reason: 'global "fetch" is not allowed',
    });
    expect(bad.split("\n")[finding!.line - 1]).toContain("fetch(title)");
  });
  it("accepts a part in a pack folder with the pack's relative imports", () => {
    const pack = source
      .replaceAll('"../catalog"', '"../../../catalog"')
      .replaceAll('"../kit"', '"../../../kit"');
    expect(checkPart({ file: "src/packs/home/components/Plain.tsx", source: pack, prompt })).toEqual([]);
    expect(checkPart({ file: "src/components/Plain.tsx", source: pack, prompt }).length).toBeGreaterThan(0);
  });
});
