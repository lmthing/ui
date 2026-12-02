import { z } from "zod";
import { archetypes, type ArchetypeName } from "../archetypes";
import { signatures, type SignatureName } from "../signatures";
import { variantAxes } from "../props";
import type { Axis, AxisValue } from "../types";
import type { Definition } from "../probes";

/** Components are grouped by the job they can do in a screen, not by their kit category. */
export const flowSlotFamilies = {
  header: ["Header", "Hero", "SectionTitle"],
  summary: [
    "Note",
    "Banner",
    "HandoffReceipt",
    "Stats",
    "Search",
    "FilterBar",
    "Chips",
    "Segmented",
    "Card",
    "Profile",
    "Review",
    "Steps",
  ],
  highlight: ["Card", "Empty", "Success", "HandoffReceipt", "Scale"],
  collection: [
    "List",
    "Card",
    "Chips",
    "Calendar",
    "Choice",
    "Field",
    "FileList",
    "WorkQueueRow",
    "MapList",
    "ProductGrid",
    "Checklist",
    "Scale",
    "Composer",
    "Review",
  ],
  facts: ["KeyValue", "HandoffReceipt", "Timer"],
  related: ["List", "Timeline", "FileList", "Gallery"],
  actions: ["Button", "Actions"],
  context: ["Note", "Banner", "Search", "Segmented", "Chips", "Timer"],
} as const;

export type FlowSlot = keyof typeof flowSlotFamilies;
export const flowSlots = Object.keys(flowSlotFamilies) as FlowSlot[];
export const flowStates = ["empty", "waiting", "error", "refusal", "success"] as const;
export type FlowState = (typeof flowStates)[number];
type FlowVariants = { [A in Axis]?: AxisValue<A>[] };

const id = z.string().regex(/^[a-z][a-z0-9_]*$/);
const oneLine = z
  .string()
  .trim()
  .min(1)
  .regex(/^[^\r\n]+$/);
const alternative = z.strictObject({
  component: z.string().min(1),
  variants: z.strictObject(
    Object.fromEntries(
      Object.entries(variantAxes).map(([axis, { values }]) => [
        axis,
        z.array(z.enum(values)).min(1).optional(),
      ]),
    ),
  ) as z.ZodType<FlowVariants>,
  when: oneLine,
  refs: z.array(id).min(1),
});
const alternatives = z.array(alternative).min(1).max(4);
const slots = z.strictObject({
  header: alternatives,
  summary: alternatives.optional(),
  highlight: alternatives.optional(),
  collection: alternatives.optional(),
  facts: alternatives.optional(),
  related: alternatives.optional(),
  actions: alternatives.optional(),
  context: alternatives.optional(),
});
const screen = z.strictObject({
  kind: z.enum(Object.keys(archetypes) as ArchetypeName[]),
  slots,
  copy: z.strictObject({
    title: oneLine,
    primaryAction: oneLine.optional(),
    empty: oneLine.optional(),
    waiting: oneLine.optional(),
  }),
  motion: z.enum(Object.keys(signatures) as SignatureName[]).optional(),
});

export const flowBlueprintSchema = z.strictObject({
  id,
  title: oneLine,
  purpose: oneLine,
  pick: oneLine,
  avoid: oneLine,
  writeHints: z.array(oneLine).min(1),
  roles: z.array(id).min(1),
  references: z.record(id, z.strictObject({ app: oneLine, url: z.httpUrl(), observation: oneLine })),
  steps: z.record(id, screen.extend({ role: id })).refine((steps) => Object.keys(steps).length > 0),
  states: z.strictObject({
    empty: screen.extend({ copy: screen.shape.copy.required({ empty: true }) }),
    waiting: screen.extend({ copy: screen.shape.copy.required({ waiting: true }) }),
    error: screen,
    refusal: screen,
    success: screen,
  }),
  options: z.record(id, z.strictObject({ when: oneLine, steps: z.array(id).min(1) })),
});

export type FlowAlternative = z.infer<typeof alternative>;
export type FlowScreenBlueprint = z.infer<typeof screen>;
export type FlowBlueprint<Id extends string = string> = z.infer<typeof flowBlueprintSchema> & { id: Id };

export type FlowBlueprintRegistry<Id extends string = string> = {
  readonly list: readonly FlowBlueprint<Id>[];
  readonly get: (id: string) => FlowBlueprint<Id> | undefined;
};

export function flowBlueprintRegistryOf<const Id extends string = string>(
  sources: readonly FlowBlueprint<Id>[],
  components: Readonly<Record<string, Definition>>,
): FlowBlueprintRegistry<Id> {
  const byId = new Map<string, FlowBlueprint<Id>>();
  for (const source of sources) {
    const blueprint = flowBlueprintSchema.parse(source);
    const fail = (message: string): never => {
      throw new Error(`${blueprint.id}: ${message}`);
    };
    if (byId.has(blueprint.id)) fail("duplicate blueprint");
    if (new Set(blueprint.roles).size !== blueprint.roles.length) fail("duplicate role");
    for (const [step, { role }] of Object.entries(blueprint.steps))
      if (!blueprint.roles.includes(role)) fail(`${step}: unknown role ${role}`);
    for (const [option, { steps }] of Object.entries(blueprint.options))
      for (const step of steps)
        if (!Object.hasOwn(blueprint.steps, step)) fail(`${option}: unknown step ${step}`);
    const screens = [
      ...Object.entries(blueprint.steps).map(([key, value]) => [`steps.${key}`, value] as const),
      ...Object.entries(blueprint.states).map(([key, value]) => [`states.${key}`, value] as const),
    ];
    for (const [key, value] of screens) {
      const members = new Set<string>();
      for (const slot of flowSlots)
        for (const { component, variants, refs } of value.slots[slot] ?? []) {
          const at = `${key}.${slot}.${component}`;
          const def = Object.hasOwn(components, component)
            ? components[component]!
            : fail(`${at}: unknown component`);
          if (!(flowSlotFamilies[slot] as readonly string[]).includes(component))
            fail(`${at}: not in the ${slot} family`);
          for (const [axis, values] of Object.entries(variants)) {
            const allowed: readonly string[] = def.meta.variants?.[axis as Axis] ?? [];
            for (const variant of values ?? [])
              if (!allowed.includes(variant)) fail(`${at}: unsupported ${axis}.${variant}`);
          }
          for (const ref of refs)
            if (!Object.hasOwn(blueprint.references, ref)) fail(`${at}: unknown reference ${ref}`);
          members.add(component);
        }
      if (value.motion && !members.has(signatures[value.motion].component))
        fail(`${key}: motion ${value.motion} has no matching component`);
    }
    byId.set(blueprint.id, source);
  }
  return { list: sources, get: (id: string) => byId.get(id) };
}
