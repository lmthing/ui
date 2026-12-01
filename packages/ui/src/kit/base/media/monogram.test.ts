import { expect, it } from "vitest";
import { monogramOf } from "./monogram";

it("uses one initial for a single word and first and last for a name", () => {
  expect(monogramOf("Buddy")?.initials).toBe("B");
  expect(monogramOf("Avery S. Morgan")?.initials).toBe("AM");
  expect(monogramOf("E\u0301dith Dupont")?.initials).toBe("ÉD");
  expect(monogramOf("...")).toBeUndefined();
});

it("uses the whole normalized name, not its first initial, for the tint", () => {
  expect(monogramOf("  Avery   Morgan ")).toEqual(monogramOf("avery morgan"));
  expect(monogramOf("Avery Morgan")?.tint).not.toEqual(monogramOf("Avery Patel")?.tint);
});
