import { z } from "zod";
import * as c from "../../../catalog";
import * as kit from "../../../kit";
import * as log from "../copy";
import { projectsWordsFor } from "../lang";
import { dayOf, seedLabels, seedMonday } from "../seeds";
import { prompt } from "../../../entry/prompt-TimeLog.generated";

// Core first: Timer/up cannot save task-linked time entries or show a week's work records.
export const meta = {
  id: "TimeLog",
  status: "ready",
  group: "input",
  purpose: prompt.purpose,
  pick: prompt.pick,
  writeHints: prompt.writeHints,
  region: "body",
  weight: 3,
  dense: true,
  tier: "phone",
  realPath:
    "Timestamped work entries are stored on the device; export opens the phone share sheet without submitting payroll.",
  variants: { detail: ["full", "brief"] },
  variantParts: { "detail.brief": { hides: ["note"] } },
  parts: [
    "root",
    "week",
    "day",
    "day_total",
    "week_total",
    "timer",
    "timer_label",
    "elapsed",
    "discard",
    "discard_label",
    "add",
    "add_label",
    "export",
    "export_label",
    "empty",
    "status",
    "summary",
  ],
  items: {
    key: "entries",
    addressedWhen: { hasEntries: true },
    visibleWhen: { visible: true },
    parts: ["root", "title", "start", "end", "duration", "billable", "note", "remove", "remove_icon"],
    records: { keys: ["project_ref", "start"], parts: { remove: { action: "press", remove: true } } },
  },
  confirmParts: ["remove"],
  partTiers: { export: "service" },
  states: ["filled", "empty", "loading", "success"],
  actions: {
    parts: { timer: ["start", "stop"], discard: ["press"], add: ["press"], export: ["press"] },
    items: { root: ["press"], remove: ["press"] },
    noGoto: { items: ["remove"] },
    when: {
      "timer.start": { canStart: true },
      "timer.stop": { timerRunning: true },
      discard: { timerRunning: true },
      export: { hasEntries: true },
    },
  },
  clocks: [
    {
      id: "elapsed",
      kind: "up",
      prop: "timerSeconds",
      runningProp: "timerRunning",
      start: { part: "timer", action: "start", state: "filled" },
      stop: { part: "timer", action: "stop", state: "success" },
      reset: { part: "discard", action: "press" },
      commitOnStop: {
        rows: "entries",
        week: "week",
        selection: ["project_ref", "task_ref", "day"],
        timeZone: log.timeLogZone,
        validTarget: log.canTimeLog,
        record: log.timedEntry,
      },
    },
  ],
  emptyActions: ["timer.start", "timer.stop", "discard.press", "add.press"],
  successActions: [
    "timer.start",
    "timer.stop",
    "discard.press",
    "add.press",
    "export.press",
    "root.press",
    "remove.press",
  ],
  readSuccess: true,
  read: log.timeLogReading,
  deviceData: ["project_calendar", "project_time_targets"],
  deviceDataFlags: { canStart: log.canStartTimeLog },
  live: { derive: log.timeLogControls },
} as const satisfies c.Meta;
const ref = c.text(32).meta({ kind: undefined });
const isoOffset = z.iso.datetime({ offset: true });
const timestamp = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/)
  .refine((value) => isoOffset.safeParse(value).success && Number.isFinite(Date.parse(value)));
const entry = z.strictObject({
  project_ref: ref,
  task_ref: ref.optional(),
  title: c.text(32),
  start: timestamp,
  end: timestamp,
  billable: z.boolean(),
  note: c.text(36).optional(),
  goto: c.screenId.optional(),
});

export const props = z
  .strictObject({
    ...c.variantProps(meta.variants),
    week: c.isoDate,
    entries: z.array(entry).min(0).max(14),
    project_ref: ref.optional(),
    task_ref: ref.optional(),
    addGoto: c.screenId.optional(),
    day: c.isoDate.optional(),
    style: z.enum(["days", "single_day", "summary"]).default("days"),
  })
  .refine(({ week }) => new Date(`${week}T00:00:00Z`).getUTCDay() === 1, {
    path: ["week"],
    message: "The week starts on Monday",
  })
  .refine(({ task_ref, project_ref }) => !task_ref || !!project_ref, {
    path: ["project_ref"],
    message: "A task timer needs a project",
  })
  .refine(
    ({ style, entries, day, week }) =>
      style === "single_day"
        ? !!day && dayOf(day) >= dayOf(week) && dayOf(day) < dayOf(week) + 7 && entries.length <= 6
        : day === undefined,
    { path: ["day"], message: "Single-day logs need one day in the selected week and at most six entries" },
  )
  .refine(log.validTimeEntries, {
    path: ["entries"],
    message: "Entries must fit the week, have positive duration and not overlap",
  })
  .overwrite((value) => ({
    ...value,
    weekMs: log.weekElapsed(value.entries),
    hasEntries: !!value.entries.length,
    add: value.addGoto ? { goto: value.addGoto } : undefined,
    entries: value.entries.map((row) => ({
      ...row,
      root: row.goto,
      visible: value.style !== "summary" && (!value.day || log.appearsOn(row, value.day)),
    })),
  }));

export function fallback(input: c.FallbackInput): z.input<typeof props> {
  return {
    week: seedMonday,
    project_ref: "project_1",
    entries: [
      {
        project_ref: "project_1",
        title: seedLabels(input).title,
        billable: false,
        start: `${seedMonday}T09:00:00Z`,
        end: `${seedMonday}T09:30:00Z`,
      },
    ],
  };
}

export const examples = [
  {
    week: seedMonday,
    project_ref: "garden",
    task_ref: "survey",
    addGoto: "new_time",
    entries: [
      {
        project_ref: "garden",
        task_ref: "survey",
        title: "Check balcony light",
        billable: false,
        start: "2026-11-16T09:00:00+01:00",
        end: "2026-11-16T09:30:00+01:00",
        note: "Measured morning sun",
        goto: "survey_time",
      },
      {
        project_ref: "garden",
        title: "Draw the pot layout",
        billable: true,
        start: "2026-11-17T11:00:00+01:00",
        end: "2026-11-17T12:15:00+01:00",
      },
    ],
  },
  {
    week: seedMonday,
    style: "single_day",
    day: "2026-11-19",
    detail: "brief",
    project_ref: "route_guide",
    entries: [
      {
        project_ref: "route_guide",
        title: "Draw park route",
        billable: true,
        start: "2026-11-19T14:00:00Z",
        end: "2026-11-19T15:15:00Z",
        note: "Drafted two route options",
      },
    ],
  },
  {
    week: seedMonday,
    style: "summary",
    addGoto: "new_time",
    entries: [
      {
        project_ref: "route_guide",
        title: "Draw park route",
        billable: true,
        start: "2026-11-19T14:00:00Z",
        end: "2026-11-19T15:15:00Z",
        note: "Drafted two route options",
      },
      {
        project_ref: "route_guide",
        title: "Review route notes",
        billable: false,
        start: "2026-11-19T15:15:00Z",
        end: "2026-11-19T15:45:00Z",
        note: "Checked crossing notes",
      },
      {
        project_ref: "walker_onboarding",
        title: "Write safety handout",
        billable: true,
        start: "2026-11-20T09:00:00Z",
        end: "2026-11-20T11:00:00Z",
        note: "Covered lead handling",
      },
    ],
  },
] satisfies z.input<typeof props>[];

const { choose, write, read } = c.probesFor("TimeLog");
export const probes = [
  choose(
    "Save each stretch of work against its project and task, mark it billable or not, and see day and week totals.",
  ),
  choose(
    "I only want a stopwatch that counts upward for one activity now. Don't save or group sessions.",
    "Timer",
  ),
  write(
    "Show a saved non-billable entry Check balcony light for project garden and task survey from 09:00 to 09:30 on 2026-11-16 at UTC+01:00, week of 2026-11-16. The current timer targets garden and survey. Link manual entry to new_time.",
  ),
  {
    ...write(
      "For the week of 2026-11-16, show a saved billable Draw park route entry for project route_guide on Nov 19 from 14:00 to 15:15 UTC. Store the note Drafted two route options but hide the notes from the display.",
    ),
    variant: { axis: "detail", value: "brief" },
  },
  {
    ...write(
      "Give me a weekly breakdown of billable and non-billable time for each project, not a daily entry list. Week of 2026-11-16: for route_guide, Draw park route is billable, 2026-11-19 14:00–15:15 UTC; for walker_onboarding, Review safety is non-billable, 2026-11-20 09:00–10:00 UTC.",
    ),
    expectProps: {
      style: "summary",
      entries: [
        { project_ref: "route_guide", billable: true },
        { project_ref: "walker_onboarding", billable: false },
      ],
    },
  },
  read("Open the manual time entry form.", { address: "t1/add", action: "press" }),
] satisfies c.Probe[];
type Input = c.Props<typeof props, typeof meta>;
type View = Input & Omit<Parameters<typeof log.timeLogSummary>[0], keyof Input>;
type Row = ReturnType<typeof log.timeLogCopy<Input["entries"][number]>>["days"][number]["rows"][number];
type Words = ReturnType<typeof projectsWordsFor>["timeLog"];
function EntryFigures(
  { row, start, end, duration, billable }: Row,
  separator: string,
  density: c.ThemeDensity,
  loading: boolean,
) {
  return (
    <kit.KitGrid columns={3} density={density}>
      {loading
        ? [`${start}${separator}${end}`, duration, billable].map((value, index) => (
            <kit.KitSkeleton
              key={index}
              shape="figure"
              inset="none"
              density={density}
              content={[["label", value]]}
            />
          ))
        : [
            <kit.KitText key="range" role="label" tone="muted" tabular part={null}>
              <kit.KitText part="start" role="label" tone="muted" tabular>
                {start}
              </kit.KitText>
              {separator}
              <kit.KitText part="end" role="label" tone="muted" tabular>
                {end}
              </kit.KitText>
            </kit.KitText>,
            <kit.KitText key="duration" part="duration" role="label" emphasis="strong" tabular>
              {duration}
            </kit.KitText>,
            <kit.KitText key="billable" part="billable" role="label" tone={row.billable ? "good" : "muted"}>
              {billable}
            </kit.KitText>,
          ]}
    </kit.KitGrid>
  );
}

function Entry({
  copy,
  density,
  w,
  loading,
}: {
  copy: Row;
  density: c.ThemeDensity;
  w: Words;
  loading: boolean;
}) {
  const { row, note } = copy;
  const scope = kit.usePartContext();
  const remove = (
    <kit.PartScope {...scope} item={row.id}>
      <kit.KitAction part="remove" kind="danger" icon="trash" a11y={w.remove(row.title)} />
    </kit.PartScope>
  );
  return (
    <kit.KitRow part={null} label={row.title} density={density} inset="none" trailing={remove}>
      <kit.KitRow
        {...(loading ? { part: null } : { item: row.id, goto: row.goto })}
        label={row.title}
        density={density}
        inline
      >
        <kit.KitContent density={density}>
          {loading ? (
            <kit.KitSkeleton shape="figure" inset="none" density={density} content={[["body", row.title]]} />
          ) : (
            <kit.KitContent
              lineRole="body"
              lead={row.goto && <kit.KitIcon name="chevron_right" scale="sm" decorative />}
            >
              <kit.KitText part="title" role="body" emphasis="strong">
                {row.title}
              </kit.KitText>
            </kit.KitContent>
          )}
          {EntryFigures(copy, w.range, density, loading)}
          {note &&
            (loading ? (
              <kit.KitSkeleton shape="figure" inset="none" density={density} content={[["label", note]]} />
            ) : (
              <kit.KitText part="note" role="label" tone="muted">
                {note}
              </kit.KitText>
            ))}
        </kit.KitContent>
      </kit.KitRow>
    </kit.KitRow>
  );
}
function LoggedProjects(
  projects: ReturnType<typeof log.timeLogSummary>["projects"],
  w: Words,
  density: c.ThemeDensity,
) {
  const figures = (project: (typeof projects)[number]) =>
    [
      [w.billable, project.billable],
      [w.nonBillable, project.nonBillable],
    ] as const;
  return (
    <>
      <kit.KitLayoutText line={{ text: w.summary, part: "summary", strong: true }} density={density} />
      <kit.KitRowGroup density={density}>
        {projects.map((project) => (
          <kit.KitRow
            key={project.project_ref}
            part={null}
            label={project.title}
            inset="none"
            density={density}
          >
            <kit.KitContent density={density}>
              <kit.KitMetaLine
                title={{ text: project.title, role: "body", strong: true }}
                density={density}
              />
              <kit.KitGrid density={density}>
                {figures(project).map(([label, value]) => (
                  <kit.KitFigure
                    key={label}
                    value={{ text: value, compact: true }}
                    align="end"
                    density={density}
                    caption={
                      <kit.KitLayoutText
                        line={{ text: label, role: "caption", tone: "muted" }}
                        align="end"
                        density={density}
                      />
                    }
                  />
                ))}
              </kit.KitGrid>
            </kit.KitContent>
          </kit.KitRow>
        ))}
      </kit.KitRowGroup>
    </>
  );
}

function ProjectSummary({
  copy,
  w,
  density,
}: {
  copy: ReturnType<typeof log.timeLogSummary>;
  w: Words;
  density: c.ThemeDensity;
}) {
  const scope = kit.usePartContext();
  const projects = LoggedProjects(copy.projects, w, density);

  return (
    <>
      {scope.state !== "empty" && (
        <kit.KitContent density={density}>
          <kit.KitHeader
            title={{ text: copy.week, part: "week", role: "meta", tone: "muted" }}
            density={density}
          />
          <kit.KitFigure
            density={density}
            value={{ text: copy.total, part: "week_total" }}
            caption={
              <kit.KitLayoutText
                line={{ text: w.weekTotal, role: "caption", tone: "muted" }}
                density={density}
              />
            }
          />
        </kit.KitContent>
      )}
      {scope.state === "success" && <kit.KitState retain part="status" message={w.saved} density={density} />}
      <kit.PartScope
        {...scope}
        state={
          !copy.projects.length && scope.state !== "loading"
            ? "empty"
            : scope.state === "success"
              ? "filled"
              : scope.state
        }
      >
        <kit.KitState
          part="empty"
          icon="clock"
          message={scope.state === "empty" ? undefined : w.summaryEmpty}
          density={density}
          loading={projects}
        >
          {projects}
        </kit.KitState>
      </kit.PartScope>
    </>
  );
}

type LogFooterProps = {
  input: View;
  copy: { timer?: string | undefined };
  w: Words;
  density: c.ThemeDensity;
  empty: boolean;
};

function LogFooter({ input, copy, w, density, empty }: LogFooterProps) {
  const state = kit.useComponentState();
  const exportable = state !== "empty" && input.entries.length > 0;
  if (!copy.timer && !input.project_ref && !input.addGoto && !exportable) return null;
  const footer = (
    <>
      {(input.project_ref || copy.timer) && (
        <kit.KitAction
          part="timer"
          action={copy.timer ? "stop" : "start"}
          label={copy.timer ? w.stop : w.start}
          kind={empty || copy.timer ? "primary" : "secondary"}
          full
        />
      )}
      {copy.timer && (
        <kit.KitAction
          part="discard"
          kind={input.style === "summary" ? "danger" : "quiet"}
          label={w.discard}
          full
        />
      )}
      {(input.addGoto || exportable) && (
        <kit.KitGrid density={density} arrange={input.addGoto && exportable ? "grid" : "rows"}>
          {input.addGoto && (
            <kit.KitAction
              part="add"
              goto={input.addGoto}
              label={w.add}
              kind={empty ? "secondary" : "quiet"}
              full
            />
          )}
          {exportable && <kit.KitAction part="export" label={w.export} kind="quiet" full />}
        </kit.KitGrid>
      )}
    </>
  );
  return (
    <kit.KitContent group="response" density={density}>
      {copy.timer && state !== "loading" && (
        <kit.KitText part="elapsed" role="number" tabular>
          {copy.timer}
        </kit.KitText>
      )}
      {input.style === "summary" ? (
        <kit.KitActionFooter density={density}>{footer}</kit.KitActionFooter>
      ) : (
        footer
      )}
    </kit.KitContent>
  );
}

function DayEntries(
  { day, date, total, rows }: ReturnType<typeof log.timeLogCopy<Input["entries"][number]>>["days"][number],
  i: number,
  density: c.ThemeDensity,
  w: Words,
  loading: boolean,
) {
  return (
    <kit.KitContent key={day} density={density} group={density === "compact" ? "content" : "response"}>
      <kit.KitGrid fitLast density={density}>
        {loading ? (
          <kit.KitSkeleton shape="figure" inset="none" content={[["label", date]]} />
        ) : (
          <kit.KitText part={i ? null : "day"} role="label" emphasis="strong">
            {date}
          </kit.KitText>
        )}
        {loading ? (
          <kit.KitSkeleton shape="figure" inset="none" content={[["number", total, "start", "compact"]]} />
        ) : (
          <kit.KitText part={i ? null : "day_total"} role="number" numberScale="compact" tabular>
            {total}
          </kit.KitText>
        )}
      </kit.KitGrid>
      {rows.map((row) => (
        <Entry key={row.row.id} copy={row} {...{ density, w, loading }} />
      ))}
    </kit.KitContent>
  );
}

function LogWeek(
  copy: Pick<ReturnType<typeof log.timeLogCopy>, "week" | "total">,
  w: Words,
  state: c.StateName,
  density: c.ThemeDensity,
) {
  return (
    <kit.KitContent density={density}>
      {state === "loading" ? (
        <kit.KitSkeleton
          shape="figure"
          inset="none"
          density={density}
          content={[
            ["label", copy.week],
            ["number", copy.total],
            ["label", w.weekTotal],
          ]}
        />
      ) : (
        <>
          <kit.KitText part="week" role="label" tone="muted">
            {copy.week}
          </kit.KitText>
          <kit.KitText part="week_total" role="number" tabular>
            {copy.total}
          </kit.KitText>
          <kit.KitText part={null} role="label" tone="muted">
            {w.weekTotal}
          </kit.KitText>
          {state === "success" && (
            <kit.KitText part="status" role="label" tone="good">
              {w.saved}
            </kit.KitText>
          )}
        </>
      )}
    </kit.KitContent>
  );
}

export function TimeLog(seed: Input) {
  const input = kit.useLiveControls(meta, seed) as View;
  const state = kit.useComponentState();
  const {
    lang,
    words: { timeLog: w },
  } = kit.useWords(projectsWordsFor);
  const density = kit.useKit().density;
  const detail = kit.useVariant("detail", meta.variants.detail, input.detail);
  const data = kit.useDeviceData();
  const loading = state === "loading";
  if (input.style === "summary") {
    const copy = log.timeLogSummary(input, lang);
    return (
      <kit.KitCard part="root" style="inset" padded density={density}>
        <ProjectSummary {...{ copy, w, density }} />
        <LogFooter {...{ input, copy, w, density }} empty={state === "empty" || !input.entries.length} />
      </kit.KitCard>
    );
  }
  const copy = log.timeLogCopy({ ...input, detail }, lang, data);
  const empty = state === "empty" || !copy.days.some(({ rows }) => rows.length);
  return (
    <kit.KitCard
      part="root"
      style="inset"
      padded
      density={density}
      {...(loading ? { label: c.wordsFor(lang).loadingLabel } : {})}
    >
      {state !== "empty" && LogWeek(copy, w, state, density)}
      {empty ? (
        <kit.KitEmpty part="empty" icon="clock" decorativeIcon />
      ) : (
        copy.days.map((day, index) => DayEntries(day, index, density, w, loading))
      )}
      <LogFooter {...{ copy, input, w, density, empty }} />
    </kit.KitCard>
  );
}
