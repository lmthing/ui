import { z } from "zod";
import * as c from "../../../catalog";
import * as kit from "../../../kit";
import { seedTitles } from "..";
import { planCount, planDay, planOrder, planReading, planView } from "../copy";
import { healthWordsFor } from "../lang";
import { prompt } from "../../../entry/prompt-TrainingPlan.generated";

// Core first: Checklist/default ticks tasks but cannot switch workout weeks, show rest days or launch linked sessions.
// prettier-ignore
export const meta = {
  id: "TrainingPlan", status: "ready", group: "input",
  purpose: prompt.purpose,
  pick: prompt.pick,
  region: "body", weight: 3, dense: true, tier: "phone",
  realPath: "The program and workout completion marks are stored on the device.",
  writeHints: prompt.writeHints,
  variants: { detail: ["full", "brief"] },
  variantParts: { "detail.brief": { hides: ["minutes"] } },
  parts: ["root", "title", "week", "browse_week", "progress", "progress_bar", "week_progress", "notice", "empty_week"],
  items: { key: "days", parts: ["root", "label", "day", "minutes", "rest", "done", "trail"],
    addressedWhen: { hasVisibleDays: true }, visibleWhen: { visible: true } },
  states: ["filled", "empty", "loading", "success", "error"],
  selections: {
    week: { prop: "currentWeek", choices: { prop: "weekChoices" } },
    browse_week: { prop: "currentWeek", choices: { prop: "weekChoices" } },
  },
  localState: c.defineLocalState({
    schema: z.strictObject({ currentWeek: z.int().min(1).max(12), weeks: z.int().min(1).max(12), fromRecords: z.boolean() }),
    initial: (input) => ({ currentWeek: Number(input.currentWeek), weeks: Number(input.weeks), fromRecords: input.fromRecords === true }),
    events: ["browse_week.select"],
    reduce: (state, { value }) => {
      const currentWeek = Number(value);
      return { state: Number.isInteger(currentWeek) && currentWeek >= 1 && currentWeek <= state.weeks
        ? { ...state, currentWeek } : state };
    },
    project: ({ currentWeek, fromRecords }) => fromRecords ? { currentWeek } : {},
  }),
  live: { checks: { done: "done" }, derive: (p) => planView(p as Parameters<typeof planView>[0]) },
  readSuccess: true,
  successActions: ["week.select", "browse_week.select", "done.check", "root.press"],
  read: (input, state, lang) => planReading(input as Parameters<typeof planReading>[0], state, lang),
  actions: { parts: { week: ["select"], browse_week: ["select"] }, items: { done: ["check"], root: ["press"] },
    when: { week: { canSelectWeek: true, fromRecords: false }, browse_week: { canSelectWeek: true, fromRecords: true },
      done: { rest: false }, root: { opens: true } } },
} as const satisfies c.Meta;

const week = z.int().min(1).max(12);
// prettier-ignore
const day = z.strictObject({
  week, day: z.int().min(1).max(7), label: c.text(24), minutes: z.int().min(0).max(240),
  rest: z.boolean(), done: z.boolean(), goto: c.screenId.optional(),
}).overwrite((d) => ({ ...d, opens: !d.rest && Boolean(d.goto) }));

// prettier-ignore
export const props = z.strictObject({
  ...c.variantProps(meta.variants), title: c.text(32), weeks: week, currentWeek: week, days: z.array(day).min(1).max(28),
  fromRecords: z.boolean().default(false),
  style: z.enum(["week", "list"]).default("week"),
}).refine(({ currentWeek, weeks }) => currentWeek <= weeks, { path: ["currentWeek"], message: "Select a week in the plan" })
  .refine(({ days, weeks }) => days.every((item) => item.week <= weeks) &&
    new Set(days.map((item) => item.week * 7 + item.day)).size === days.length,
    { path: ["days"], message: "Each week and day pair must be unique and inside the plan" })
  .overwrite((p) => ({ ...p, ...planView(p) }));

export function fallback({ cast, lang }: c.FallbackInput): z.input<typeof props> {
  const labels = seedTitles(cast, 3, 24, lang);
  return {
    title: seedTitles(cast, 1, 32, lang)[0]!,
    weeks: 1,
    currentWeek: 1,
    days: labels.map((label, index) => ({
      week: 1,
      day: index + 1,
      label,
      minutes: 0,
      rest: false,
      done: false,
    })),
  };
}

export const examples = [
  {
    title: "Garden trail stamina",
    weeks: 3,
    currentWeek: 1,
    days: [
      { week: 1, day: 1, label: "Easy trail walk", minutes: 25, rest: false, done: true, goto: "trail_walk" },
      { week: 1, day: 2, label: "Recovery", minutes: 0, rest: true, done: false },
      {
        week: 1,
        day: 3,
        label: "Hill intervals",
        minutes: 30,
        rest: false,
        done: false,
        goto: "hill_intervals",
      },
      {
        week: 1,
        day: 5,
        label: "Lower-body strength",
        minutes: 35,
        rest: false,
        done: false,
        goto: "strength",
      },
      { week: 1, day: 7, label: "Steady trail walk", minutes: 40, rest: false, done: false },
      { week: 2, day: 1, label: "Easy trail walk", minutes: 30, rest: false, done: false },
      {
        week: 2,
        day: 4,
        label: "Hill intervals",
        minutes: 35,
        rest: false,
        done: false,
        goto: "hill_intervals",
      },
      { week: 3, day: 1, label: "Long trail walk", minutes: 50, rest: false, done: false },
    ],
  },
  {
    title: "Build up with Clover",
    weeks: 2,
    currentWeek: 2,
    style: "list",
    days: [
      { week: 1, day: 1, label: "Park loop", minutes: 20, rest: false, done: true },
      { week: 1, day: 4, label: "River walk", minutes: 25, rest: false, done: true },
      { week: 2, day: 1, label: "River walk", minutes: 30, rest: false, done: false, goto: "river_walk" },
      { week: 2, day: 2, label: "Recovery", minutes: 0, rest: true, done: false },
      { week: 2, day: 5, label: "Long park loop", minutes: 35, rest: false, done: false },
    ],
  },
] satisfies z.input<typeof props>[];

const { choose, write, read } = c.probesFor("TrainingPlan");
export const probes = [
  choose(
    "Organize my 6-week workout program by training week and weekday, with session durations, rest days and a tick when each workout is finished",
  ),
  choose(
    "Give me checkboxes for three errands I need to finish today, with no schedule or links",
    "Checklist",
  ),
  {
    ...write(
      "Title: Trail build-up. Show weeks one and two of the workout program, starting on week one. Monday of week one is an easy walk for 25 minutes, already done. Tuesday of week one is a rest day. Monday of week two is an easy walk for 30 minutes, not done.",
    ),
    expectProps: {
      title: "Trail build-up",
      weeks: 2,
      currentWeek: 1,
      days: [
        { week: 1, day: 1, minutes: 25, rest: false, done: true },
        { week: 1, day: 2, rest: true },
        { week: 2, day: 1, minutes: 30, rest: false, done: false },
      ],
    },
  },
  {
    ...write(
      "Create a two-week Trail build-up program on week one with exactly two schedule entries. Schedule Easy walk, 25 minutes, not done, for the first Monday and Long walk, 40 minutes, not done, for the second Monday. Leave all other days unlisted. Keep both durations in the plan but don't display them. Leave row spacing and card borders unchanged.",
    ),
    variant: { axis: "detail", value: "brief" },
    expectProps: {
      days: [
        { week: 1, minutes: 25 },
        { week: 2, minutes: 40 },
      ],
    },
  },
  read("Mark Hill intervals on Wednesday complete, without opening its workout", {
    address: "p1/r3/done",
    action: "check",
  }),
] satisfies c.Probe[];

type Seed = c.Props<typeof props, typeof meta>;
type Day = Seed["days"][number] & { visible: boolean; opens: boolean };
type Plan = Omit<Seed, "days"> & ReturnType<typeof planView<Day>>;
type View = Plan & { density: c.ThemeDensity };
type Words = ReturnType<typeof healthWordsFor>["training"];

function Program({ p, w, lang, loading }: { p: View; w: Words; lang: string; loading: boolean }) {
  const { count, done } = p.programProgress;
  const progress = planCount(p.programProgress, lang);
  return (
    <kit.KitContent density={p.density}>
      <kit.KitHeader density={p.density} title={{ text: p.title, part: "title" }} />
      <kit.KitGrid fitLast>
        <kit.KitLayoutText line={{ text: w.program, role: "meta", tone: "muted" }} density={p.density} />
        <kit.KitLayoutText
          line={{ text: progress, part: "progress", role: "meta", strong: true, tabular: true }}
          density={p.density}
          align="end"
        />
      </kit.KitGrid>
      {count > 0 && (
        <kit.KitStepsTrack part="progress_bar" style="bar" count={count} at={loading ? 0 : done} />
      )}
    </kit.KitContent>
  );
}

function Schedule({ p, w, lang, loading }: { p: View; w: Words; lang: string; loading: boolean }) {
  const rows = planOrder(p.days.filter((day) => day.visible));
  const weeks = p.style === "week" ? [p.currentWeek] : [...new Set(rows.map(({ week }) => week))];
  return weeks.map((week) => {
    const days = rows.filter((day) => day.week === week);
    const heading = w.line([w.week(c.numberLine(week, lang)), planCount(p.weeklyProgress[week - 1]!, lang)]);
    return (
      <kit.KitContent key={week} group="response" density={p.density}>
        <kit.KitLayoutText
          line={{
            text: heading,
            part: p.style === "week" ? "week_progress" : null,
            role: "meta",
            strong: true,
          }}
          density={p.density}
        />
        <kit.KitRowGroup leadingWidth="avatar" spacing="groups" separators={false} density={p.density}>
          {days.map((d) => (
            <ScheduleDay key={d.id} {...{ d, w, lang, loading }} p={p} />
          ))}
        </kit.KitRowGroup>
        {!days.length && (
          <kit.KitLayoutText
            line={{ text: w.emptyWeek, part: "empty_week", tone: "muted" }}
            density={p.density}
          />
        )}
      </kit.KitContent>
    );
  });
}

function ScheduleTrail(goto: Day["goto"], loading: boolean) {
  return (
    goto &&
    (loading ? (
      <kit.KitSkeleton shape="control" kind="quiet" />
    ) : (
      <kit.KitTrail part="trail" kind="chevron" />
    ))
  );
}

function ScheduleDay({
  d,
  p,
  w,
  lang,
  loading,
}: {
  d: Day;
  p: View;
  w: Words;
  lang: string;
  loading: boolean;
}) {
  const { weekday, minutes } = planDay(d, p.detail, lang);
  const goto = d.opens ? d.goto : undefined;
  const secondary = d.rest ? w.rest : minutes;
  return (
    <kit.KitRow
      item={d.id}
      part={loading ? null : "root"}
      label={d.label}
      inset="none"
      inline
      goto={loading ? undefined : goto}
      density={p.density}
      leading={
        d.rest ? (
          <kit.KitIcon name="moon" tone="muted" decorative loading={loading} />
        ) : loading ? (
          <kit.KitSkeleton shape="control" kind="quiet" />
        ) : (
          <kit.KitCheck part="done" done={d.done} label={w.check(d.label, d.done)} />
        )
      }
      trailing={ScheduleTrail(goto, loading)}
    >
      <kit.KitMetaLine density={p.density} title={{ text: d.label, part: "label" }} />
      {loading ? (
        <kit.KitLayoutText
          density={p.density}
          line={{ text: w.line(secondary ? [weekday, secondary] : [weekday]), role: "meta" }}
        />
      ) : (
        <kit.KitText
          part={d.rest ? "rest" : minutes ? "minutes" : null}
          role="label"
          tone="muted"
          density={p.density}
        >
          <kit.KitText part="day" role="label" tone="muted" density={p.density}>
            {weekday}
          </kit.KitText>
          {secondary && w.line(["", secondary])}
        </kit.KitText>
      )}
    </kit.KitRow>
  );
}

export function TrainingPlan(input: Seed) {
  const live = kit.useLiveControls(meta, input) as Plan;
  const p = { ...live, ...planView(live) };
  const state = kit.useComponentState();
  const {
    lang,
    words: { training: w },
  } = kit.useWords(healthWordsFor);
  const { density } = kit.useKit();
  const surface = "card";
  const detail = kit.useVariant("detail", meta.variants.detail, p.detail);
  const loading = state === "loading",
    view = { ...p, density, detail };
  const schedule = (
    <>
      <Program p={view} {...{ w, lang, loading }} />
      {p.canSelectWeek && (
        <kit.KitTrack part={input.fromRecords ? "browse_week" : "week"} role="radiogroup" label={w.weeks}>
          {p.weekChoices.map(({ value, label }) => (
            <kit.KitChip
              key={value}
              item={null}
              look="box"
              role="radio"
              disabled={false}
              value={label}
              label={w.week(c.numberLine(value, lang))}
              on={value === p.currentWeek}
            />
          ))}
        </kit.KitTrack>
      )}
      <Schedule p={view} {...{ w, lang, loading }} />
    </>
  );
  const message = state === "success" ? w.success : state === "error" ? w.error : undefined;
  return (
    <kit.KitCard padded part="root" {...{ density, surface }}>
      <kit.KitState
        part={message ? "notice" : null}
        retain={state === "success"}
        {...{ density, message }}
        loading={schedule}
      >
        {schedule}
      </kit.KitState>
    </kit.KitCard>
  );
}
