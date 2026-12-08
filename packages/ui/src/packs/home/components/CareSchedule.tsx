import { z } from "zod";
import {
  icon,
  isoDate,
  itemsOf,
  placeholderTitle,
  probesFor,
  repeatOptions,
  screenId,
  text,
  thingOf,
  titleOf,
  detailOf,
  type FallbackInput,
  type Meta,
  type Probe,
  type Props,
  type SurfaceFinish,
  variantProps,
} from "../../../catalog";
import {
  KitAction,
  KitCard,
  KitContent,
  KitEmpty,
  KitGrid,
  KitIcon,
  KitRow,
  KitText,
  KitTrack,
  PartContext,
  useComponentState,
  usePartContext,
  useWords,
} from "../../../kit";
import { careCategories, careCategory, careLines, careReading, careSubject, careTaskLabel, careToday } from "../copy";
import { homeWordsFor } from "../lang";
import { prompt } from "../../../entry/prompt-CareSchedule.generated";
// Core first: Checklist/default cannot advance recurring care from the last completion date.
export const meta = {
  id: "CareSchedule",
  status: "ready",
  group: "input",
  purpose: prompt.purpose,
  pick: prompt.pick,
  writeHints: prompt.writeHints,
  region: "body",
  weight: 3,
  dense: true,
  tier: "phone",
  signature: "check_burst",
  realPath: "Care tasks and completion logs stay on the device; notification reminders need permission.",
  variants: { arrange: ["grid", "rows"] },
  items: {
    key: "tasks",
    parts: ["root", "tile", "title", "for", "icon", "category", "repeat", "last", "next", "done"],
  },
  parts: ["root", "message"],
  states: ["filled", "empty", "success"],
  // A screen whose rows open the task, not log it, leaves Done off (lmthing decision 39).
  actions: { items: { done: ["press"], root: ["press"] }, when: { done: { logs: true } } },
  read: (input, state, lang): string[] => {
    const { tasks, explicitDate } = input as { tasks: Parameters<typeof careReading>[0]; explicitDate?: boolean };
    return state === "filled" ? careReading(tasks, lang, explicitDate) : [];
  },
} as const satisfies Meta;
export const props = z
  .strictObject({
    ...variantProps(meta.variants),
    tasks: z
      .array(
        z.strictObject({
          title: text(24),
          for: text(16).optional(),
          category: z.enum(careCategories).optional(),
          icon,
          repeat: z.enum(repeatOptions),
          every: z.int().min(1).max(12),
          last: isoDate.optional(),
          next: isoDate.optional(),
          // Without a press target the row only shows the task (a screen whose rows log care, decision 39).
          goto: screenId.optional(),
        }),
      )
      .min(1)
      .max(12),
    logs: z.boolean().default(true),
    explicitDate: z.boolean().optional(),
  })
  // Give the completion press its own target so it does not inherit the row's navigation.
  .overwrite((value) => ({ ...value, tasks: value.tasks.map((task) => ({ ...task, done: {} })) }));
export function fallback({ cast, lang }: FallbackInput): z.input<typeof props> {
  const thing = thingOf(cast);
  const items = itemsOf(cast, 12);
  return {
    tasks: (items.length ? items : [undefined]).map((item, index) => ({
      title: item
        ? (titleOf(item, 24, thing) ?? placeholderTitle(index, lang))
        : placeholderTitle(index, lang),
      ...(item && detailOf(item, 16, thing) ? { for: detailOf(item, 16, thing) } : {}),
      icon: "check",
      repeat: "weekly",
      every: 1,
      last: "1970-01-01",
      goto: item && screenId.safeParse(item.id).success ? item.id : "detail",
    })),
  };
}
const plantCare = {
  tasks: [
    {
      title: "Water",
      for: "Fern",
      icon: "leaf",
      repeat: "weekly",
      every: 1,
      last: "2026-11-11",
      goto: "fern",
    },
    {
      title: "Feed",
      for: "Monstera",
      icon: "leaf",
      repeat: "weekly",
      every: 2,
      last: "2026-11-04",
      goto: "monstera",
    },
  ],
} satisfies z.input<typeof props>;
export const examples = [
  plantCare,
  {
    tasks: [
      {
        title: "Flea treatment",
        for: "Clover",
        icon: "heart",
        repeat: "monthly",
        every: 1,
        last: "2026-10-19",
        goto: "clover",
      },
    ],
  },
  { ...plantCare, arrange: "rows" },
  { tasks: plantCare.tasks.map((task) => ({ ...task, category: "plant" })) },
] satisfies z.input<typeof props>[];
const { choose, write, read } = probesFor("CareSchedule");
export const probes = [
  choose("Water and feed plants on repeats, show last done and next due, and log completion"),
  choose("Tick today's three one-off jobs, no repeats or care history", "Checklist"),
  write(
    "Water the fern weekly, last done 12 November 2026, and feed Monstera every two weeks, last done 5 November 2026, each opens its own details",
  ),
  {
    ...write(
      "Water the fern weekly, last done November 12, and feed Monstera weekly, last done November 14, 2026. Put each care task on a separate full-width row, one below the other.",
    ),
    variant: { axis: "arrange", value: "rows" },
  },
  {
    ...write(
      "One plant-care task: water the fern every week, last done 12 November 2026. Label that task as plant care and link it to fern.",
    ),
    expectProps: { tasks: [{ category: "plant" }] },
  },
  read("Log that I watered the fern", { address: "c1/r1/done", action: "press" }),
] satisfies Probe[];
type CareProps = Props<typeof props, typeof meta>;
type CareTask = CareProps["tasks"][number];
function CareTile({
  task,
  today,
  wide,
  surface,
  logs,
  explicitDate,
}: {
  task: CareTask;
  today: string;
  wide: boolean;
  surface: SurfaceFinish;
  logs: boolean;
  explicitDate: boolean;
}) {
  const context = usePartContext();
  const {
    lang,
    words: { careLabels },
  } = useWords(homeWordsFor);
  const copy = careLines(task, today, lang, explicitDate);
  const category = careCategory(task.category, lang);
  const dates = (
    <KitContent key="dates">
      {(["repeat", "last", "next"] as const).filter((part) => copy[part]).map((part) => (
        <KitText key={part} role="caption" tone={part === "next" ? copy.tone : "muted"} part={part}>
          {copy[part]}
        </KitText>
      ))}
    </KitContent>
  );
  const done = <KitAction key="done" label={careLabels.done} kind="secondary" part="done" action="press" />;
  const summary = logs ? [dates, done] : [dates];
  return (
    <PartContext.Provider value={{ ...context, item: task.id }}>
      <KitCard part="tile" padded {...{ surface }}>
        <KitRow
          goto={task.goto}
          part="root"
          label={careTaskLabel(task, lang)}
          inline
          lineRole="heading"
          leading={<KitIcon name={task.icon} scale="sm" tone="muted" part="icon" />}
          {...(task.goto && { trailing: <KitIcon name="chevron_right" scale="sm" decorative /> })}
        >
          <KitText role="heading" part="title">
            {task.title}
          </KitText>
          {careSubject(task) && (
            <KitText role="caption" tone="muted" part="for">
              {task.for}
            </KitText>
          )}
          {category && (
            <KitText role="caption" tone="muted" part="category">
              {category}
            </KitText>
          )}
        </KitRow>
        {wide ? <KitGrid fitLast>{summary}</KitGrid> : summary}
      </KitCard>
    </PartContext.Provider>
  );
}
export function CareSchedule({ tasks, arrange, logs, explicitDate }: CareProps) {
  const surface = "card";
  const state = useComponentState();
  const {
    words: { careLabels },
  } = useWords(homeWordsFor);
  if (state === "empty" || state === "success")
    return (
      <KitCard part="root" {...{ surface }}>
        <KitEmpty
          part="message"
          decorativeIcon
          {...(state === "success" ? { icon: "check", title: careLabels.success, tone: "good" } : {})}
        />
      </KitCard>
    );
  const today = careToday();
  const pairs = arrange === "rows" ? 0 : tasks.length - (tasks.length % 2);
  const tiles = tasks.map((task, index) => (
    <CareTile key={task.id} {...{ task, today, surface }} wide={index >= pairs} logs={logs !== false} explicitDate={explicitDate === true} />
  ));
  if (arrange === "rows")
    return (
      <KitCard style="cards" part="root">
        <KitGrid arrange={arrange} list listRowGap="cards">
          {tiles}
        </KitGrid>
      </KitCard>
    );
  return (
    <KitTrack>
      {pairs > 0 && <KitGrid columns={2}>{tiles.slice(0, pairs)}</KitGrid>}
      {tiles.slice(pairs)}
    </KitTrack>
  );
}
