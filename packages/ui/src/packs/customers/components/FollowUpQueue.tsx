import { z } from "zod";
import * as c from "../../../catalog";
import * as kit from "../../../kit";
import { followUpDetails, followUpPriority, followUpToday, orderFollowUps } from "../copy";
import { customersWordsFor } from "../lang";
import { prompt } from "../../../entry/prompt-FollowUpQueue.generated";

// Core first: Checklist/default cannot order client outreach by due date or offer snooze and service reminders.
export const meta = {
  id: "FollowUpQueue",
  status: "ready",
  group: "data",
  purpose: prompt.purpose,
  pick: prompt.pick,
  writeHints: prompt.writeHints,
  region: "body",
  weight: 2,
  tier: "phone",
  realPath: "Follow-ups are stored on the business phone; sending a nudge uses SMS or email.",
  variants: {
    group: ["sections", "none"],
  },
  variantParts: { "group.none": { hides: ["overdue", "today", "upcoming", "completed"] } },
  parts: ["root", "overdue", "today", "upcoming", "completed", "status"],
  items: {
    key: "items",
    parts: [
      "root",
      "client_name",
      "reason",
      "due",
      "amount",
      "done",
      "snooze",
      "remind",
      "snooze_icon",
      "remind_icon",
    ],
  },
  states: ["filled", "empty", "loading", "success", "error"],
  partTiers: { remind: "service" },
  actions: {
    items: { root: ["press"], done: ["check"], snooze: ["press"], remind: ["press"] },
    noGoto: { items: ["snooze", "remind"] },
    when: { root: { linked: true }, done: { done: false }, snooze: { done: false }, remind: { done: false } },
  },
  live: {
    checks: { done: "done" },
    derive: (input): c.Values => ({ items: orderFollowUps((input as QueueItems).items) }),
  },
  read: (input, _state, lang, _data, currency): string[] => {
    const today = followUpToday();
    return (input as QueueItems).items.map((row) => {
      const { reason, due, amount } = followUpDetails(row, today, lang, currency);
      return `${row.id} ${[reason, due, amount].filter(Boolean).join(" · ")}`;
    });
  },
} as const satisfies c.Meta;

const itemProps = z
  .strictObject({
    id: c.text(24).meta({ kind: "record_id", max: 24 }),
    client_name: c.text(24),
    kind: z.enum(["quote", "invoice", "checkin", "renewal"]),
    due: c.isoDate,
    note: c.text(48).optional(),
    amount: z.number().optional(),
    done: z.boolean(),
    goto: c.screenId.optional(),
  })
  .overwrite((row) => ({ ...row, linked: Boolean(row.goto) }));
type QueueItems = { items: z.output<typeof itemProps>[] };
export const props = z
  .strictObject({
    ...c.variantProps(meta.variants),
    items: z.array(itemProps).min(1).max(6),
  })
  .refine(({ items }) => new Set(items.map((row) => row.id)).size === items.length, {
    path: ["items"],
    message: "Follow-up ids must be unique",
  });
export function fallback({ cast, lang }: c.FallbackInput): z.input<typeof props> {
  const items = c.itemsOf(cast, 3);
  const thing = c.thingOf(cast);
  const due = followUpToday();
  return {
    items: (items.length ? items : [undefined]).map((item, index) => ({
      id: `followup_${index + 1}`,
      client_name: (item && c.titleOf(item, 24, thing)) || c.placeholderTitle(index, lang),
      note: (item && c.detailOf(item, 48, thing)) || undefined,
      kind: "checkin",
      due,
      done: false,
    })),
  };
}

const ledge = {
  items: [
    {
      id: "lighting",
      client_name: "Anna Patel",
      kind: "quote",
      due: "2025-11-18",
      note: "Grow light installation",
      amount: 85,
      done: false,
      goto: "client",
    },
    {
      id: "winter_visit",
      client_name: "Leah Kim",
      kind: "checkin",
      due: "2026-11-21",
      note: "Greenhouse visit",
      done: false,
    },
    {
      id: "winter",
      client_name: "Luis Reyes",
      kind: "checkin",
      due: "2027-12-02",
      note: "Winter watering plan",
      done: false,
    },
  ],
} satisfies z.input<typeof props>;
export const examples = [
  ledge,
  {
    items: [
      {
        id: "october",
        client_name: "Ben Carter",
        kind: "invoice",
        due: "2025-11-18",
        amount: 120,
        done: false,
      },
      { id: "walks", client_name: "Mia Jones", kind: "renewal", due: "2027-12-03", done: true },
    ],
  },
  { ...ledge, group: "none" },
  { ...ledge },
  { ...ledge },
] satisfies z.input<typeof props>[];

const { choose, write, read } = c.probesFor("FollowUpQueue");
export const probes = [
  choose(
    "Prioritize who I should contact about unpaid invoices, outstanding quotes and upcoming client check-ins; let me snooze or send a nudge for each",
  ),
  choose("Tick off my three chores before leaving home", "Checklist"),
  write("I need to follow up with Anna Patel on a quote for 85 due 2025-11-18. It isn't done."),
  {
    ...write(
      "Follow up on Anna Patel's open quote due 2025-11-18 and Luis Reyes's open check-in due 2027-12-02. Show them in one list without section headings.",
    ),
    variant: { axis: "group", value: "none" },
  },
  read("Send Anna Patel a reminder about the grow light quote", { address: "f1/r1/remind", action: "press" }),
] satisfies c.Probe[];

type QueueProps = c.Props<typeof props, typeof meta>;

type QueueRow = QueueProps["items"][number];
type FollowUpWords = ReturnType<typeof customersWordsFor>["followUpLabels"];

function FollowUpActions(row: QueueRow, loading: boolean, copy: FollowUpWords) {
  return loading ? (
    <>
      {!row.done && (
        <>
          <kit.KitSkeleton shape="control" kind="quiet" />
          <kit.KitSkeleton shape="control" kind="quiet" />
        </>
      )}
      <kit.KitSkeleton shape="control" kind="quiet" />
    </>
  ) : (
    <>
      {!row.done && (
        <>
          <kit.KitAction kind="quiet" icon="clock" part="snooze" a11y={copy.snooze(row.client_name)} />
          <kit.KitAction kind="quiet" icon="bell" part="remind" a11y={copy.remind(row.client_name)} />
        </>
      )}
      <kit.KitCheck
        part="done"
        done={row.done}
        readonly={row.done}
        label={row.done ? copy.marked(row.client_name) : copy.mark(row.client_name)}
      />
    </>
  );
}

function FollowUpClient(
  row: QueueRow,
  { reason, amount }: Pick<ReturnType<typeof followUpDetails>, "reason" | "amount">,
  loading: boolean,
  density: c.ThemeDensity,
) {
  return loading ? (
    <kit.KitSkeleton
      shape="figure"
      inset="none"
      density={density}
      content={[
        ["body", row.client_name],
        ["caption", reason],
        ["number", amount, "start", "compact"],
      ]}
    />
  ) : (
    <>
      <kit.KitText part="client_name" lines={1} emphasis="strong" tone={row.goto ? "accent" : "text"}>
        {row.client_name}
      </kit.KitText>
      <kit.KitText part="reason" role="caption" tone="muted">
        {reason}
      </kit.KitText>
      {amount && (
        <kit.KitText part="amount" role="number" numberScale="compact" lines={1} tabular>
          {amount}
        </kit.KitText>
      )}
    </>
  );
}

function FollowUpStatus(state: "success" | "error", title: string) {
  return (
    <kit.KitEmpty
      part="status"
      icon={state === "success" ? "check" : "bell_off"}
      decorativeIcon
      title={title}
      tone={state === "success" ? "good" : "neutral"}
    />
  );
}

function FollowUpRow({
  row,
  density,
  today,
  grouped,
}: {
  row: QueueProps["items"][number];
  density: c.ThemeDensity;
  today: string;
  grouped: boolean;
}) {
  const loading = kit.useComponentState() === "loading";
  const {
    lang,
    words: { followUpLabels: copy },
  } = kit.useWords(customersWordsFor);
  const { reason, date, priority, due, amount } = followUpDetails(row, today, lang, kit.useAppCurrency());
  const tone =
    priority === "overdue" ? "bad" : priority === "today" ? "warn" : priority === "done" ? "good" : "muted";
  return (
    <kit.KitRow
      item={row.id}
      part={null}
      label={row.client_name}
      density={density}
      inset="none"
      trailing={FollowUpActions(row, loading, copy)}
    >
      <kit.KitRow
        part={loading ? null : "root"}
        label={row.client_name}
        goto={loading ? undefined : row.goto}
        density={density}
        inline
      >
        {FollowUpClient(row, { reason, amount }, loading, density)}
      </kit.KitRow>
      <kit.KitContent
        leadingAlign="row"
        lead={<kit.KitTrail kind="badge" part="due" value={grouped ? date : due} tone={tone} />}
      >
        {null}
      </kit.KitContent>
    </kit.KitRow>
  );
}

export function FollowUpQueue(input: QueueProps) {
  const { items, group } = kit.useLiveControls(meta, input) as QueueProps;
  const surface = "card";
  const density = kit.useKit().density;
  const state = kit.useComponentState();
  const loading = state === "loading";
  const {
    words: { followUpLabels: copy },
  } = kit.useWords(customersWordsFor);
  const today = followUpToday();
  const grouped = group === "sections";
  const render = (row: QueueProps["items"][number]) => (
    <FollowUpRow key={row.id} {...{ row, density, today, grouped }} />
  );
  return (
    <kit.KitCard part="root" padded {...{ density, surface }}>
      {state === "empty" ? (
        <kit.KitEmpty part="status" icon="clock" decorativeIcon />
      ) : state === "success" || state === "error" ? (
        FollowUpStatus(state, copy[state])
      ) : !grouped ? (
        <kit.KitGrid list arrange="rows" density={density}>
          {items.map(render)}
        </kit.KitGrid>
      ) : (
        <kit.KitGrid list arrange="rows" listRowGap="cards" density={density}>
          {(["overdue", "today", "upcoming", "done"] as const).map((priority) => {
            const section = items.filter((row) => followUpPriority(row, today) === priority);
            return (
              section.length > 0 && (
                <kit.KitGrid key={priority} list arrange="rows" density={density}>
                  <kit.KitContent density={density}>
                    {loading ? (
                      <kit.KitSkeleton
                        shape="figure"
                        inset="none"
                        density={density}
                        content={[["label", copy[priority]]]}
                      />
                    ) : (
                      <kit.KitText
                        role="label"
                        tone="muted"
                        part={priority === "done" ? "completed" : priority}
                      >
                        {copy[priority]}
                      </kit.KitText>
                    )}
                  </kit.KitContent>
                  {section.map(render)}
                </kit.KitGrid>
              )
            );
          })}
        </kit.KitGrid>
      )}
    </kit.KitCard>
  );
}
