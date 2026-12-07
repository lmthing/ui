import type { PackModel } from "../../catalog";

/** Books' data model: a cash-basis ledger for a small bicycle repair shop. */
export const model = {
  pack: "books",
  roles: {
    bookkeeper: { name: "Bookkeeper", purpose: "Reviews cash movements and exports a copy of the ledger." },
  },
  types: {
    period: {
      name: "Ledger period",
      plural: "Ledger periods",
      title: "name",
      count: 1,
      fields: {
        name: {
          kind: "text",
          label: "Period",
          required: true,
          max: 24,
          names: "words",
          sample: { pool: ["Recent cash movements"] },
        },
        from: { kind: "date", label: "From", required: true, sample: { days: [-30, -30] } },
        to: { kind: "date", label: "To", required: true, sample: { days: [30, 30], after: "from" } },
      },
    },
    movement: {
      name: "Cash movement",
      plural: "Cash movements",
      title: "payee",
      count: 4,
      fields: {
        period: { kind: "ref", label: "Period", required: true, entity: "period" },
        account: {
          kind: "text",
          label: "Account code",
          required: true,
          max: 24,
          names: "code",
          sample: { pool: ["shop_current", "shop_current", "shop_current", "cash_till"], with: "payee" },
        },
        payee: {
          kind: "text",
          label: "Payee or source",
          required: true,
          max: 32,
          names: "words",
          sample: { pool: ["Riverside Cycles", "Parkside Couriers", "Harbour Workshop", "Walk-in repair"] },
        },
        date: {
          kind: "date",
          label: "Booked on",
          required: true,
          sample: { days: [-18, -2], values: [-18, -11, -7, -2], with: "payee" },
        },
        direction: {
          kind: "enum",
          label: "Direction",
          required: true,
          values: [
            { value: "in", label: "Money in" },
            { value: "out", label: "Money out" },
          ],
          final: [],
          sample: { pool: ["out", "in", "out", "in"] },
        },
        category: {
          kind: "text",
          label: "Category code",
          required: true,
          max: 24,
          names: "code",
          sample: { pool: ["spare_parts", "fleet_servicing", "workshop_rent", "repairs"], with: "payee" },
        },
        net: {
          kind: "money",
          label: "Net amount",
          required: true,
          min: 1,
          max: 10000000,
          sample: { min: 3500, max: 58000, values: [8650, 58000, 42000, 3500], with: "payee" },
        },
      },
    },
  },
  jobs: {},
  uses: [
    {
      component: "Ledger",
      roles: ["bookkeeper"],
      shows: "one",
      type: "period",
      props: {
        from: "from",
        to: "to",
        entries: {
          rows: "movement",
          via: "period",
          order: "date",
          cells: {
            entry_ref: { id: true },
            date: "date",
            payee: "payee",
            account_ref: "account",
            category_ref: "category",
            direction: "direction",
            net: "net",
            goto: { goto: "movement" },
          },
        },
      },
      actions: {
        "root.press": { open: true },
        "export.press": { local: "hands a copy to the phone's share sheet without changing the ledger" },
      },
    },
  ],
  leaves: {
    Expenses:
      "Without host books_expense_rules there are no receipt totals, deductible costs or recoverable VAT. Editable receipt lines also need books_expense_choices keyed by receipt and line.",
    ProfitLoss:
      "The statement and its comparison need period aggregates of host books_ledger_entries, classified by books_profit_rules; there are no props for statement rows or totals.",
    VatReturn:
      "Box values, source counts and the Save gate come from validated host books_vat_snapshots; the props only identify a scheme and period.",
    Payroll:
      "Gross, deductions, net pay and lifecycle controls need host books_payroll_rules and frozen books_payroll_runs. Payee props cannot supply a calculated or finalized run.",
  },
} satisfies PackModel;
