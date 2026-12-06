// The contract tests for one extension point (trial parts T6), run against any extension that fills it.
import type { ReactNode } from "react";
import { pointOf, type ComponentName, type Fills } from "@lmthing/ui/catalog";
import { addressedElements, renderInstance, type Theme } from "../render";

export type PointExtension = {
  id: string;
  fills: Fills;
  view: (props: Record<string, unknown>) => ReactNode;
};
export type ContractFinding = { sample: number; mode: "light" | "dark"; text: string };

export const contractThemes = {
  light: { preset: "calm", mode: "light", accent: "moss" },
  dark: { preset: "calm", mode: "dark", accent: "moss" },
} as const satisfies Record<string, Theme>;

/** The host instance an extension is drawn inside, built so its controller offers what the sample allows. */
export function hostInput(component: string, point: string, sample: Readonly<Record<string, unknown>>) {
  if (component === "collection" && point === "pager") return { label: sample.label, emphasis: "quiet" };
  // The host line's own props are the point's props for the empty state and the heading.
  if (component === "collection") return sample;
  if (component === "List" && point === "row") {
    const index = Number(String(sample.item).slice(1));
    return {
      rows: Array.from({ length: index }, (_, at) =>
        at === index - 1
          ? // A toggle trail too, so a row extension that presses more than its press is caught.
            { title: sample.title, trail: "toggle", ...(sample.goto ? { goto: sample.goto } : {}) }
          : { title: `Row ${at + 1}` },
      ),
    };
  }
  return { rows: [{ title: "Fern" }] };
}

/** Every addressed element a person could press: a button or link role that is not marked disabled. */
export function pressable(html: string): string[] {
  return [...addressedElements(html)]
    .filter(
      ([, { attributes }]) =>
        /\brole="(button|link|switch|checkbox|radio|tab|menuitem)"/.test(attributes) &&
        !/\baria-disabled="true"/.test(attributes),
    )
    .map(([address]) => address);
}

/** Draw one extension with one sample in one mode, inside its point's host scope. */
export function drawExtension(
  extension: PointExtension,
  sample: Readonly<Record<string, unknown>>,
  theme: Theme,
) {
  const { component, point } = extension.fills;
  const found = pointOf(component, point)!;
  const View = extension.view;
  return renderInstance(found.scope as ComponentName, hostInput(component, point, sample), "filled", theme, {
    interactive: true,
    draw: () => <View {...sample} />,
  });
}

/**
 * The point's contract, for one extension: each of the point's samples parses, renders in light and dark, makes
 * pressable exactly the events the extension declares whose condition the sample meets, and nothing else.
 * Returns every finding; an empty list is a pass. The purity check runs beside it on the extension's source.
 */
export function checkContract(extension: PointExtension): ContractFinding[] {
  const { component, point, events } = extension.fills;
  const found = pointOf(component, point);
  if (!found) return [{ sample: -1, mode: "light", text: `${component} has no point ${point}` }];
  const findings: ContractFinding[] = [];
  found.samples.forEach((sample, index) => {
    if (!found.props.safeParse(sample).success)
      findings.push({ sample: index, mode: "light", text: "the point's sample does not parse" });
    const expected = new Map<string, string>();
    for (const name of events) {
      const event = found.events[name]!;
      const value = sample[event.when.prop];
      const met = event.when.equals === undefined ? value !== undefined : value === event.when.equals;
      const at = `home/c1/${event.item ? `${String(sample.item)}/` : ""}${event.part}`;
      if (met) expected.set(at, name);
    }
    for (const mode of ["light", "dark"] as const) {
      let html: string;
      try {
        html = drawExtension(extension, sample, contractThemes[mode]);
      } catch (error) {
        findings.push({ sample: index, mode, text: `throws while drawing: ${String(error)}` });
        continue;
      }
      if (!html.includes('data-testid="home/c1/'))
        findings.push({ sample: index, mode, text: "draws no addressed part" });
      const pressed = pressable(html);
      for (const address of pressed)
        if (!expected.has(address))
          findings.push({ sample: index, mode, text: `sends an undeclared event at ${address}` });
      for (const [address, name] of expected)
        if (!pressed.includes(address))
          findings.push({ sample: index, mode, text: `${name} is not pressable at ${address}` });
    }
  });
  return findings;
}
