import { appointmentDate, text, type Definition, type StateName, type Values } from "../../../catalog";
import { projectsWordsFor } from "../lang";

type Progress = "todo" | "doing" | "done";
type Task = {
  task_ref: string;
  project_ref: string;
  title: string;
  assignee?: string | undefined;
  due?: string | undefined;
  repeat?: "never" | "daily" | "weekly" | "monthly" | undefined;
  tags?: readonly string[] | undefined;
  priority: "normal" | "low" | "high";
  state?: Progress | undefined;
  parent_ref?: string | undefined;
  after: readonly string[];
  goto?: string | undefined;
  checked?: boolean | undefined;
};

function taskGraph(tasks: readonly Task[]) {
  const byRef = new Map(tasks.map((row) => [row.task_ref, row]));
  function progress(row: Task, reopened?: string): Progress {
    if (row.state !== undefined) {
      if (row.task_ref === reopened) return "todo";
      return (row.checked ?? row.state === "done") ? "done" : row.state === "doing" ? "doing" : "todo";
    }
    const children = tasks.filter(({ parent_ref }) => parent_ref === row.task_ref);
    if (children.every((child) => progress(child, reopened) === "done")) return "done";
    return children.some((child) => progress(child, reopened) !== "todo") ? "doing" : "todo";
  }
  const blocked = (row: Task, reopened?: string) =>
    row.after.filter((ref) => !byRef.has(ref) || progress(byRef.get(ref)!, reopened) !== "done");
  return { byRef, progress, blocked };
}

export function projectTasks<T extends Task>(
  items: readonly T[],
  choices: readonly string[] = [],
  onlyDue?: string,
) {
  const { byRef, progress, blocked } = taskGraph(items);
  return items.map((row) => {
    const blockers = blocked(row);
    const checked = row.state === undefined ? undefined : progress(row) === "done";
    const locked =
      checked &&
      items.some(
        (other) => progress(other) === "done" && blocked(other, row.task_ref).length > blocked(other).length,
      );
    return {
      ...row,
      root: row.goto,
      assign: {},
      canAssign: choices.length > 0,
      visible: !onlyDue || row.due === onlyDue,
      checked,
      done: blockers.length || locked ? undefined : checked,
      progress: progress(row),
      blockers: blockers.map((ref) => byRef.get(ref)?.title ?? ref),
    };
  });
}

type ProjectedTask = ReturnType<typeof projectTasks>[number];

const assigneeName = text(24);
export function taskControls(input: Readonly<Values>, choices: readonly string[]) {
  const assigneeChoices = [
    ...new Set(
      choices.flatMap((name) => {
        const parsed = assigneeName.safeParse(name);
        return parsed.success ? [parsed.data] : [];
      }),
    ),
  ];
  const items = projectTasks(
    input.items as Task[],
    assigneeChoices,
    input.style === "today" ? taskToday() : undefined,
  );
  return { assigneeChoices, items };
}

/** Bind local host choices without adding assignee options to Writer input. */
export function bindTaskChoices(
  definition: Definition,
  choicesFor: (instance: string) => readonly string[],
): Definition {
  const { meta } = definition;
  if (!meta.items) return definition;
  return {
    ...definition,
    meta: {
      ...meta,
      items: {
        ...meta.items,
        edits: { assign: { action: "select", prop: "assignee", choices: { prop: "assigneeChoices" } } },
      },
      live: { ...meta.live, derive: (input, id) => taskControls(input, choicesFor(id)) },
    },
  };
}

export function taskGroups<T extends { task_ref: string; project_ref: string; parent_ref?: string | undefined }>(
  rows: readonly T[],
) {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    if (!groups.has(row.project_ref)) groups.set(row.project_ref, []);
    groups.get(row.project_ref)!.push(row);
  }
  return [...groups].map(([project, tasks]) => ({
    project,
    tasks: tasks.flatMap((row) =>
      row.parent_ref && tasks.some((parent) => parent.task_ref === row.parent_ref)
        ? []
        : [row, ...tasks.filter((child) => child.parent_ref === row.task_ref)],
    ),
  }));
}

export function taskToday(now = new Date()) {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((value, index) => String(value).padStart(index ? 2 : 4, "0"))
    .join("-");
}

export function taskCopy(row: ProjectedTask, lang?: string, now = new Date()) {
  const words = projectsWordsFor(lang).tasks;
  const overdue = row.due !== undefined && row.progress !== "done" && row.due < taskToday(now);
  const date = row.due && appointmentDate(row.due, lang);
  return {
    overdue,
    due: date && (overdue ? words.overdue(date) : words.due(date)),
    state: words.state[row.progress],
    priority: row.priority === "normal" ? undefined : words.priority[row.priority],
    blockers: row.blockers.length ? words.blockers(row.blockers) : undefined,
    repeat: row.repeat && row.repeat !== "never" ? words.repeat[row.repeat] : undefined,
    tags: row.tags?.length ? row.tags.join(words.separator) : undefined,
  };
}

// Standalone success previews have no controller to check their example tasks.
export function taskPreviewComplete<T extends ProjectedTask>(rows: readonly T[]) {
  const refs = new Set(rows.map(({ task_ref }) => task_ref));
  if (rows.some(({ after }) => after.some((ref) => !refs.has(ref)))) return rows;
  return projectTasks(
    rows.map((row) => ({ ...row, checked: row.state === undefined ? undefined : true })),
  ).map((row, index) => ({ ...row, visible: rows[index]!.visible }));
}

export function taskReading(input: unknown, state: StateName, lang?: string) {
  if (state !== "filled" && state !== "success") return [];
  const { items, group, style } = input as { items: ProjectedTask[]; group: string; style?: string };
  const groups = group === "sections" ? taskGroups(items) : [{ project: undefined, tasks: items }];
  const words = projectsWordsFor(lang).tasks;
  if (style === "today" && !items.length) return [words.todayEmpty];
  const rows = groups.flatMap(({ project, tasks }) => [
    ...(project ? [words.project(project)] : []),
    ...tasks.map((row) => {
      const { due, priority, state, blockers, repeat, tags } = taskCopy(row, lang);
      return [row.title, row.assignee, due, priority, state, blockers, repeat, tags]
        .filter(Boolean)
        .join(words.separator);
    }),
  ]);
  return style === "today"
    ? [...(state === "success" ? [words.state.done] : []), words.today, ...rows]
    : rows;
}
