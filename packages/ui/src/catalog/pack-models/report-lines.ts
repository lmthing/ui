import type { PackModel } from "./model-schema";
import type { ModelReport } from "./satisfy";

/** The satisfiability report as text: per placement how each input and action is satisfied, then the jobs. */
export function modelReportLines(model: PackModel, report: ModelReport): string[] {
  const out = [`# ${report.pack}`];
  for (const use of report.uses) {
    const verdict = use.problems.length ? "NOT SATISFIED" : "satisfied";
    out.push(
      `## ${use.component}: ${verdict} (${use.roles.join(", ")}; ${use.shows === "list" ? "lists" : "shows one"} ${use.type})`,
    );
    out.push(...use.lines.map((line) => `  ${line}`), ...use.problems.map((line) => `  ! ${line}`));
  }
  for (const [id, reason] of Object.entries(model.leaves)) out.push(`## ${id}: left out (${reason})`);
  out.push("## jobs");
  for (const [id, by] of Object.entries(report.jobs)) {
    const job = model.jobs[id]!;
    const change = job.status
      ? `, ${job.status.field} -> ${job.status.to}`
      : job.sets
        ? `, sets ${job.sets.join(", ")}`
        : "";
    out.push(`  ${id}: ${job.role} ${job.op}s ${job.on}${change}; by ${by.join("; ") || (job.form ? "a separate graph workflow" : "nothing")}`);
  }
  out.push(...report.problems.map((line) => `! ${line}`));
  return out;
}
