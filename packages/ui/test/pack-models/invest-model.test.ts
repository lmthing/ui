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

type Quote = { asset_id: string; name: string; symbol: string; price: number; quoted_at: string };
type Position = Quote & { units: number; unit_cost: number };

describe("invest model relationships", () => {
  it("shows the same stored quote for a watched holding and keeps unowned assets on the watchlist", () => {
    const { asOf, positions } = bind("Holdings") as { asOf: string; positions: Position[] };
    const { items } = bind("Watchlist") as { items: Quote[] };
    const { name, symbol, price, quoted_at } = items.find(({ asset_id }) => asset_id === positions[0]!.asset_id)!;

    expect(positions[0]).toMatchObject({ name, symbol, price, quoted_at });
    expect(positions.every(({ quoted_at }) => quoted_at < asOf)).toBe(true);
    expect(
      items.filter(({ asset_id }) => !positions.some((position) => position.asset_id === asset_id)),
    ).toHaveLength(2);
  });

  it("has a funded purchase matching the cost and units of each position", () => {
    const { positions } = bind("Holdings") as { positions: Position[] };
    const { entries, openingCash } = bind("InvestmentActivity") as {
      openingCash: number;
      entries: { kind: string; asset_id?: string; units?: number; unit_price?: number; amount?: number }[];
    };
    expect(entries.map(({ kind }) => kind)).toEqual(["deposit", "buy", "buy", "fee"]);
    for (const { asset_id, units, unit_cost } of positions) {
      expect(entries.find((row) => row.asset_id === asset_id)).toMatchObject({
        kind: "buy",
        units,
        unit_price: unit_cost,
      });
    }

    const funded = openingCash + entries[0]!.amount!;
    const spent = positions.reduce(
      (total, { units, unit_cost }) => total + units * unit_cost,
      entries[3]!.amount!,
    );
    expect(funded - spent).toBeCloseTo(1138, 2);
  });
});
