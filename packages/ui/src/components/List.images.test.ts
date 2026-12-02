import { expect, it, vi } from "vitest";
import { components, imageKinds, type ImageSlot } from "@lmthing/ui/catalog";
import { addressedElements, renderInstance } from "../../test/render";

const { props } = components.List;
const kinds = ["plant", "pet", "product", "dish", "item", "place", "avatar"] as const;
const theme = { preset: "calm", mode: "light", accent: "moss" } as const;
const photo = { kind: "plant", subject: "potted fern" } as const;
const rows = [
  { title: "Fern", photo, goto: "fern" },
  { title: "Basil", photo: "lib:basil" },
  { title: "Uploaded plant", photo: "local:1" },
];

it.each(kinds)("accepts a generated %s row lead without changing defaults", (kind) => {
  const slot = { kind, subject: "example subject" };
  expect(props.parse({ rows: [{ title: "Example", photo: slot }] })).toMatchObject({
    lead: "icon",
    arrange: "rows",
    rows: [{ photo: slot }],
  });
});

it.each([
  ...imageKinds
    .filter((kind) => !kinds.includes(kind as (typeof kinds)[number]))
    .map((kind) => ({
      kind,
      subject: "example subject",
    })),
  { kind: "plant", subject: "" },
  { kind: "plant", subject: "a" },
  { kind: "plant", subject: "a".repeat(81) },
  { kind: "plant", subject: "https://example.org/fern.jpg" },
  { kind: "plant", subject: "Draw a fern." },
  { kind: "plant", subject: "potted fern", color: "green" },
  { kind: "plant" },
])("rejects unsupported or malformed slots: %j", (slot) => {
  expect(props.safeParse({ rows: [{ title: "Example", photo: slot }] }).success).toBe(false);
});

it("keeps the shared subject limits and library/local reference forms", () => {
  for (const subject of ["ab", "a".repeat(80)])
    expect(
      props.parse({ rows: [{ title: "Example", photo: { ...photo, subject } }] }).rows[0]?.photo,
    ).toEqual({
      ...photo,
      subject,
    });
  expect(props.parse({ rows }).rows.map((row) => row.photo)).toEqual(rows.map((row) => row.photo));
});

it.each([
  {},
  { lead: "thumb" },
  { style: "cards" },
  { style: "expand", rows: rows.map((row) => ({ ...row, body: "Care details" })) },
  { arrange: "grid" },
  { style: "shelf" },
  { style: "shelf", aspect: "tall" },
])("uses the existing addressed resolver in %j and preserves reference resolution", (layout) => {
  const resolveImage = vi.fn((_address: string, _slot: ImageSlot) => "/generated-fern.jpg");
  const resolvePhoto = vi.fn((reference: string) => `/photos/${reference.replace(":", "-")}.jpg`);
  const input = { rows, ...layout };
  const html = renderInstance("List", input, "filled", theme, { resolveImage, resolvePhoto });
  expect(resolveImage).toHaveBeenCalledWith("home/c1/r1/icon", photo);
  expect(resolveImage.mock.calls.every(([address]) => address === "home/c1/r1/icon")).toBe(true);
  expect(resolvePhoto).toHaveBeenCalledWith("lib:basil");
  expect(resolvePhoto).toHaveBeenCalledWith("local:1");
  expect(html).toContain('data-kit-photo-layer=""');
  for (const id of ["r1", "r2", "r3"]) expect(addressedElements(html).has(`home/c1/${id}/icon`)).toBe(true);
  resolveImage.mockClear();
  resolvePhoto.mockClear();
  for (const state of ["loading", "empty"] as const)
    renderInstance("List", input, state, theme, { resolveImage, resolvePhoto });
  expect(resolveImage).not.toHaveBeenCalled();
  expect(resolvePhoto).not.toHaveBeenCalled();
});

it("keeps the themed row identity while generation is pending or no resolver is installed", () => {
  const input = { rows: [rows[0]] };
  const missing = renderInstance("List", input, "filled", theme);
  const pending = renderInstance("List", input, "filled", theme, { resolveImage: () => undefined });
  const content = (html: string) => html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "");
  expect(content(pending)).toBe(content(missing));
  expect(addressedElements(pending).get("home/c1/r1/icon")?.attributes).toContain('aria-label="potted fern"');
  expect(addressedElements(pending).get("home/c1/r1/icon")?.attributes).toContain('role="img"');
  expect(pending).not.toContain("<img");
  expect(addressedElements(pending).has("home/c1/r1/icon")).toBe(true);
  expect(addressedElements(pending).get("home/c1/r1/root")?.attributes).toContain('role="link"');
});

it.each(["none", "number"] as const)("does not resolve images hidden by lead %s", (lead) => {
  const resolveImage = vi.fn();
  const html = renderInstance("List", { rows, lead }, "filled", theme, { resolveImage });
  expect(resolveImage).not.toHaveBeenCalled();
  expect(addressedElements(html).has("home/c1/r1/icon")).toBe(false);
});
