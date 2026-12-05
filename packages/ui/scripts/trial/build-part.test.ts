import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { describe, expect, it } from "vitest";
import { partHash } from "../../src/catalog";
import { buildPart } from "./build-part";
import { dataSource, viewSource } from "./part-source";

const dir = fileURLToPath(new URL("../../node_modules/.cache/trial-test/", import.meta.url));
const part = `import { z } from "zod";
import { text, type Meta, type Props } from "../catalog";
import { KitCard, KitText as Words, KitIcon } from "../kit";

export const meta = {
  id: "Badge", group: "content", region: "body", weight: 1, tier: "phone",
  realPath: "A label on one thing.", parts: ["root", "label"], states: ["filled"],
} as const satisfies Omit<Meta, "purpose" | "pick">;
export const props = z.strictObject({ label: text(20) });
export const examples = [{ label: "New" }];
const unused = KitIcon;
function shout(value: string) { return value.toUpperCase(); }
export function Badge({ label }: Props<typeof props, Meta>) {
  return <KitCard part="root"><Words part="label">{shout(label)}</Words></KitCard>;
}
`;
const prompt =
  "## Purpose\n\nMark one thing with a short label.\n\n## Pick\n\nA one-word status on a thing.\n";
const unchecked = async () => ({ checked: false as const });

async function write(source: string, name = "Badge", where = dir) {
  await mkdir(where, { recursive: true });
  const file = join(where, `${name}.tsx`);
  await writeFile(file, source);
  await writeFile(join(where, `${name}.prompt.md`), prompt);
  return file;
}

describe("part source", () => {
  it("keeps the view, its helpers and the kit names it uses, and nothing from the data", () => {
    const { source, imports } = viewSource("Badge.tsx", part, "Badge");
    expect(imports).toEqual({ "@lmthing/ui/kit": ["KitCard", "KitText"] });
    expect(source).toContain("function shout");
    expect(source).toContain("KitText as Words");
    expect(source).not.toMatch(/zod|catalog|examples|KitIcon|unused/);
  });
  it("keeps the data without the kit, and refuses imports outside the scope", () => {
    const { source } = dataSource("Badge.tsx", part, { "../catalog": "/abs/catalog.ts", zod: "zod" });
    expect(source).toContain('from "/abs/catalog.ts"');
    expect(source).not.toMatch(/kit|function Badge/);
    const leaky = part
      .replace("return <KitCard", "fetch(label);\n  return <KitCard")
      .replace('import { z } from "zod";', 'import { z } from "zod";\nimport { fetch } from "../net";');
    expect(() => viewSource("Badge.tsx", leaky, "Badge")).toThrow(/outside this build's scope/);
    expect(() => viewSource("Badge.tsx", part.replace("{ label }", "{ label = text(3) }"), "Badge")).toThrow(
      /text from "..\/catalog" is outside/,
    );
  });
});

describe("buildPart", () => {
  it("builds data, prompt and a module that requires only its host's scope, addressed by its hash", async () => {
    const built = await buildPart(await write(part), "badge", { purity: unchecked, unchecked: true });
    const { hash, ...content } = built;
    expect(hash).toBe(partHash(content));
    expect(built.meta).toMatchObject({ id: "Badge", purpose: "Mark one thing with a short label." });
    expect(built.props).toMatchObject({ type: "object", required: ["label"], additionalProperties: false });
    expect([...built.module.matchAll(/require\("([^"]+)"\)/gu)].map(([, name]) => name).sort()).toEqual([
      "@lmthing/ui/kit",
      "react/jsx-runtime",
    ]);
    expect((await buildPart(await write(part), "badge", { purity: unchecked, unchecked: true })).hash).toBe(
      hash,
    );
    const elsewhere = await write(part, "Badge", join(dir, "elsewhere/deeper"));
    expect((await buildPart(elsewhere, "badge", { purity: unchecked, unchecked: true })).hash).toBe(hash);
  });
  it("fails closed without the purity check and on any purity finding", async () => {
    const file = await write(part);
    await expect(buildPart(file, "badge", { purity: unchecked })).rejects.toThrow(/purity check/);
    const finding = async () => ({
      checked: true as const,
      findings: [{ line: 3, rule: "global", reason: "window" }],
    });
    await expect(buildPart(file, "badge", { purity: finding })).rejects.toThrow(/line 3 global: window/);
  });
  it("refuses meta that could act and examples the schema refuses", async () => {
    const acting = part.replace(
      'states: ["filled"],',
      'states: ["filled"], actions: { parts: { root: ["press"] } },',
    );
    await expect(
      buildPart(await write(acting), "badge", { purity: unchecked, unchecked: true }),
    ).rejects.toThrow();
    const wrong = part.replace('[{ label: "New" }]', '[{ label: "" }]');
    await expect(
      buildPart(await write(wrong), "badge", { purity: unchecked, unchecked: true }),
    ).rejects.toThrow(/every example/);
  });
});
