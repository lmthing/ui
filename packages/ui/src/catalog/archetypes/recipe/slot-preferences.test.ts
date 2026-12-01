import {
  components,
  createRegistry,
  signatureDetail,
  signatureHomes,
  slotSemantics,
  type Definition,
} from "@lmthing/ui/catalog";
import { expect, it } from "vitest";
import type { SlotPreference } from "./slot-preferences";

it("names only ready, writable components and variants declared by those components", () => {
  const registry = createRegistry();
  for (const recipe of [...Object.values(signatureHomes), signatureDetail])
    for (const preferences of Object.values(recipe))
      for (const { c, variants } of preferences as readonly SlotPreference[]) {
        const definition: Definition | undefined = registry.get(c as keyof typeof components);
        expect(definition?.meta.id, c).toBe(c);
        expect(definition?.meta).not.toMatchObject({ codeOwned: true });
        const declared: Readonly<Record<string, readonly string[]>> = definition?.meta.variants ?? {};
        for (const [axis, value] of Object.entries(variants ?? {}))
          expect(declared[axis], `${c}.${axis}`).toContain(value);
      }
});

it("distinguishes the semantic inputs and the date and photo action contracts", () => {
  expect(slotSemantics.Progress.positiveTarget).toBe(true);
  expect(slotSemantics.Streak.dayFlags).toBe(7);
  expect(slotSemantics.Sparkline).toMatchObject({ min: 3, max: 12 });
  const calendar = components.Calendar.meta;
  expect(slotSemantics.Calendar.subject).toBe("date");
  expect(calendar.select.value).toEqual({ field: "day" });
  expect(calendar.actions.items.root).toEqual([slotSemantics.Calendar.action]);

  const { min, max, recordAction, identityPart } = slotSemantics.Gallery;
  const gallery = components.Gallery;
  const row = { photo: "lib:fern", caption: "Fern", goto: "fern" };
  for (const count of [0, min - 1, min, max, max + 1])
    expect(gallery.props.safeParse({ photos: Array.from({ length: count }, () => row) }).success).toBe(
      count >= min && count <= max,
    );
  expect(gallery.meta.actions.items[recordAction.part]).toEqual([recordAction.action]);
  expect(gallery.props.parse({ photos: [row, { ...row, goto: undefined }] }).photos).toMatchObject([
    { linked: true },
    { linked: false },
  ]);
  expect(gallery.meta.viewVisible({ photos: [row, row] }, () => undefined)).toBe(false);
  expect(
    gallery.props.parse({ photos: [row, row], detail: "brief" }).photos[0]?.[identityPart],
  ).toBeUndefined();
});
