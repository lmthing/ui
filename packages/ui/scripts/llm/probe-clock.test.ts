import { afterEach, expect, it } from "vitest";
import { probeClock } from "./llm.config";
import { pinProbeClock } from "./probe-clock";

let restore: (() => void) | undefined;
afterEach(() => restore?.());

it("pins now to the configured probe date and restores the real clock", () => {
  const real = Date;
  restore = pinProbeClock();
  expect(new Date().toISOString()).toBe(probeClock);
  expect(Date.now()).toBe(Date.parse(probeClock));
  expect(typeof Date()).toBe("string");
  expect(new Date() instanceof real).toBe(true);
  restore();
  restore = undefined;
  expect(Date).toBe(real);
});

it("leaves dates built from explicit values alone", () => {
  restore = pinProbeClock("2030-01-02T12:00:00.000Z");
  expect(new Date("2026-11-01").toISOString()).toBe("2026-11-01T00:00:00.000Z");
  expect(new Date(2026, 0, 31).getMonth()).toBe(0);
  expect(Date.UTC(2026, 0, 1)).toBe(Date.parse("2026-01-01T00:00:00.000Z"));
  expect(new Date().getUTCFullYear()).toBe(2030);
});

it("refuses a value that is not a date", () => {
  expect(() => pinProbeClock("not a date")).toThrow(/probeClock/);
});
