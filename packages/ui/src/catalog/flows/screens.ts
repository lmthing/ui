import type { FlowAlternative, FlowBlueprint, FlowScreenBlueprint } from "./blueprint";

const hig = "https://developer.apple.com/design/human-interface-guidelines/feedback";
const material = "https://m3.material.io/components/dialogs/guidelines";

export const flowDesignGuidance = { hig, material } as const;

export function screenParts(ref: string, factsRef = ref) {
  const alt = (
    component: string,
    when: string,
    variants: FlowAlternative["variants"] = {},
    ...refs: string[]
  ): FlowAlternative[] => [{ component, when, variants, refs: refs.length ? refs : [ref] }];
  const screen = (
    kind: FlowScreenBlueprint["kind"],
    title: string,
    otherSlots: Omit<FlowScreenBlueprint["slots"], "header">,
    primaryAction?: string,
    motion?: FlowScreenBlueprint["motion"],
  ): FlowScreenBlueprint => ({
    kind,
    slots: {
      header: alt("Header", "Name the current job or one record; use a plain heading on a task screen."),
      ...otherSlots,
      ...(primaryAction && !otherSlots.actions
        ? {
            actions: alt(
              "Button",
              "Use one verb-led action for the next deliberate step; keep it separate from facts.",
            ),
          }
        : {}),
    },
    copy: { title, ...(primaryAction ? { primaryAction } : {}) },
    ...(motion ? { motion } : {}),
  });
  const step =
    (role: string) =>
    (...args: Parameters<typeof screen>) => ({ role, ...screen(...args) });
  const facts = alt(
    "KeyValue",
    "Use rows for a short set of named facts on one record; keep its reference visible.",
    {
      arrange: ["rows"],
    },
    factsRef,
  );
  const handoff = alt(
    "HandoffReceipt",
    "Use one durable receipt when a record passes between people; name both roles.",
    {
      detail: ["full"],
    },
  );
  const field = alt("Field", "Use a persistent field label for one editable value on a focused task form.");
  const states = (
    subject: string,
    empty: string,
    waitingTitle: string,
    waiting: string,
    error: FlowScreenBlueprint,
    refusal: FlowScreenBlueprint,
    success: FlowScreenBlueprint,
    emptyAction: string,
  ): FlowBlueprint["states"] => {
    const emptyScreen = screen(
      "list",
      subject,
      {
        highlight: alt(
          "Empty",
          "Explain why the current scope has zero matches; offer a useful exit if one exists.",
        ),
      },
      emptyAction,
    );
    const waitingScreen = screen(
      "detail",
      waitingTitle,
      { summary: handoff, facts },
      undefined,
      "record_arrive",
    );
    return {
      empty: { ...emptyScreen, copy: { ...emptyScreen.copy, empty } },
      waiting: { ...waitingScreen, copy: { ...waitingScreen.copy, waiting } },
      error,
      refusal,
      success,
    };
  };
  const error = (title: string, action: string) =>
    screen(
      "detail",
      title,
      {
        facts,
        context: alt(
          "Banner",
          "Show a recoverable failure with the retained record; use one clear next action.",
          {
            tone: ["bad"],
          },
        ),
      },
      action,
    );
  const refusal = (title: string) =>
    screen("detail", title, {
      facts,
      context: alt(
        "Note",
        "Put the visible reason beside the durable negative outcome, without offering a blind retry.",
        {
          tone: ["neutral"],
        },
      ),
    });
  const success = (title: string) =>
    screen(
      "success",
      title,
      {
        highlight: alt("Success", "Use one settled outcome; keep the subject and proof visible.", {
          detail: ["full"],
        }),
        facts: handoff,
      },
      undefined,
      "record_arrive",
    );
  return { alt, screen, step, facts, handoff, field, states, error, refusal, success };
}
