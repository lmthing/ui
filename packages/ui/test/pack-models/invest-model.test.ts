import { describe, expect, it } from "vitest";
import { bindProps, packModels, sampleRecords, type ComponentUse } from "@lmthing/ui/catalog";
import { modelToday } from "./model-today";

const model = packModels.invest;
const uses: readonly ComponentUse[] = model.uses;
const fixture = sampleRecords(model, modelToday);
const bind = (component: string) =>
  bindProps(
    model,
    fixture,
    uses.find((use) => use.component === component)!,
  );

type Quote = { assetId: string; name: string; symbol: string; price: number; quotedAt: string };
type Position = Quote & { units: number; unitCost: number };

describe("invest model relationships", () => {
  it("shows the same stored quote for a watched holding and keeps unowned assets on the watchlist", () => {
    const { asOf, positions } = bind("Holdings") as { asOf: string; positions: Position[] };
    const { items } = bind("Watchlist") as { items: Quote[] };
    const { name, symbol, price, quotedAt } = items.find(({ assetId }) => assetId === positions[0]!.assetId)!;

    expect(positions[0]).toMatchObject({ name, symbol, price, quotedAt });
    expect(positions.every(({ quotedAt }) => quotedAt < asOf)).toBe(true);
    expect(
      items.filter(({ assetId }) => !positions.some((position) => position.assetId === assetId)),
    ).toHaveLength(2);
  });

  it("has a funded purchase matching the cost and units of each position", () => {
    const { positions } = bind("Holdings") as { positions: Position[] };
    const { entries, openingCash } = bind("InvestmentActivity") as {
      openingCash: number;
      entries: { kind: string; assetId?: string; units?: number; unitPrice?: number; amount?: number }[];
    };
    expect(entries.map(({ kind }) => kind)).toEqual(["deposit", "buy", "buy", "fee"]);
    for (const { assetId, units, unitCost } of positions) {
      expect(entries.find((row) => row.assetId === assetId)).toMatchObject({
        kind: "buy",
        units,
        unitPrice: unitCost,
      });
    }

    const funded = openingCash + entries[0]!.amount!;
    const spent = positions.reduce(
      (total, { units, unitCost }) => total + units * unitCost,
      entries[3]!.amount!,
    );
    expect(funded - spent).toBeCloseTo(1138, 2);
  });
});
