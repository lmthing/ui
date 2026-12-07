import { expect, it } from "vitest";
import { components, wordsFor, type ScreenLike } from "@lmthing/ui/catalog";
import { createAgentAccess, createScreenController, type ActionDescription } from "@lmthing/ui/kit";

function setup(entries: ScreenLike["components"]) {
  const screen = { id: "home", components: entries };
  const controller = createScreenController({ screen, defs: components });
  const agent = createAgentAccess({
    defs: components,
    store: controller.store,
    current: () => screen,
    runtime: controller,
  });
  return { controller, agent };
}
const field = {
  id: "f1",
  c: "Field",
  kind: "choice",
  label: "Amount",
  options: ["£50", "£100"],
  value: "£50",
};
const options = (selected: string) =>
  field.options.map((value) => ({ value, label: value, selected: value === selected }));

it("exposes Field options through the public kit door and dispatches their exact values", () => {
  const { controller, agent } = setup([field]);
  const initial: ActionDescription[] = controller.describeActionsAt("home/f1/field");
  expect(initial).toEqual([{ address: "home/f1/field", action: "select", options: options("£50") }]);
  expect(controller.actionsAt("f1/field")).toEqual(["select"]);
  expect(agent.read()).toContain('[f1/field select = "£50"; choices ["£50","£100"]]');
  for (const value of ["£100", "£50", "£100"]) {
    expect(agent.act({ address: initial[0]!.address, action: "select", value })).toMatchObject({ ok: true });
    expect(controller.describeActionsAt("f1/field")[0]?.options).toEqual(options(value));
  }
  expect(agent.read()).toContain('[f1/field select = "£100"; choices ["£50","£100"]]');
  expect(initial[0]?.options).toEqual(options("£50"));
  agent.reset();
  expect(controller.describeActionsAt("f1/field")[0]?.options).toEqual(options("£50"));
  controller.dispose();
});

it("keeps dry runs and rejected selections from changing descriptions", () => {
  const { controller, agent } = setup([field]);
  const before = controller.store.snapshot();
  expect(agent.act({ address: "f1/field", action: "select", value: "£100" }, { dryRun: true }).ok).toBe(true);
  expect(agent.act({ address: "f1/field", action: "select", value: "£500" }).ok).toBe(false);
  expect(controller.describeActionsAt("f1/field")[0]?.options).toEqual(options("£50"));
  expect(controller.store.snapshot()).toEqual(before);
  controller.dispose();
});

it("exposes VIP labels and recurrence wire values separately", () => {
  const { controller, agent } = setup([
    { ...field, label: "Ticket", options: ["Standard", "VIP"], value: undefined },
    { id: "f2", c: "Field", kind: "repeat", label: "Repeat", repeat: "weekly" },
  ]);
  expect(controller.describeActionsAt("f1/field")[0]?.options).toEqual([
    { value: "Standard", label: "Standard", selected: false },
    { value: "VIP", label: "VIP", selected: false },
  ]);
  expect(agent.act({ address: "f1/field", action: "select", value: "VIP" }).ok).toBe(true);
  expect(controller.describeActionsAt("f1/field")[0]?.options?.[1]?.selected).toBe(true);
  const monthly = controller
    .describeActionsAt("f2/field")[0]
    ?.options?.find(({ value }) => value === "monthly");
  expect(monthly).toEqual({ value: "monthly", label: wordsFor().repeatLabels.monthly, selected: false });
  expect(agent.act({ address: "f2/field", action: "select", value: monthly!.value }).ok).toBe(true);
  expect(controller.describeActionsAt("f2/field")[0]?.options?.filter(({ selected }) => selected)).toEqual([
    { ...monthly, selected: true },
  ]);
  controller.dispose();
});

it("describes Choice rows and FilterBar pickers from the same live projection", () => {
  const { controller, agent } = setup([
    { id: "c1", c: "Choice", options: [{ title: "Standard" }, { title: "VIP" }], at: 0 },
    {
      id: "b1",
      c: "FilterBar",
      hint: "Find",
      filters: [{ label: "Ticket", options: ["Standard", "VIP"], value: "Standard" }],
    },
  ]);
  const choice = controller.describeActionsAt("c1/r2")[0]!;
  expect(choice).toEqual({
    address: "home/c1/r2",
    action: "select",
    options: [{ value: 1, label: "VIP", selected: false }],
  });
  expect(
    agent.act({ address: choice.address, action: choice.action, value: choice.options![0]!.value }).ok,
  ).toBe(true);
  expect(controller.describeActionsAt("c1/r2")[0]?.options?.[0]?.selected).toBe(true);
  expect(controller.describeActionsAt("c1/r1")[0]?.options?.[0]?.selected).toBe(false);
  const picker = controller.describeActionsAt("b1/r1").find(({ action }) => action === "select")!;
  expect(picker.options?.map(({ label }) => label)).toEqual(["Standard", "VIP"]);
  expect(agent.act({ address: picker.address, action: picker.action, value: "VIP" }).ok).toBe(true);
  expect(
    controller.describeActionsAt("b1/r1").find(({ action }) => action === "select")?.options?.[1]?.selected,
  ).toBe(true);
  controller.dispose();
});

it("keeps unavailable and non-choice actions out of the option contract", () => {
  const { controller } = setup([field, { id: "f2", c: "Field", kind: "text", label: "Name" }]);
  expect(controller.describeActionsAt("f2/field")).toEqual([{ address: "home/f2/field", action: "type" }]);
  expect(controller.describeActionsAt("missing/field")).toEqual([]);
  const enable = controller.registerDisabledPart("f1/field");
  expect(controller.describeActionsAt("f1/field")).toEqual([]);
  enable();
  expect(controller.describeActionsAt("f1/field")).toHaveLength(1);
  controller.dispose();
  expect(controller.describeActionsAt("f1/field")).toEqual([]);
});

it("preserves seeded Choice flags before selection and after reset", () => {
  const { controller, agent } = setup([
    { id: "c1", c: "Choice", options: [{ title: "Standard" }, { title: "VIP", on: true }] },
  ]);
  const selected = () =>
    ["c1/r1", "c1/r2"].map((at) => controller.describeActionsAt(at)[0]?.options?.[0]?.selected);
  expect(selected()).toEqual([false, true]);
  expect(agent.act({ address: "c1/r1", action: "select", value: 0 }).ok).toBe(true);
  expect(selected()).toEqual([true, false]);
  agent.reset();
  expect(selected()).toEqual([false, true]);
  controller.dispose();
});

it("round-trips picker payloads when a value collides with another visible label", () => {
  const { controller, agent } = setup([
    {
      id: "q1",
      c: "ModQueue",
      rules: ["Spam", "a:Spam"],
      items: [
        {
          id: "a",
          kind: "join",
          author: "Applicant",
          summary: "Join request",
          submitted_at: "2026-11-29T00:00:00Z",
          status: "pending",
        },
      ],
    },
  ]);
  const target = "q1/r1/reason";
  const choices = controller.describeActionsAt(target)[0]!.options!;
  expect(choices.map(({ label }) => label)).toEqual(["Spam", "a:Spam"]);
  for (const choice of choices) {
    expect(agent.act({ address: target, action: "select", value: choice.value }).ok).toBe(true);
    expect(controller.describeActionsAt(target)[0]?.options?.filter(({ selected }) => selected)).toEqual([
      { ...choice, selected: true },
    ]);
  }
  controller.dispose();
});
