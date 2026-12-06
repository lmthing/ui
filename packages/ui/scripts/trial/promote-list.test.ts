import { readFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import { describe, expect, it } from "vitest";
import { promoteList } from "./promote-list";

const read = (name: string) => readFile(fileURLToPath(new URL(`./sample/${name}`, import.meta.url)), "utf8");

describe("promoteList", async () => {
  const strip = await read("PlantStatusStrip.tsx.txt");
  it("makes each row a kit item that owns its root, may open its record, and declares items", () => {
    const { source, itemParts } = promoteList(strip, "PlantStatusStrip", { key: "plants", defaults: {} });
    expect(itemParts).toEqual(["root", "plant", "name", "status"]);
    expect(source).toContain(
      'parts: ["root"],\n  items: { key: "plants", parts: ["root","plant","name","status"] },\n  actions: { items: { root: ["press"] }, when: { root: { linked: true } } }',
    );
    expect(source).toContain(
      "{plants.map((plant, i) => (\n          <KitItem key={`r${i + 1}`} item={plant.id} goto={plant.goto} label={plant.name}><KitCard",
    );
    expect(source).toMatch(/<KitCard\s+part="plant"/u);
    expect(source).toContain("</KitCard></KitItem>");
    expect(source).toContain("import { KitCard, KitStrip, KitText, KitItem }");
    expect(source).toContain("import { text, type Meta, type Props, screenId }");
    expect(source).toContain(
      "z.strictObject({ name: text(40), status: text(24), goto: screenId.optional() }).overwrite((row) => ({ ...row, linked: row.goto !== undefined }))",
    );
    expect(source).toContain("{ plants }: Props<typeof props, typeof meta>");
  });
  it("addresses a trial's own kit item rows by their stamped id (T5)", () => {
    const tappable = strip
      .replace("status: text(24) }", "status: text(24), goto: text(64).optional() }")
      .replace("import { KitCard, KitStrip, KitText }", "import { KitCard, KitItem, KitStrip, KitText }")
      .replace(
        "<KitCard\n            key={`r${i + 1}`}",
        "<KitItem key={`r${i + 1}`} item={`r${i + 1}`} goto={plant.goto} label={plant.name}><KitCard",
      )
      .replace("</KitCard>\n        ))}", "</KitCard></KitItem>\n        ))}");
    const { source, itemParts } = promoteList(tappable, "PlantStatusStrip", { key: "plants", defaults: {} });
    expect(source).toContain(
      "<KitItem key={`r${i + 1}`} item={plant.id} goto={plant.goto} label={plant.name}><KitCard",
    );
    expect(source).not.toContain(
      "<KitItem key={`r${i + 1}`} item={plant.id} goto={plant.goto} label={plant.name}><KitItem",
    );
    expect(source).not.toContain("screenId");
    expect(source).toContain(".overwrite((row) => ({ ...row, linked: row.goto !== undefined }))");
    expect(itemParts).toEqual(["root", "plant", "name", "status"]);
  });
  it("refuses rows drawn from a destructured row", () => {
    const destructured = strip
      .replace("plants.map((plant, i) =>", "plants.map(({ name, status }, i) =>")
      .replaceAll("plant.status", "status")
      .replaceAll("plant.name", "name");
    expect(() => promoteList(destructured, "PlantStatusStrip", { key: "plants", defaults: {} })).toThrow(
      /not drawn from a named row/u,
    );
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
    expect(source).toContain('<KitItem key={"row"} item={plant.id}');
  });
  it("refuses a part that does not draw its rows with one map", async () => {
    const milestone = await read("Milestone.tsx.txt");
    expect(() => promoteList(milestone, "Milestone", { key: "value", defaults: {} })).toThrow(
      /draws value with 0 \.map calls/u,
    );
  });
});
