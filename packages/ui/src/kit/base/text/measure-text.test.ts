import { expect, it } from "vitest";
import { minTwoLineWidth } from "./measure-text";

const measure = (line: string) => line.length;

it("reserves the longest whole word even for a single-word action", () => {
  expect(minTwoLineWidth("Uncharacteristically", measure)).toBe(20);
  expect(minTwoLineWidth("Awaiting\u00a0arrival", measure)).toBe(16);
});

it("finds a two-line break without splitting any word", () => {
  expect(minTwoLineWidth("Confirm arrival and update queue", measure)).toBe(16);
  expect(minTwoLineWidth("Arrival confirmed · queue updated", measure)).toBe(17);
});
