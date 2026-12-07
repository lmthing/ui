import { describe, expect, it } from "vitest";
import { bindProps, packModels, sampleRecords, shiftDay, type ComponentUse } from "@lmthing/ui/catalog";
import { modelToday } from "./model-today";

const model = packModels.projects;
const uses: readonly ComponentUse[] = model.uses;

describe("projects model relationships", () => {
  it("keeps yesterday's time entries inside the displayed week across a Monday rollover", () => {
    const use = uses.find(({ component }) => component === "TimeLog")!;
    for (const today of ["2026-12-06", "2026-12-07", "2026-12-08"]) {
      const { week, entries } = bindProps(model, sampleRecords(model, today), use) as {
        week: string;
        entries: { project_ref: string; start: string; end: string }[];
      };
      const yesterday = shiftDay(today, -1);
      expect(week).toBe(today === "2026-12-08" ? "2026-12-07" : "2026-11-30");
      expect(entries.map(({ start, end }) => [start, end])).toEqual(
        [
          ["09:00", "09:45"],
          ["11:15", "12:15"],
          ["14:00", "14:15"],
        ].map(([start, end]) => [`${yesterday}T${start}:00Z`, `${yesterday}T${end}:00Z`]),
      );
      expect(new Set(entries.map(({ project_ref }) => project_ref))).toEqual(new Set(["canal_guide"]));
    }
  });

  it("shows a signed-off map and a pending guide under the same project as the check-in", () => {
    const fixture = sampleRecords(model, modelToday);
    const scope = bindProps(
      model,
      fixture,
      uses.find(({ component }) => component === "Scope")!,
    ) as {
      projectRef: string;
      deliverables: { title: string; due: string; accepted_at?: string }[];
    };
    const brief = bindProps(
      model,
      fixture,
      uses.find(({ component }) => component === "ProjectBrief")!,
    );
    const status = bindProps(
      model,
      fixture,
      uses.find(({ component }) => component === "ProjectStatus")!,
    );
    expect(scope.projectRef).toBe(brief.projectRef);
    expect(scope.projectRef).toBe(status.projectRef);
    expect(scope.deliverables).toMatchObject([
      { title: "Route map", due: shiftDay(modelToday, -2), accepted_at: shiftDay(modelToday, -3) },
      { title: "Volunteer guide", due: brief.target },
    ]);
    expect(scope.deliverables[1]).not.toHaveProperty("accepted_at");
    expect(status.updatedAt).toBe(shiftDay(modelToday, -1));
  });
});
