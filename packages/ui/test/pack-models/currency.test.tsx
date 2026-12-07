// Every placement in the packs' data models, drawn from the model's sample records with the app currency set to EUR
// on the host's controller, must draw no "$". A placement counts as money-showing when the same input drawn with no
// currency (the dollar default) shows "$"; the list of those is pinned, so a price that stops showing is seen too.
import { describe, expect, it } from "vitest";
import {
  bindProps,
  components,
  packModels,
  packOf,
  sampleRecords,
  type ComponentName,
  type Definition,
  type PackModel,
} from "@lmthing/ui/catalog";
import { renderExample, renderInstance } from "../render";
import { modelToday } from "./model-today";

const models = Object.values(packModels) as PackModel[];
const defs = components as unknown as Record<string, Definition>;
const theme = { preset: "calm", accent: "moss", mode: "light", density: "comfortable" } as const;

/** What a person sees or hears: text between tags and the labels a screen reader speaks. */
export function shownText(html: string) {
  const bare = html.replace(/<style[^>]*>[\s\S]*?<\/style>/g, "");
  const labels = Array.from(bare.matchAll(/(?:aria-label|title|alt)="([^"]*)"/g), (match) => match[1]);
  return [bare.replace(/<[^>]*>/g, " "), ...labels].join(" ");
}

function draw(model: PackModel, i: number, currency?: "EUR") {
  const use = model.uses[i]!;
  const input = bindProps(model, sampleRecords(model, modelToday), use);
  defs[use.component]!.props.parse(input);
  return shownText(
    renderInstance(use.component as ComponentName, input, "filled", theme, currency ? { currency } : {}),
  );
}

const moneyShowing = [
  "booking ServiceMenu",
  "booking Appointment",
  "books Ledger",
  "commerce ProductGrid",
  "commerce Product",
  "commerce Cart",
  "commerce OrderSummary",
  "commerce SavedList",
  "community Dues",
  "customers ClientHistory",
  "customers Invoice",
  "customers PaymentStatus",
  "customers SavedItems",
  "customers FollowUpQueue",
  "events Registry",
  "events Vendors",
  "invest Holdings",
  "invest Watchlist",
  "invest InvestmentActivity",
  "hiring Offer",
  "inventory Lease",
  "inventory Listing",
  "inventory Wishlist",
  "inventory Warranties",
  "money AccountCard",
  "money Transactions",
  "money Bills",
  "money Split",
  "money Loan",
  "money Payoff",
  "money PriceChart",
  "paperwork Receipts",
  "property Units",
  "property LeaseRenewal",
  "property RentRoll",
  "property RentalApplication",
  "places StationRates",
  "team Approval",
  "team OpenShift",
  "team PayStub",
];

describe("pack models in the app currency", () => {
  const placements = models.flatMap((model) =>
    model.uses.map((use, i) => [model, use.component, i] as const),
  );

  it.each(placements.map(([model, component, i]) => [`${model.pack} ${component} #${i}`, model, i] as const))(
    "%s draws no $ in a EUR app",
    (_, model, i) => {
      const text = draw(model, i, "EUR");
      expect(text.match(/.{0,30}\$.{0,30}/g) ?? []).toEqual([]);
    },
  );

  it("knows which placements show money", () => {
    const shown = placements
      .filter(([model, , i]) => draw(model, i).includes("$"))
      .map(([model, component]) => `${model.pack} ${component}`);
    expect([...new Set(shown)].sort()).toEqual([...moneyShowing].sort());
    for (const [model, component, i] of placements) {
      if (moneyShowing.includes(`${model.pack} ${component}`)) expect(draw(model, i, "EUR")).toContain("€");
    }
    // Every placement of every pack is drawn twice here; 27 packs do not fit the default five seconds.
  }, 60_000);
});

// Components a model leaves out (CartBar, Table, ...), money a model does not place (a reward balance, a work
// order's cost) and the packs with no model yet still meet a EUR app: every example of every pack component.
const packComponents = Object.keys(defs).filter((id) => (packOf as Record<string, string>)[id] !== undefined);

describe("pack components' own examples in the app currency", () => {
  it.each(packComponents)("%s draws no $ in a EUR app", (id) => {
    const drawn = defs[id]!.examples.flatMap(
      (example) =>
        shownText(
          renderExample(id as ComponentName, example, "filled", theme, { currency: "EUR" }).html,
        ).match(/.{0,30}\$.{0,30}/g) ?? [],
    );
    expect(drawn).toEqual([]);
  });
});
