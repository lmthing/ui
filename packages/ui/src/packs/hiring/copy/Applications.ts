import { appointmentDate, numberLine, pluralForm } from "../../../catalog";
import { hiringWordsFor, type HiringWords } from "../lang";

type ApplicationInfo = {
  stage: keyof HiringWords["stages"];
  outcome: keyof HiringWords["outcomes"];
  applied?: string | undefined;
  last_contact?: string | undefined;
  next?: string | undefined;
  next_at?: string | undefined;
};
const dayMs = 86_400_000;
const localDay = (now: Date) => {
  const day = new Date(0);
  day.setUTCFullYear(now.getFullYear(), now.getMonth(), now.getDate());
  return day.getTime();
};
const elapsedDays = (date: string, now: Date) => (localDay(now) - Date.parse(`${date}T00:00:00Z`)) / dayMs;
const pending = (row: ApplicationInfo) => row.outcome === "active" && row.next !== undefined;

export function projectApplications<T extends ApplicationInfo>(rows: readonly T[], now = new Date()) {
  const urgency = (row: T) => {
    const days = pending(row) && row.next_at ? elapsedDays(row.next_at, now) : -1;
    return days < 0 ? -1 : days;
  };
  return [...rows]
    .sort((a, b) => urgency(b) - urgency(a))
    .map((row) => ({
      ...row,
      followUp: pending(row) ? ("pending" as const) : ("none" as const),
    }));
}

export function applicationCopy(row: ApplicationInfo, lang?: string, now = new Date()) {
  const { applications: words, stages, outcomes } = hiringWordsFor(lang);
  const outcome = row.outcome === "active" ? undefined : outcomes[row.outcome];
  const days = row.last_contact ? elapsedDays(row.last_contact, now) : 0;
  const due = pending(row) && row.next_at ? elapsedDays(row.next_at, now) : -1;
  return {
    outcome,
    stage: outcome ? words.lastStage(stages[row.stage]) : stages[row.stage],
    applied: row.applied ? words.applied(appointmentDate(row.applied, lang)) : undefined,
    last_contact: row.last_contact
      ? words.contact(
          appointmentDate(row.last_contact, lang),
          days > 0 ? words.daysAgo(numberLine(days, lang), pluralForm(days, lang)) : undefined,
        )
      : undefined,
    next_at: row.next_at ? words.next_at(appointmentDate(row.next_at, lang)) : undefined,
    due: due === 0 ? words.dueToday : due > 0 ? words.overdue : undefined,
    withdraw: row.stage === "saved" ? words.remove : words.withdraw,
  };
}

export function applicationsReading(rows: readonly ApplicationInfo[], lang?: string) {
  const { applications: words } = hiringWordsFor(lang);
  return rows.flatMap((row) => {
    const { withdraw, ...copy } = applicationCopy(row, lang);
    return [
      ...Object.values(copy).filter((line) => line !== undefined),
      ...(pending(row) ? [words.log] : []),
      ...(row.outcome === "active" ? [withdraw] : []),
    ];
  });
}
