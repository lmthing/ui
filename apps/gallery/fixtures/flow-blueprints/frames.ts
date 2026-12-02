import {
  flowSlots,
  flowStates,
  type FlowBlueprint,
  type FlowScreenBlueprint,
  type FlowSlot,
  type FlowState,
  type IconName,
  type ScreenLike,
} from "@lmthing/ui/catalog";

export type PreviewData = Readonly<Record<string, string>>;
export type PreviewFrame = {
  copy?: Partial<FlowScreenBlueprint["copy"]>;
  slots?: Partial<Record<FlowSlot, Record<string, Record<string, unknown>>>>;
  hideActions?: boolean;
  next?: string;
  handoff?: string;
  settled?: boolean;
  caption?: string;
  captions?: Record<string, string>;
};
export type FlowFixture = {
  data: PreviewData;
  examples?: Record<
    string,
    { label: string; step: string; from?: string; data: PreviewData; choices: Alternatives }
  >;
  start?: (option: string) => string;
  steps: (data: PreviewData, option: string, live?: unknown) => Record<string, PreviewFrame>;
  states: (data: PreviewData, option?: string) => Record<FlowState, PreviewFrame>;
  options?: Record<string, string>;
  liveKey?: (id: string) => string;
  resolveLink?: (input: {
    screen: ScreenLike;
    data: PreviewData;
    address: string;
    goto?: string;
    option: string;
    get: (address: string) => unknown;
  }) =>
    | {
        data?: PreviewData;
        inspect?: FlowState;
        copy?: PreviewData;
        clear?: string;
        returnFocus?: string;
        returnTo?: string;
        fieldError?: { address: string; message: string };
      }
    | undefined;
  resolveSend?: (input: {
    screen: ScreenLike;
    data: PreviewData;
    text: string;
    address: string;
    option: string;
    get: (address: string) => unknown;
  }) =>
    | {
        data?: PreviewData;
        goto?: string;
        inspect?: FlowState;
        copy?: PreviewData;
        clear?: string;
        set?: Record<string, unknown>;
        returnFocus?: string;
      }
    | undefined;
};

export const fillCopy = (pattern: string, data: PreviewData) =>
  pattern.replace(/\{([a-z_]+)\}/g, (_, field: string) => {
    if (!Object.hasOwn(data, field)) throw new Error(`Missing sample value: ${field}`);
    return data[field]!;
  });

export const stateKey = (state: FlowState) => `state_${state}` as const;

export function framesFor(blueprint: FlowBlueprint): {
  id: string;
  screen: FlowScreenBlueprint;
  role?: string | undefined;
  state?: FlowState;
}[] {
  return [
    ...Object.entries(blueprint.steps).map(([id, screen]) => ({ id, screen, role: screen.role })),
    ...flowStates.map((state) => ({
      id: stateKey(state),
      screen: blueprint.states[state],
      state,
      role: undefined,
    })),
  ];
}

export type Alternatives = Partial<Record<FlowSlot, number>>;

export function previewSlotProps(
  slot: FlowSlot,
  screen: FlowScreenBlueprint,
  fixture: PreviewFrame,
  data: PreviewData,
  choices: Alternatives,
  back = false,
): Record<string, unknown> | undefined {
  const c = screen.slots[slot]?.[choices[slot] ?? 0]?.component;
  if (!c) return;
  const values = fixture.slots?.[slot]?.[c];
  if (values) return values;
  const copy = { ...screen.copy, ...fixture.copy };
  const caption =
    fixture.captions?.[screen.slots.collection?.[choices.collection ?? 0]?.component ?? ""] ??
    fixture.caption;
  return c === "Header"
    ? {
        title: fillCopy(copy.title, data),
        ...(caption ? { sub: caption } : {}),
        ...(back ? { style: "back" } : {}),
      }
    : c === "Button" && fixture.next && copy.primaryAction
      ? { label: fillCopy(copy.primaryAction, data), goto: fixture.next }
      : c === "Empty" && copy.empty
        ? { title: fillCopy(copy.empty, data) }
        : undefined;
}

export function previewScreen(
  id: string,
  screen: FlowScreenBlueprint,
  fixture: PreviewFrame,
  data: PreviewData,
  choices: Alternatives,
  back: boolean,
): ScreenLike {
  screen = { ...screen, copy: { ...screen.copy, ...fixture.copy } };
  const title = fillCopy(screen.copy.title, data);
  return {
    id,
    title,
    components: flowSlots.flatMap((slot) => {
      const alternative = screen.slots[slot]?.[choices[slot] ?? 0];
      if (!alternative || (slot === "actions" && fixture.hideActions)) return [];
      const { component: c, variants } = alternative;
      const props = previewSlotProps(slot, screen, fixture, data, choices, back);
      if (!props) throw new Error(`Missing sample for ${id}/${slot}/${c}`);
      const copy =
        c === "HandoffReceipt" && screen.copy.waiting ? { summary: fillCopy(screen.copy.waiting, data) } : {};
      return [
        {
          id: slot,
          c,
          ...props,
          ...copy,
          ...Object.fromEntries(Object.entries(variants).map(([axis, values]) => [axis, values[0]])),
        },
      ];
    }),
  };
}

export const facts = (pairs: readonly (readonly [label: string, value: string])[]) => ({
  KeyValue: { pairs: pairs.map(([label, value]) => ({ label, value })) },
});
export const field = (label: string, value: string) => ({ Field: { label, value } });
export const note = (text: string) => ({ Note: { text } });
export const banner = (text: string) => ({ Banner: { text } });
export const actions = (...items: (readonly [label: string, icon: IconName, goto: string])[]) => ({
  Actions: { items: items.map(([label, icon, goto]) => ({ label, icon, goto })) },
});

export function receipt(
  subject: string,
  reference: string,
  fromRole: string,
  toRole: string,
  phase: "waiting" | "received",
  summary?: string,
) {
  return { HandoffReceipt: { subject, reference, fromRole, toRole, phase, ...(summary ? { summary } : {}) } };
}

export const result = (title: string, sub: string, icon: IconName) => ({ Success: { title, sub, icon } });
