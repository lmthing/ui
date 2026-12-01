import { describe, expect, expectTypeOf, it } from "vitest";
import {
  affordancesOf,
  components,
  createRegistry,
  migrateLine,
  readComponent,
  stampItemIds,
  type CastLike,
  type Props,
} from "@lmthing/ui/catalog";
import { createScreenController } from "@lmthing/ui/kit";
import { addressedElements, renderInstance } from "../../test/render";

const { props, meta, examples, fallback, probes } = components.List;

describe("List schema", () => {
  it.each(examples)("accepts a real example", (example) =>
    expect(props.safeParse(example).success).toBe(true),
  );
  it("applies defaults and trims text", () => {
    expect(props.parse({ rows: [{ title: "  Fern  " }] })).toMatchObject({
      overflow: "all",
      lead: "icon",
      rows: [{ title: "Fern", trail: "chevron", tone: "neutral", mark: "none" }],
    });
  });
  it.each([
    {},
    { rows: [] },
    { rows: Array.from({ length: 7 }, () => ({ title: "Fern" })) },
    { rows: [{ title: "" }] },
    { rows: [{ title: " ".repeat(4) }] },
    { rows: [{ title: "a".repeat(29) }] },
    { rows: [{ title: "Fern", meta: "a".repeat(37) }] },
    { rows: [{ title: "Fern", value: "a".repeat(11) }] },
    { rows: [{ title: "Fern", icon: "unknown" }] },
    { rows: [{ title: "Fern", trail: "arrow" }] },
    { rows: [{ title: "Fern", goto: "Bad ID" }] },
    { rows: [{ title: "Fern", goto: "a".repeat(65) }] },
    { rows: [{ title: "Fern", photo: "https://example.org/image.png" }] },
    { rows: [{ title: "Fern", photo: `lib:${"a".repeat(65)}` }] },
    { style: "masonry", rows: [{ title: "Fern" }] },
    { rows: [{ title: "Fern", progress: 0.5 }] },
    { rows: [{ title: "Fern", badge: "a".repeat(41) }] },
    { rows: [{ title: "Fern", fact: "a".repeat(37) }] },
    { color: "red", rows: [{ title: "Fern" }] },
    { rows: [{ title: "Fern", pixels: 4 }] },
    { rows: [{ title: "Fern", root: "fern" }] },
  ])("rejects invalid input", (input) => expect(props.safeParse(input).success).toBe(false));
  it("accepts the exact maximum lengths, count and reference forms", () => {
    const row = {
      title: "a".repeat(28),
      meta: "a".repeat(36),
      value: "a".repeat(10),
      goto: "a".repeat(64),
      photo: "lib:plant",
    };
    expect(props.safeParse({ rows: Array.from({ length: 6 }, () => row) }).success).toBe(true);
    expect(props.safeParse({ rows: [{ title: "Fern", photo: "local:1" }] }).success).toBe(true);
  });
  it("adds validator item ids only to view props", () => {
    type ViewProps = Props<typeof props, typeof meta>;
    expectTypeOf<ViewProps["rows"][number]["id"]>().toEqualTypeOf<string>();
    expectTypeOf<ViewProps["rows"][number]["title"]>().toEqualTypeOf<string>();
    expectTypeOf<ViewProps>().not.toBeAny();
    expectTypeOf<ViewProps>().not.toHaveProperty("color");
    expect(props.safeParse({ rows: [{ title: "Fern", id: "r1" }] }).success).toBe(false);
  });
});

it.each(["rows", "grid"] as const)("keeps record identity, facts and route separate in %s", (arrange) => {
  const rows = [
    {
      title: "Illustrated field guide",
      meta: "Second edition",
      fact: "Upper shelf",
      badge: "Due Friday",
      goto: "guide",
      photo: "lib:guide",
    },
    { title: "Garden history", badge: "In conservation" },
    { title: "Local catalogue", icon: "clock", trail: "chevron" },
  ];
  const input = { rows, arrange };
  const theme = { preset: "calm", mode: "light", accent: "moss" } as const;
  const html = renderInstance("List", input, "filled", theme);
  const elements = addressedElements(html);
  for (const part of ["title", "meta", "fact", "badge", "icon", "trail"])
    expect(elements.has(`home/c1/r1/${part}`)).toBe(true);
  for (const part of ["r2/icon", "r2/badge", "r3/icon"]) expect(elements.has(`home/c1/${part}`)).toBe(true);
  for (const part of ["r2/trail", "r3/trail"]) expect(elements.has(`home/c1/${part}`)).toBe(false);
  expect(html.match(/role="link"/g)).toHaveLength(1);
  expect(elements.get("home/c1/r2/icon")?.attributes).toContain('aria-hidden="true"');
  expect(html).toContain('<span data-kit-photo-initial="GH"></span>');
  expect(readComponent(components.List, input, "c1").join()).toContain('"Second edition" · "Upper shelf"');
  const brief = addressedElements(renderInstance("List", { ...input, detail: "brief" }, "filled", theme));
  expect(brief.has("home/c1/r1/fact")).toBe(false);
  expect(brief.has("home/c1/r1/badge")).toBe(true);
  for (const state of ["loading", "empty"] as const) {
    const transitional = renderInstance("List", input, state, theme);
    expect(addressedElements(transitional).has("home/c1/r1/badge")).toBe(false);
    expect(transitional.includes('role="link"')).toBe(false);
    expect(transitional).toContain(state === "loading" ? 'aria-busy="true"' : "Nothing here yet");
  }
});

it("keeps posters and actions distinct when only one shelf entry has a status", () => {
  const input = examples.find((entry) => entry.rows.some((row) => row.title === "Fern field guide"))!;
  const theme = { preset: "calm", mode: "light", accent: "moss" } as const;
  const html = renderInstance("List", input, "filled", theme);
  const elements = addressedElements(html);
  for (const part of ["r1/icon", "r2/icon", "r1/meta", "r2/badge", "r1/trail"])
    expect(elements.has(`home/c1/${part}`)).toBe(true);
  expect(elements.has("home/c1/r2/trail")).toBe(false);
  expect(html.indexOf("home/c1/r1/trail")).toBeLessThan(html.indexOf("home/c1/r1/meta"));
  const read = readComponent(components.List, input, "c1").join("\n");
  expect(read).toContain("Houseplants · 28 plates");
  expect(read).toContain("On loan");
  expect(read).toContain("[c1/r1 press");
  expect(read).not.toContain("[c1/r2 press");
});

it.each(["rows", "grid"] as const)("draws %s trails only when they have content", (arrange) => {
  const theme = { preset: "calm", mode: "light", accent: "moss" } as const;
  const input = {
    arrange,
    trail: "badge",
    rows: [
      { title: "Morning walk", badge: "Requested", goto: "morning" },
      { title: "Lunch walk", badge: "Requested", trail: "none" },
      { title: "Evening walk", badge: "Confirmed", value: "30 min" },
      { title: "Trail walk", trail: "value" },
      { title: "Park walk", trail: "value", value: "45 min" },
    ],
  };
  const html = renderInstance("List", input, "filled", theme);
  const elements = addressedElements(html);
  for (const id of ["r1", "r2", "r4"]) expect(elements.has(`home/c1/${id}/trail`)).toBe(false);
  for (const id of ["r1", "r2", "r3"]) expect(elements.has(`home/c1/${id}/badge`)).toBe(true);
  for (const id of ["r3", "r5"]) expect(elements.has(`home/c1/${id}/trail`)).toBe(true);
  expect(elements.get("home/c1/r1/root")?.attributes).toContain('role="link"');
  expect(html).toContain("30 min");
  expect(html).toContain("45 min");
});

it("does not reserve skeleton space for a missing badge or value", () => {
  const theme = { preset: "calm", mode: "light", accent: "moss" } as const;
  const rows = [
    { title: "Morning walk", trail: "badge" },
    { title: "Lunch walk", trail: "value" },
    { title: "Evening walk", trail: "badge", value: "30 min" },
  ];
  const loading = (rows: { title: string; trail: string; value?: string }[]) =>
    renderInstance("List", { rows }, "loading", theme).replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "");
  const withoutMissingTrails = rows.map((row) => (row.value ? row : { ...row, trail: "none" }));
  expect(loading(rows)).toBe(loading(withoutMissingTrails));
});

it("uses the same expandable row layout and accessory rules when grid was requested", () => {
  const theme = { preset: "calm", mode: "light", accent: "moss" } as const;
  const rows = [{ title: "Details", body: "Answer", goto: "record", trail: "chevron", badge: "Available" }];
  for (const state of ["filled", "loading"] as const) {
    const render = (arrange: "rows" | "grid") =>
      renderInstance("List", { rows, arrange }, state, theme).replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "");
    const grid = render("grid");
    expect(grid).toBe(render("rows"));
    expect(grid).not.toContain("/r1/trail");
  }
});

it("allows both shelf progress endpoints, and preserves grid link addresses", () => {
  const rows = [
    { title: "Fern", photo: "lib:fern", progress: 0 },
    { title: "Basil", photo: "lib:basil", progress: 1 },
  ];
  expect(props.safeParse({ style: "shelf", aspect: "tall", rows }).success).toBe(true);
  for (const progress of [-0.01, 1.01])
    expect(props.safeParse({ style: "shelf", rows: [{ ...rows[0], progress }, rows[1]] }).success).toBe(
      false,
    );
  const legacy = {
    id: "l1",
    c: "List",
    style: "grid",
    rows: [
      { title: "Fern", goto: "fern", pinned: true },
      { title: "Basil", unread: true },
    ],
  };
  const { c: name, id, ...input } = migrateLine(legacy);
  expect([name, id, props.parse(input).arrange]).toEqual(["List", "l1", "grid"]);
  expect(migrateLine({ ...legacy, arrange: "rows" })).toMatchObject({ arrange: "rows" });
  const grid = props.parse(input);
  expect(affordancesOf(meta, stampItemIds(meta, grid), "l1")).toEqual([
    { address: "l1/r1", part: "root", action: "press", detail: "→fern" },
  ]);
});

// prettier-ignore
it("keeps a flagged row's separate toggle off until the first tap", () => {
  const address = "l1/r1/trail", rows = [{ title: "Park", trail: "toggle", unread: true, pinned: true }];
  const screen = { id: "home", components: [{ id: "l1", c: "List", rows }] };
  const controller = createScreenController({ screen, defs: components });
  try {
    expect(affordancesOf(meta, stampItemIds(meta, props.parse({ rows })), "l1")[0]?.detail).toBe(":off");
    expect(controller.act({ address, action: "toggle" })).toMatchObject({ ok: true });
    expect(controller.store.get(`home/${address}`)).toBe(true);
  } finally {
    controller.dispose();
  }
});

// prettier-ignore
it("keeps the rank address when the shelf shows progress and badges", () => {
  const theme = { preset: "calm", mode: "light", accent: "moss" } as const;
  const rows = [{ title: "Fern", photo: "lib:fern", progress: 1, badge: "Finished" }, { title: "Basil", photo: "lib:basil", progress: 0 }];
  const input = { style: "shelf", lead: "number", rows };
  const parts = addressedElements(renderInstance("List", input, "filled", theme));
  for (const part of ["r1/rank", "r1/badge", "r2/rank"]) expect(parts.has(`home/c1/${part}`)).toBe(true);
  expect(renderInstance("List", input, "loading", theme).match(/aria-busy="true"/g)).toHaveLength(2);
});

describe("List fallback and metadata", () => {
  it.each(["none", "chevron", "check", "toggle", "value", "badge"] as const)(
    "offers only drawn actions for a %s trail, with and without navigation",
    (trail) => {
      for (const goto of [undefined, "fern", "back", "plant_details"]) {
        const input = { rows: [{ title: "Fern", trail, value: "Ready", goto }] };
        const rows = stampItemIds(meta, props.parse(input));
        expect(affordancesOf(meta, rows, "l1")).toEqual([
          ...(goto ? [{ address: "l1/r1", part: "root", action: "press", detail: `→${goto}` }] : []),
          ...(trail === "toggle"
            ? [{ address: "l1/r1/trail", part: "trail", action: "toggle", detail: "" }]
            : []),
        ]);
      }
    },
  );
  it("validates with empty, full, mixed and malformed cast content", () => {
    const casts: CastLike[] = [
      { things: [], items: [] },
      {
        things: [{ type: "plant", fields: ["name", "room"] }],
        items: [{ id: "fern", type: "plant", sample: true, name: "Fern", room: "Bathroom" }],
      },
      {
        things: [],
        items: [
          { id: "dog", type: "dog", sample: true, title: "Clover" },
          { id: "plant", type: "plant", sample: true, name: "Fern" },
        ],
      },
      {
        things: [{ type: "plant", fields: ["name"] }],
        items: Array.from({ length: 8 }, (_, index) => ({
          id: `plant_${index}`,
          type: "plant",
          sample: false,
          name: "x".repeat(80),
          room: "y".repeat(80),
        })),
      },
      { things: [], items: [{ id: "fern", type: "plant", sample: true, name: 4 }] },
    ];
    for (const cast of casts) expect(props.safeParse(fallback({ cast })).success).toBe(true);
    expect(fallback({ cast: casts[1]! }).rows[0]).toEqual({ title: "Fern", meta: "Bathroom" });
    expect(fallback({ cast: casts[2]! }).rows).toHaveLength(1);
    expect(fallback({ cast: casts[3]! }).rows).toHaveLength(3);
    expect(fallback({ cast: casts[0]! }).rows.map((row) => row.title)).toEqual([
      "Item one",
      "Item two",
      "Item three",
    ]);
  });
});

describe("List fallback and metadata", () => {
  it("has a tier, real path and well-formed choose, write and read probes", () => {
    expect(meta.tier).toBe("phone");
    expect(meta.realPath).not.toBe("");
    expect(meta.purpose.split(/\s+/).length).toBeLessThanOrEqual(16);
    expect(meta.pick).toContain("Card");
    expect(probes.filter((probe) => probe.kind === "choose")).toHaveLength(2);
    expect(probes.find((probe) => probe.kind === "choose" && probe.expect === "KeyValue")).toBeDefined();
    expect(probes.find((probe) => probe.kind === "write")).toMatchObject({ expect: "List" });
    expect(probes.find((probe) => probe.kind === "read")).toMatchObject({
      screen: 0,
      expect: { address: "l1/r1/trail", action: "toggle" },
    });
  });
  it("builds a data-only registry with case and separator tolerant ids", () => {
    const registry = createRegistry();
    expect(registry.ids).toContain("List");
    expect(registry.schema("List")).toBe(props);
    expect(registry.resolve("l-i-s-t")).toBe("List");
    expect(registry.resolve("l-i-s-t")).toBe("List");
    expect(registry.resolve("unknown")).toBeUndefined();
  });
});
