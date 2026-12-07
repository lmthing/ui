export { pack } from "./pack";
export * from "./components";
export * from "./archetypes";

export { model } from "./model";

export const example = `{"id":"h1","c":"Header","title":"Nest","sub":"Education portfolio"}
{"id":"a1","c":"Amount","emphasis":"hero","label":"Portfolio value","value":1100}
{"id":"h2","c":"Holdings","portfolioId":"education","asOf":"2026-01-01T00:00:00Z","positions":[{"asset_id":"global_fund","name":"Global Equity Fund","symbol":"GEF","class":"fund","units":0,"unit_cost":0,"price":90,"quoted_at":"2026-03-01T16:00:00Z","goto":"global_fund"}]}
{"id":"b1","c":"Bars","style":"share","title":"Allocation","points":[{"label":"Fund","value":900},{"label":"Cash","value":200}]}
{"id":"p1","c":"Performance","portfolioId":"education","title":"Value and contributions","samples":[{"at":"2026-01-01T00:00:00Z","quotes":[]},{"at":"2026-03-01T16:00:00Z","quotes":[{"assetId":"global_fund","price":90}]},{"at":"2026-03-10T16:00:00Z","quotes":[{"assetId":"global_fund","price":90}]}]}
{"id":"d1","c":"Dividends","portfolioId":"education","distributions":[{"id":"mar_distribution","assetId":"global_fund","entitledAt":"2026-03-01T00:00:00Z","payOn":"2026-03-10","perUnit":1,"withheld":2,"receivedAt":"2026-03-10T09:00:00Z"}]}
{"id":"i1","c":"InvestmentActivity","portfolioId":"education","since":"2026-01-01T00:00:00Z","openingCash":0,"openingContributed":0,"entries":[{"id":"first_deposit","at":"2026-01-02T09:00:00Z","kind":"deposit","amount":1000},{"id":"first_buy","at":"2026-01-02T10:00:00Z","kind":"buy","asset_id":"global_fund","units":10,"unit_price":80}],"goto":"record_trade"}
{"id":"w1","c":"Watchlist","detail":"full","items":[{"asset_id":"income_fund","name":"Income Fund","symbol":"IFD","price":55,"quoted_at":"2026-03-01T16:00:00Z","target":50,"direction":"at_or_below"}]}
{"id":"r1","c":"Progress","style":"ring","bars":[{"value":1108,"of":5000,"label":"Education"}]}
{"id":"a2","c":"Amount","label":"Funded amount","value":1108}
{"id":"p2","c":"Progress","bars":[{"value":1108,"of":5000,"label":"Education"},{"value":600,"of":900,"label":"Travel"}]}
`;
