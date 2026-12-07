import { expect, it, vi } from "vitest";
import { createDisabledParts, registerPart } from ".";

it("cleans up only its own address, even when called twice", () => {
  const other = Symbol("other");
  const parts = new Map([["other", other]]);
  const remove = registerPart(parts, "part");

  expect(parts.has("part")).toBe(true);
  remove();
  remove();
  expect(parts).toEqual(new Map([["other", other]]));
});

it("keeps a replacement when the stale registration cleans up", () => {
  const parts = new Map<string, symbol>();
  const removeFirst = registerPart(parts, "part");
  const first = parts.get("part");
  const removeSecond = registerPart(parts, "part");
  const second = parts.get("part");

  expect(second).toBeDefined();
  expect(second).not.toBe(first);
  removeFirst();
  expect(parts.get("part")).toBe(second);
  removeSecond();
  expect(parts.has("part")).toBe(false);
});

it("keeps a part disabled until the last owner releases it and reports only effective changes", () => {
  const registry = createDisabledParts();
  const listener = vi.fn();
  const stop = registry.subscribe(listener);
  const host = registry.register("cell");
  const loading = registry.register("cell");
  expect(listener).toHaveBeenCalledTimes(1);
  loading();
  loading();
  expect(registry.parts.has("cell")).toBe(true);
  expect(listener).toHaveBeenCalledTimes(1);
  host();
  expect(registry.parts.has("cell")).toBe(false);
  expect(listener).toHaveBeenCalledTimes(2);
  stop();
  registry.register("cell")();
  expect(listener).toHaveBeenCalledTimes(2);
});

it("gives a disabled row's reason to the first part of the row that has it, and drops it with the part", () => {
  const registry = createDisabledParts();
  const returned = registry.register("loans/r2/returned", "Available when the loan is Lent");
  const remind = registry.register("loans/r2/remind", "Available when the loan is Lent");
  registry.register("loans/r3/remind", "Available when the loan is Lent");
  expect(registry.reasonAt("loans/r2/returned")).toBe("Available when the loan is Lent");
  expect(registry.reasonAt("loans/r2/remind")).toBeUndefined();
  expect(registry.reasonAt("loans/r3/remind")).toBe("Available when the loan is Lent");
  returned();
  expect(registry.reasonAt("loans/r2/remind")).toBe("Available when the loan is Lent");
  remind();
  expect(registry.reasonAt("loans/r2/remind")).toBeUndefined();
});
