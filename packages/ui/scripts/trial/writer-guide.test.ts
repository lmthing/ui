import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { allowedAttributes, allowedModules } from "../purity/allowed";
import { checkPart } from "../purity";
import { typeFindings } from "./check-part";
import { writerGuide, writerGuideFile } from "./writer-guide";

const here = fileURLToPath(new URL("./", import.meta.url));
const sample = readFileSync(join(here, "sample/Milestone.tsx.txt"), "utf8");
const samplePrompt = readFileSync(join(here, "sample/Milestone.prompt.md"), "utf8");

describe("the coding model's guide", () => {
  const guide = writerGuide();

  it("is kept up to date in src/trial (pnpm trial:guide)", () => {
    expect(readFileSync(writerGuideFile, "utf8")).toBe(guide);
  });

  it("names every allowed kit tag that takes no function, and only allowed attributes", () => {
    const tags = Object.entries(allowedModules.kit).flatMap(([name, use]) => (use === "tag" ? [name] : []));
    for (const tag of tags.filter((name) => name !== "KitShare")) expect(guide).toContain(`\`<${tag}>\``);
    expect(guide).not.toContain("`<KitShare>`");
    // Attribute names only: names inside an object type (`{ id: string; ... }`) are not attributes.
    const listed = [...guide.matchAll(/^- `<Kit\w+>` (.*)$/gmu)].flatMap(([, line]) =>
      [...line!.replace(/\{[^{}]*\}/gu, "{}").matchAll(/(?:^|; )(\w+)\??:/gu)].map(([, name]) => name!),
    );
    expect(listed.length).toBeGreaterThan(0);
    expect(listed.filter((name) => !allowedAttributes.includes(name))).toEqual([]);
  });

  it("says how to look up by a run-time key and how to read arrays", () => {
    expect(guide).toContain("__proto__: null");
    expect(guide).toContain("`.at(i)`");
  });

  it("shows a sample part that passes the looks-only check", () => {
    expect(checkPart({ file: "src/trial/Milestone.tsx", source: sample, prompt: samplePrompt })).toEqual([]);
    expect(guide).toContain(sample.trimEnd());
  });
});

describe("the fast lane's type check", () => {
  // Written beside real parts so `../catalog` and `../kit` resolve, and removed after.
  const ok = join(here, "../../src/trial/TypeProbeOk.tsx");
  const bad = join(here, "../../src/trial/TypeProbeBad.tsx");
  beforeAll(() => {
    writeFileSync(ok, sample.replaceAll("Milestone", "TypeProbeOk"));
    writeFileSync(bad, sample.replaceAll("Milestone", "TypeProbeBad").replace('role="display"', 'role="huge"'));
  });
  afterAll(() => {
    rmSync(ok, { force: true });
    rmSync(bad, { force: true });
  });

  it("reports a type error in a part with its line, and nothing for a part that types", () => {
    expect(typeFindings(ok)).toEqual([]);
    const findings = typeFindings(bad);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ line: 26, rule: "TS2322" });
  }, 60_000);
});
