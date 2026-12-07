import { readFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import { describe, expect, it } from "vitest";
import {
  componentPath,
  exampleDoor,
  exampleLine,
  exampleLiteral,
  listFile,
  packTestEdits,
  promotePrompt,
  promoteSource,
} from "./promote-source";

const texts = {
  words: "Show my milestones",
  purpose: "One milestone the person reached, with when.",
  pick: "One milestone. Not a list of steps (Steps).",
  near: { need: "Show the steps of setting up", expect: "Steps" },
};

describe("promoteSource", async () => {
  const sample = await readFile(
    fileURLToPath(new URL("./sample/PlantStatusStrip.tsx.txt", import.meta.url)),
    "utf8",
  );
  const shape = { key: "plants", defaults: {} };
  const target = { id: "StatusStrip", pack: "home" };
  it("turns a list trial into a pack component", () => {
    const out = promoteSource(sample, "PlantStatusStrip", target, texts, { plants: [] }, shape);
    expect(out).toContain('from "../../../catalog"');
    expect(out).toContain('from "../../../kit"');
    expect(out).toContain('import { prompt } from "../../../entry/prompt-StatusStrip.generated";');
    expect(out).toMatch(/id: "StatusStrip",\s+status: "ready",\s+purpose: prompt\.purpose,/u);
    expect(out).toContain("as const satisfies Meta;");
    expect(out).toContain("export function StatusStrip(");
    expect(out).not.toContain("export function PlantStatusStrip(");
    expect(out).toContain('choose("Show the steps of setting up", "Steps")');
    expect(out).toContain('write("Show my milestones")');
    expect(out).toContain('return {"plants":[]};');
  });
  it("draws a list's fallback from the cast's records, else placeholder titles (T8)", () => {
    const example = { plants: [{ name: "Fern", status: "Due" }, { name: "Aloe", status: "Fine" }] };
    const out = promoteSource(sample, "PlantStatusStrip", target, texts, example, shape);
    expect(out).toContain("export function fallback({ cast, lang }: FallbackInput)");
    expect(out).toContain('"name": (item && titleOf(item, cellMax(cells["name"], 20), type)) ?? placeholderTitle(i, lang)');
    expect(out).toContain('"status": detailOf(item, cellMax(cells["status"], 20), type)!');
    expect(out).toMatch(/import \{[^}]*itemsOf[^}]*\} from "\.\.\/\.\.\/\.\.\/catalog";/u);
  });
  it("keeps core paths and leaves status out in the core", () => {
    const out = promoteSource(sample, "PlantStatusStrip", { ...target, pack: "core" }, texts, {}, shape);
    expect(out).toContain('from "../catalog"');
    expect(out).not.toContain('status: "ready"');
    expect(componentPath({ id: "Reached", pack: "core" })).toBe("components/Reached.tsx");
  });
  it("fails on a source that is not the trial shape", () => {
    expect(() => promoteSource("export const x = 1;", "Milestone", target, texts, {}, shape)).toThrow(
      /catalog import/u,
    );
  });
});

describe("wiring", () => {
  it("rewrites purpose and pick, keeps the writer bullets", () => {
    const out = promotePrompt(
      "## Purpose\n\nOld.\n\n## Pick\n\nUse KitRow.\n\n## Writer\n\n- Keep.\n",
      texts,
    );
    expect(out).toBe(`## Purpose\n\n${texts.purpose}\n\n## Pick\n\n${texts.pick}\n\n## Writer\n\n- Keep.\n`);
  });
  it("adds an example line with a free id and escapes the door literal", () => {
    expect(exampleLine("StatusStrip", { a: 1 }, ["ss1"])).toBe('{"id":"ss2","c":"StatusStrip","a":1}');
    expect(exampleLiteral('{"t":"it\'s"}\n')).toBe('\'{"t":"it\\\'s"}\\n\'');
  });
  it("edits the pack tests that list or count components", () => {
    const test = [
      'import {\n  pack,\n  Turns,\n} from "..";',
      'const ids = [\n  "Turns",\n];',
      "expect([Turns].map((def) => def.meta.id)).toEqual(ids);",
      "expect(defs).toHaveLength(1);",
      'expect(probes.some((probe) => probe.kind === "read")).toBe(true);',
    ].join("\n");
    const out = packTestEdits(test, "StatusStrip");
    expect(out).toContain("  Turns,\n  StatusStrip,\n} from");
    expect(out).toContain('"Turns",\n  "StatusStrip",\n];');
    expect(out).toContain("[Turns, StatusStrip].map((def)");
    expect(out).toContain("toHaveLength(2)");
    expect(out).toContain("if (def.meta.actions) expect(");
    const oneLine = packTestEdits(
      'const ids = ["Things", "Loans"] as const;\nconst x = path.split("/") as [string, string];',
      "LoanTiles",
    );
    expect(oneLine).toContain('const ids = ["Things", "Loans", "LoanTiles"] as const;');
    expect(oneLine).toContain("as [string, string];");
  });
  it("lists a file and folds the list into one line past twenty lines", () => {
    expect(listFile("Files:\n- `A.tsx`\n\nRules.\n", "B.tsx")).toBe(
      "Files:\n- `A.tsx`\n- `B.tsx`\n\nRules.\n",
    );
    const long = ["# x", ...Array.from({ length: 19 }, (_, i) => `- \`C${i}.tsx\``), ""].join("\n");
    const folded = listFile(long, "D.tsx").split("\n");
    expect(folded).toHaveLength(3);
    expect(folded[1]).toMatch(/^- `C0\.tsx` .* `D\.tsx`$/u);
  });
  it("replaces a pack door's example in each form packs write it (T8)", () => {
    const declaration = "export const example =\n  'new';";
    for (const door of [
      "x\nexport const example =\n  'old';\ny",
      "x\nexport const example = `old`;\ny",
      "x\nexport const example = [\n  'a',\n  \"\",\n].join(\"\\n\");\ny",
    ])
      expect(exampleDoor(door, declaration)).toBe(`x\n${declaration}\ny`);
    expect(() => exampleDoor("nothing", declaration)).toThrow(/no example declaration/u);
  });
});
