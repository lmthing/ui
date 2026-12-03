import { expect, it } from "vitest";
import { components, createRegistry, repairComponent } from "@lmthing/ui/catalog";
import { renderInstance, styleAt } from "./render";

const registry = createRegistry();
const context = { cast: { things: [], items: [] } };
const theme = { preset: "calm", mode: "light", accent: "moss" } as const;

it.each([
  { c: "Field", kind: "number", label: "Maximum number of preorders", value: "25" },
  { c: "Card", title: "Morgan Lee", badge: "Ready for pickup", tone: "good" },
] as const)("preserves the reported $c wording through schema repair and rendering", (input) => {
  const { c, ...props } = input;
  const fixed = repairComponent(input, registry, context).component;
  expect(fixed).toMatchObject(input);
  expect(components[c].props.safeParse(props).success).toBe(true);
  const html = renderInstance(c, props, "filled", theme);
  expect(html).toContain("label" in props ? props.label : props.badge);
});

it("lets long field names wrap without clipping the label", () => {
  const label = "Maximum number of preorders accepted for each pickup slot";
  const html = renderInstance("Field", { label, kind: "number", value: "25" }, "filled", theme);
  expect(styleAt(html, "home/c1/label")).toContain("overflow-wrap:anywhere");
  expect(styleAt(html, "home/c1/label")).not.toContain("text-wrap:balance");
  expect(styleAt(html, "home/c1/label")).not.toContain("text-overflow:ellipsis");
});

it("keeps long cast field names in fallbacks and default form recipes", () => {
  const label = "Maximum number of preorders";
  const cast = { things: [{ type: "slot", fields: [label] }], items: [] };
  expect(components.Field.fallback({ cast })).toMatchObject({ label });
  const form = registry.defaultLines("form", "short", cast);
  expect(form.components.find(({ c }) => c === "Field")).toMatchObject({ label });
});
