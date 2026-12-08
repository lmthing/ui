// lmthing decisions 36 and 37: every pack with a data model is proved satisfiable from it, with no model call.
// For each placement: the static check (each required input bound to a compatible field, each action a job, an
// input, opening, looks or a control that is not drawn), the sample records (deterministic, obeying their rules),
// the component input built from them alone (it must parse), and a render in calm light and dark that draws no
// control the placement says is hidden. The report is written beside this file, one per pack.
import { describe, expect, it } from "vitest";
import {
  bindProps,
  affordancesOf,
  checkModel,
  checkRecords,
  components,
  modelReportLines,
  packModels,
  packOf,
  sampleRecords,
  safeParseItemProps,
  type ComponentName,
  type Definition,
  type PackModel,
} from "@lmthing/ui/catalog";
import { addressedElements, renderInstance } from "../render";
import { modelToday } from "./model-today";
import { pressableParts } from "./pressable-parts";

const models = Object.values(packModels) as PackModel[];
type SessionRow = { capacity?: number; filled?: number; status: string };
const defs = components as unknown as Record<string, Definition>;

it.each([
  ["booking", "client", "booking", "client"],
  ["paperwork", "resident", "document", "owner"],
  ["requests", "requester", "request", "reporter"],
] as const)("%s binds %s's person field to their identity type", (pack, role, type, field) => {
  const model = packModels[pack] as PackModel;
  const identity = model.roles[role]?.identity;
  expect(identity).toBeDefined();
  expect(model.types[type]!.fields[field]).toMatchObject({ kind: "ref", entity: identity });
});

describe.each(models.map((model) => [model.pack, model] as const))("%s model", (pack, model) => {
  const report = checkModel(model, defs, packOf as Record<string, string>);
  const fixture = sampleRecords(model, modelToday);

  it("prints how each component is satisfied", async () => {
    const lines = modelReportLines(model, report);
    console.log(lines.join("\n"));
    await expect(lines.join("\n") + "\n").toMatchFileSnapshot(`./reports/${pack}.txt`);
  });

  it("satisfies every placed component and job", () => {
    expect(report.problems).toEqual([]);
    expect(
      report.uses
        .filter((use) => use.problems.length)
        .map(({ component, problems }) => ({ component, problems })),
    ).toEqual([]);
  });

  it("builds sample records that obey the sample rules", () => {
    expect(checkRecords(model, fixture)).toEqual([]);
  });

  it.runIf(model.uses.some((use) => use.component === "SlotAgenda"))(
    "never shows a full class as available, or a class with room as full",
    () => {
      const rows = model.uses
        .filter((use) => use.component === "SlotAgenda")
        .flatMap((use) => (bindProps(model, fixture, use) as { sessions: SessionRow[] }).sessions);
      const wrong = rows.filter(({ capacity, filled, status }) =>
        capacity === undefined || filled === undefined ? false : filled >= capacity !== (status === "full"),
      );
      expect(wrong).toEqual([]);
    },
  );

  it.each(model.uses.map((use, i) => [`${use.component} (${use.roles.join(", ")})`, i] as const))(
    "%s: the input built from the samples parses and draws without its hidden controls",
    (_, i) => {
      const use = model.uses[i]!;
      const def = defs[use.component]!;
      const input = bindProps(model, fixture, use);
      const parsed = def.props.safeParse(input);
      expect(parsed.error?.issues ?? []).toEqual([]);
      const hiddenActions = Object.entries(use.actions).flatMap(([key, action]) => "hidden" in action ? [key] : []);
      const offered = safeParseItemProps(def, input).parsed;
      const actions = offered.success
        ? affordancesOf(def.meta, offered.data, "model", {}, undefined, false, { schema: def.props })
        : [];
      // Markup cannot distinguish two actions on the same part (e.g. a log row's
      // press versus the timer's start). Exact offers above prove the hidden verb.
      const visibleParts = new Set(Object.entries(use.actions).flatMap(([key, action]) =>
        "hidden" in action ? [] : [key.split(".")[0]!]));
      expect(hiddenActions.filter((key) => visibleParts.has(key.split(".")[0]!) &&
        actions.some(({ part, action }) => `${part}.${action}` === key))).toEqual([]);
      const hidden = hiddenActions.map((key) => key.split(".")[0]!).filter((part) => !visibleParts.has(part));
      for (const mode of ["light", "dark"] as const) {
        const html = renderInstance(use.component as ComponentName, input, "filled", {
          preset: "calm",
          accent: "moss",
          mode,
          density: "comfortable",
        });
        const drawn = pressableParts(addressedElements(html));
        expect(hidden.filter((part) => drawn.has(part))).toEqual([]);
      }
    },
  );
});
