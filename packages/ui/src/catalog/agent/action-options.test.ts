import { expect, it } from "vitest";
import type { Meta } from "../meta";
import { actionOptions, fieldActionOptions } from "./action-options";
import type { Affordance } from "./affordances";

const meta: Meta = {
  id: "Fixture",
  group: "input",
  purpose: "Choose.",
  pick: "Choose.",
  region: "body",
  weight: 1,
  tier: "phone",
  realPath: "Local.",
};
const offer: Affordance = { address: "c1/mode", part: "mode", action: "select", detail: "" };
const options = [
  { value: "basic", label: "Standard" },
  { value: "premium", label: "VIP" },
];
const described = [
  { value: "basic", label: "Standard", selected: false },
  { value: "premium", label: "VIP", selected: true },
];

it("keeps named choice values separate from visible labels and selection", () => {
  const def = { ...meta, selections: { mode: { prop: "active", choices: options } } };
  expect(actionOptions(def, { active: "premium" }, offer, "c1")).toEqual(described);
});

it("describes nested choices using the admitted current value", () => {
  expect(
    actionOptions(
      meta,
      {},
      {
        ...offer,
        nestedChoice: { options, current: "premium" },
      },
      "c1",
    ),
  ).toEqual(described);
});

it("keeps colliding and duplicate labels without conflating their values", () => {
  const choices = [
    { value: "one", label: "two" },
    { value: "two", label: "VIP" },
    { value: 0, label: "VIP" },
  ];
  const def = { ...meta, selections: { mode: { prop: "active", choices } } };
  expect(actionOptions(def, { active: 0 }, offer, "c1")).toEqual(
    choices.map((choice) => ({ ...choice, selected: choice.value === 0 })),
  );
});

it("describes closed set controls but not free text or numeric ranges", () => {
  const def = { ...meta, set: { mode: { type: "choice" as const, prop: "mode", choices: ["one", "two"] } } };
  expect(actionOptions(def, { mode: "one" }, { ...offer, action: "set" }, "c1")).toEqual([
    { value: "one", label: "one", selected: true },
    { value: "two", label: "two", selected: false },
  ]);
  expect(actionOptions(def, {}, { ...offer, action: "type" }, "c1")).toBeUndefined();
  expect(actionOptions(meta, {}, { ...offer, action: "set" }, "c1")).toBeUndefined();
});

it("omits private choices and reports no selection for an unset Field", () => {
  expect(actionOptions(meta, {}, { ...offer, hostSecret: "input" }, "c1")).toBeUndefined();
  expect(fieldActionOptions({ kind: "choice", options: ["£50", "£100"] })).toEqual([
    { value: "£50", label: "£50", selected: false },
    { value: "£100", label: "£100", selected: false },
  ]);
  expect(fieldActionOptions({ kind: "text", value: "unbounded" })).toBeUndefined();
});
