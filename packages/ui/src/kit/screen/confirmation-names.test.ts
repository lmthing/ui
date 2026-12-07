import { expect, it } from "vitest";
import { confirmationNames } from "./confirmation-names";

const labels = new Map([
  ["home/l1/r2/returned", "Mark returned"],
  ["home/l1/r2/root", "Tent pegs"],
  ["home/b1/root", "Delete"],
]);
const controller = { partLabel: (address: string) => labels.get(address) };

it("titles a row action's confirmation with the action and the row, never only Confirm", () => {
  expect(
    confirmationNames(controller, { message: "Confirm", source: "home/l1/r2/returned" }, "Confirm"),
  ).toEqual({ title: "Mark returned: Tent pegs", action: "Mark returned" });
});

it("titles a lone action with its own label", () => {
  expect(confirmationNames(controller, { message: "Confirm", source: "home/b1/root" }, "Confirm")).toEqual({
    title: "Delete",
    action: "Delete",
  });
});

it("keeps a component's own question and button", () => {
  expect(
    confirmationNames(
      controller,
      { message: "Skip Ibuprofen at 8 AM?", label: "Skip dose", source: "home/l1/r2/returned" },
      "Confirm",
    ),
  ).toEqual({ title: "Skip Ibuprofen at 8 AM?", action: "Skip dose" });
});
