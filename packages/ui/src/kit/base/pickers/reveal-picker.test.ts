import { expect, it } from "vitest";
import { pickerRevealDelta } from "./reveal-picker";

it("scrolls a picker that opened below the fold up until its bottom shows", () => {
  expect(pickerRevealDelta({ top: 500, bottom: 820 }, { top: 100, bottom: 700 })).toBe(120);
});

it("leaves a picker that already shows alone", () => {
  expect(pickerRevealDelta({ top: 200, bottom: 600 }, { top: 100, bottom: 700 })).toBe(0);
});

it("shows the top of a picker taller than the scroller", () => {
  expect(pickerRevealDelta({ top: 500, bottom: 1300 }, { top: 100, bottom: 700 })).toBe(400);
});

it("converts screen pixels into the scaled scroller's own", () => {
  expect(pickerRevealDelta({ top: 500, bottom: 820 }, { top: 100, bottom: 700 }, 0.5)).toBe(240);
});
