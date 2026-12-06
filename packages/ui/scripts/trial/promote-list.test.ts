import { readFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import { describe, expect, it } from "vitest";
import { promoteList } from "./promote-list";

const read = (name: string) => readFile(fileURLToPath(new URL(`./sample/${name}`, import.meta.url)), "utf8");

describe("promoteList", async () => {
  const strip = await read("PlantStatusStrip.tsx.txt");
  it("makes each row an addressed item with its own root and declares items", () => {
    const { source, itemParts } = promoteList(strip, "PlantStatusStrip", { key: "plants", defaults: {} });
    expect(itemParts).toEqual(["root", "name", "status"]);
    expect(source).toContain('parts: ["root"],\n  items: { key: "plants", parts: ["root","name","status"] }');
    expect(source).toContain(
      "{plants.map((plant, i) => (\n          <PromotedItem key={`r${i + 1}`} index={i}><KitCard",
    );
    expect(source).toMatch(/<KitCard\s+part="root"/u);
    expect(source).not.toContain('part="plant"');
    expect(source).toContain("</KitCard></PromotedItem>");
    expect(source).toContain("import { KitCard, KitStrip, KitText, PartContext, usePartContext }");
    expect(source.startsWith('import type { ReactNode } from "react";\n')).toBe(true);
    expect(source).toContain("item: `r${index + 1}`");
  });
  it("gives written props their line's words as defaults", () => {
    const titled = strip
      .replace(
        "export const props = z.strictObject({",
        "export const props = z.strictObject({\n  title: text(30),",
      )
      .replace("{ plants }: Props", "{ plants, title }: Props");
    const { source } = promoteList(titled, "PlantStatusStrip", {
      key: "plants",
      defaults: { title: "My plants" },
    });
    expect(source).toContain("const trialProps = z.strictObject({");
    expect(source).toContain(
      'export const props = trialProps.extend({ title: trialProps.shape.title.default("My plants") });',
    );
  });
  it("adds the row index when the rows are drawn without one", () => {
    const plain = strip
      .replace("plants.map((plant, i) =>", "plants.map((plant) =>")
      .replaceAll("`r${i + 1}`", '"row"');
    const { source } = promoteList(plain, "PlantStatusStrip", { key: "plants", defaults: {} });
    expect(source).toContain("plants.map((plant, rowIndex) =>");
    expect(source).toContain('<PromotedItem key={"row"} index={rowIndex}>');
  });
  it("refuses a part that does not draw its rows with one map", async () => {
    const milestone = await read("Milestone.tsx.txt");
    expect(() => promoteList(milestone, "Milestone", { key: "value", defaults: {} })).toThrow(
      /draws value with 0 \.map calls/u,
    );
  });
});
