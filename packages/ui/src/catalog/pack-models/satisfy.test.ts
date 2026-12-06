import { expect, it } from "vitest";
import { misfits } from "./satisfy";

const says = "test";

it("refuses a person's name for a thing and an optional field for a required input", () => {
  expect(
    misfits(
      { name: "title", required: true, kind: "text", max: 20 },
      { kind: "text", required: true, names: "person", maxLength: 5, says },
    ),
  ).toEqual(["names a thing, the field holds people"]);
  expect(
    misfits(
      { name: "who", required: true, kind: "text", max: 20, subject: "person" },
      { kind: "text", required: false, names: "person", maxLength: 5, says },
    ),
  ).toEqual(["required, but the field may be empty"]);
});

it("refuses values outside a choice and a fixed fact, and accepts a fitting range", () => {
  expect(
    misfits(
      { name: "s", required: true, kind: "enum", values: ["a"] },
      { kind: "enum", required: true, values: ["a", "b"], says },
    ),
  ).toHaveLength(1);
  expect(
    misfits(
      { name: "n", required: true, kind: "integer", min: 1, max: 9 },
      { kind: "integer", required: true, min: 1, max: 9, says },
    ),
  ).toEqual([]);
  expect(
    misfits(
      { name: "n", required: true, kind: "integer", min: 1 },
      { kind: "integer", required: true, fixed: true, min: 3, max: 3, says },
    ),
  ).toEqual(["a fact may not be fixed"]);
});
