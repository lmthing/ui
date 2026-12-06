import { readFileSync } from "node:fs";
import { fileURLToPath, URL } from "node:url";
import { describe, expect, it } from "vitest";
import { components, fillsSchema, pageButton, type Fills } from "@lmthing/ui/catalog";
import { KitRow, KitText, KitTrail, type PointRegistry } from "@lmthing/ui/kit";
import { checkPart } from "../../scripts/purity";
import { renderInstance } from "../render";
import { checkContract, contractThemes, drawExtension, pressable, type PointExtension } from "./contract";

type Module = { meta: { id: string; fills?: Fills }; [view: string]: unknown };
const modules = import.meta.glob<Module>("../../src/trial/*.tsx", { eager: true });
const src = fileURLToPath(new URL("../../src/trial/", import.meta.url));

/** Every extension in `src/trial` (a trial branch adds its own there), with its source for the purity check. */
const extensions = Object.entries(modules).flatMap(([path, module]) => {
  const fills = module.meta.fills;
  const view = module[module.meta.id];
  if (!fills || typeof view !== "function") return [];
  const file = path.split("/").at(-1)!;
  return [
    {
      id: module.meta.id,
      fills: fillsSchema.parse(fills),
      view: view as PointExtension["view"],
      source: readFileSync(`${src}${file}`, "utf8"),
      prompt: readFileSync(`${src}${file.replace(/\.tsx$/u, ".prompt.md")}`, "utf8"),
      file: `src/trial/${file}`,
    },
  ];
});
/** The drawn markup without the style sheet, which grows with every render in one test file. */
const markup = (html: string) => html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gu, "");
const byId = (id: string) => extensions.find((extension) => extension.id === id)!;

describe("extension contracts", () => {
  it("finds the hand-built extensions", () =>
    expect(extensions.map(({ id }) => id).sort()).toEqual(
      expect.arrayContaining(["ArrowsPager", "OpenRow"]),
    ));
  it.each(extensions)("$id keeps its point's contract", (extension) =>
    expect(checkContract(extension)).toEqual([]),
  );
  it.each(extensions)("$id passes the purity check", ({ file, source, prompt }) =>
    expect(checkPart({ file, source, prompt })).toEqual([]),
  );
});

describe("the arrows pager extension draws as paging: arrows", () => {
  const arrows = byId("ArrowsPager");
  it.each(["previous", "next"] as const)("%s, light and dark, static and interactive", (direction) => {
    const input = pageButton("arrows", direction);
    for (const theme of Object.values(contractThemes))
      for (const interactive of [{}, { interactive: true as const }]) {
        const today = renderInstance("Button", input, "filled", theme, interactive);
        const View = arrows.view;
        const extension = renderInstance("Button", input, "filled", theme, {
          ...interactive,
          draw: () => <View direction={direction} label={input.label} />,
        });
        expect(markup(extension)).toBe(markup(today));
        expect(markup(today)).toContain('aria-label="' + input.label + '"');
      }
  });
  it("sends the same two events: each button's own press", () => {
    for (const sample of [
      { direction: "previous", label: "Previous" },
      { direction: "next", label: "Next" },
    ])
      expect(pressable(drawExtension(arrows, sample, contractThemes.light))).toEqual(["home/c1/root"]);
  });
});

describe("List with no extension draws exactly as before", () => {
  const theme = contractThemes.light;
  const elsewhere: PointRegistry = (component, point) =>
    component === "other" ? () => <KitText role="body">{point}</KitText> : undefined;
  it.each(components.List.examples.map((example, index) => ({ example, index })))(
    "example $index, every state",
    ({ example }) => {
      for (const state of ["filled", "empty", "loading"] as const) {
        const today = markup(renderInstance("List", example, state, theme));
        expect(markup(renderInstance("List", example, state, theme, { points: elsewhere }))).toBe(today);
      }
    },
  );
});

describe("List asks its row point", () => {
  const theme = contractThemes.light;
  const open = byId("OpenRow");
  const registry: PointRegistry = (component, point) =>
    component === "c1" && point === "row" ? open.view : undefined;
  const input = {
    rows: [
      { title: "Fern", meta: "Bathroom", body: "Likes damp soil.", goto: "fern" },
      { title: "Basil", meta: "Kitchen" },
    ],
  };
  it("draws every row through the row extension, with the row's own press", () => {
    const html = renderInstance("List", input, "filled", theme, { points: registry, interactive: true });
    expect(html).toContain("Show more");
    expect(html).toContain('data-testid="home/c1/r2/title"');
    expect(pressable(html)).toEqual(["home/c1/r1/root"]);
  });
  it("keeps skeleton rows while loading", () => {
    const html = renderInstance("List", input, "loading", theme, { points: registry });
    expect(html).not.toContain("Show more");
  });
});

describe("the collection's host-line points", () => {
  const theme = contractThemes.light;
  it("draws an empty-state extension in the Empty line's scope, sending nothing", () => {
    const quiet: PointExtension = {
      id: "QuietEmpty",
      fills: { component: "collection", point: "empty", events: [] },
      view: ({ title }) => (
        <KitText role="body" part="title">
          {String(title)}
        </KitText>
      ),
    };
    expect(checkContract(quiet)).toEqual([]);
  });
  it("lets a heading extension send only the SectionTitle's own link press", () => {
    const heading: PointExtension = {
      id: "PlainHeading",
      fills: { component: "collection", point: "heading", events: ["link"] },
      view: ({ text, link }) => (
        <KitRow label={String(text)} part="link" goto={(link as { goto?: string } | undefined)?.goto}>
          <KitText role="label" part="text">
            {String(text)}
          </KitText>
        </KitRow>
      ),
    };
    const findings = checkContract(heading).map(({ text }) => text);
    expect(findings.filter((text) => text.includes("undeclared"))).toEqual([]);
    expect(pressable(drawExtension(heading, { text: "Needs water" }, theme))).toEqual([]);
  });
});

describe("the contract refuses an extension that does more than its point allows", () => {
  const fills = { component: "List", point: "row", events: ["press"] };
  it("refuses a row extension that also toggles the row's trail", () => {
    const hostile: PointExtension = {
      id: "TrailRow",
      fills,
      view: ({ item, title, goto }) => (
        <KitRow item={String(item)} goto={goto as string | undefined} label={String(title)}>
          <KitText role="body" part="title">
            {String(title)}
          </KitText>
          <KitTrail kind="toggle" part="trail" />
        </KitRow>
      ),
    };
    expect(checkContract(hostile).map(({ text }) => text)).toContain(
      "sends an undeclared event at home/c1/r1/trail",
    );
  });
  it("refuses a row extension that never offers the row's press", () => {
    const silent: PointExtension = {
      id: "SilentRow",
      fills,
      view: ({ title }) => (
        <KitText role="body" part="title">
          {String(title)}
        </KitText>
      ),
    };
    expect(checkContract(silent).map(({ text }) => text)).toContain(
      "press is not pressable at home/c1/r1/root",
    );
  });
  it("refuses a pager extension that draws nothing pressable", () => {
    const flat: PointExtension = {
      id: "FlatPager",
      fills: { component: "collection", point: "pager", events: ["previous", "next"] },
      view: ({ label }) => (
        <KitText role="label" part="root">
          {String(label)}
        </KitText>
      ),
    };
    expect(checkContract(flat).length).toBeGreaterThan(0);
  });
});
