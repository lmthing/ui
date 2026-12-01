import { describe, expect, it } from "vitest";
import { components, fieldTimeLine, size, space } from "@lmthing/ui/catalog";
import { elementAt, renderInstance, styleAt } from "../../test/render";

const { examples } = components.Field;
const theme = { preset: "calm", mode: "light", accent: "moss" } as const;
const specialParts = { range: ["lower", "upper"], voice: ["voice"], file: ["attach"] } as const;

describe("Field rendering", () => {
  it.each(examples)("draws unique parts and the actual control value", (example) => {
    const html = renderInstance("Field", example, "filled", theme);
    const controls = specialParts[example.kind as keyof typeof specialParts] ?? ["field"];
    for (const part of ["root", "label", ...controls]) {
      expect(html.match(new RegExp(`data-testid="home/c1/${part}"`, "g"))).toHaveLength(1);
    }
    if (example.kind === "range" || example.kind === "voice" || example.kind === "file") {
      const role = example.kind === "range" ? "slider" : "button";
      for (const part of controls)
        expect(elementAt(html, `home/c1/${part}`).attributes).toContain(`role="${role}"`);
      if (example.kind === "file") expect(html).not.toContain('role="textbox"');
      return;
    }
    const field = html.match(/<[^>]*data-testid="home\/c1\/field"[^>]*>/)?.[0];
    const role =
      { choice: "radiogroup", repeat: "radiogroup", toggle: "switch", slider: "slider", photo: "button" }[
        example.kind as "choice"
      ] ?? "textbox";
    expect(field).toContain(`role="${role}"`);
    const { kind } = example;
    if ((kind === "text" || kind === "number" || kind === "date" || kind === "time") && "value" in example) {
      const value = kind === "number" ? example.value : fieldTimeLine(example.value, kind);
      expect(field).toContain(`value="${value}"`);
    }
  });
  it.each(["-12", "0", "5.5", "25"])("preserves slider value %s instead of clamping it", (value) => {
    const html = renderInstance("Field", { kind: "slider", label: "Level", value }, "filled", theme);
    expect(html).toContain(`aria-valuenow="${value}"`);
  });
  it("keeps controls at the outer gutter without changing other padded cards", () => {
    const html = renderInstance("Field", examples[0], "filled", theme);
    expect(styleAt(html, "home/c1/root")).toContain("padding-left:0px");
    expect(styleAt(html, "home/c1/root")).toContain("padding-right:0px");
    const card = renderInstance("Card", { title: "A title" }, "filled", theme);
    expect(styleAt(card, "home/c1/root")).toContain(`padding-left:${space.md}px`);
  });
  it("shows the date example in the screen language", () => {
    const date = examples.find((example) => example.kind === "date")!;
    expect(date).toHaveProperty("value", "2026-11-19");
    const field = elementAt(
      renderInstance("Field", date, "filled", theme, { lang: "en-US" }),
      "home/c1/field",
    );
    expect(field.attributes).toContain('value="Nov 19, 2026"');
  });
  it("uses visible 44px repeat pills and 8px gaps between rows", () => {
    const html = renderInstance(
      "Field",
      examples.find((example) => example.kind === "repeat"),
      "filled",
      theme,
    );
    expect(styleAt(html, "home/c1/field")).toContain(`row-gap:${space.sm}px`);
    for (const target of elementAt(html, "home/c1/field").children) {
      expect(styleAt(html, target)).toContain(`min-height:${size.control.md}px`);
      expect(styleAt(html, target.children[0]!)).toContain(`min-height:${size.control.md}px`);
    }
  });
});

it("uses the phone keyboard and six empty code cells by default", () => {
  const phone = renderInstance("Field", { kind: "phone", label: "Phone number" }, "filled", theme);
  expect(elementAt(phone, "home/c1/field").attributes).toMatch(/inputmode="tel"/i);
  const code = renderInstance("Field", { kind: "code", label: "Code" }, "filled", theme);
  expect(code.match(/data-kit-code-cell=""/g)).toHaveLength(6);
  expect(elementAt(code, "home/c1/field").attributes).toContain('value=""');
});
