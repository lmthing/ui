import { describe, expect, it } from "vitest";
import { bindProps, packModels, sampleRecords, shiftDay, type ComponentUse } from "@lmthing/ui/catalog";
import { modelToday } from "./model-today";

const model = packModels.property;
const uses: readonly ComponentUse[] = model.uses;

describe("property model relationships", () => {
  it("ties the move-out and renewal to their own tenancies across a month boundary", () => {
    for (const today of [modelToday, "2026-12-01"]) {
      const fixture = sampleRecords(model, today);
      const bind = (component: string) =>
        bindProps(
          model,
          fixture,
          uses.find((use) => use.component === component)!,
        );
      const { on, lets } = bind("Units") as {
        on: string;
        lets: { unit_ref: string; occupant: string; start: string; end: string; rent: number }[];
      };
      const moveOut = bind("Inspections");
      const offer = bind("LeaseRenewal");
      const ended = lets.find(({ unit_ref }) => unit_ref === moveOut.unitRef)!;
      const current = lets.find(({ unit_ref }) => unit_ref === offer.unitRef)!;

      expect(on).toBe(today);
      expect(ended.end).toBe(shiftDay(today, -3));
      expect(moveOut.date).toBe(ended.end);
      expect(ended.unit_ref).not.toBe(current.unit_ref);
      expect(offer.tenant).toBe(current.occupant);
      expect(offer.currentRent).toBe(current.rent);
      expect(current.start < on && on < String(offer.deadline) && String(offer.deadline) < current.end).toBe(
        true,
      );
    }
  });
});
