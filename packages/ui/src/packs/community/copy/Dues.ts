import * as c from "../../../catalog";
import { communityWordsFor } from "../lang";

export const duesCadences = ["annual", "monthly", "one_off"] as const;
type Cadence = (typeof duesCadences)[number];
type Assessment = {
  id: string;
  member_id: string;
  amount: number;
  due: string;
  waived?: boolean | undefined;
  household_id?: string | undefined;
};
type Receipt = {
  id: string;
  assessment_id: string;
  amount: number;
  date: string;
  method: "cash" | "transfer" | "card";
  voided: boolean;
};
type Balance = { paid: number; outstanding: number; credit: number };
type Status = "paid" | "partial" | "unpaid" | "overdue" | "waived";
export type DuesRow = { id: string; entryId: string; visible: boolean } & (
  | (Omit<Assessment, "id"> &
      Balance & {
        kind: "assessment";
        status: Status;
        can_record: boolean;
        can_remind: boolean;
        can_pay: boolean;
      })
  | (Omit<Receipt, "id"> & { kind: "receipt"; member_id: string; household_id?: string | undefined })
) & { readOnly?: boolean };
type Ledger = {
  assessments: Assessment[];
  receipts: Receipt[];
  entries: DuesRow[];
  style: "ledger" | "member";
  readOnly?: boolean;
  cadence?: Cadence;
};
type Host = {
  today: string;
  member_id?: string;
  treasurer: boolean;
  reminders?: boolean;
  payments?: boolean;
};

const clean = (amount: number) => Number(amount.toPrecision(15));

function balances({ assessments, receipts }: Pick<Ledger, "assessments" | "receipts">) {
  const payments = new Map<string, number>();
  for (const row of receipts) {
    if (!row.voided)
      payments.set(row.assessment_id, clean((payments.get(row.assessment_id) ?? 0) + row.amount));
  }
  return new Map(
    assessments.map(({ id, amount, waived }) => {
      const paid = payments.get(id) ?? 0;
      const delta = clean((waived ? 0 : amount) - paid);
      return [id, { paid, outstanding: Math.max(0, delta), credit: Math.max(0, -delta) }] as const;
    }),
  );
}

/** Default to the local ledger without any attached services. Real hosts bind the actor and capabilities. */
export function duesProjection(hostFor?: (instance: string) => Host | undefined) {
  return (input: c.Values, instance: string): c.Values => {
    const ledger = input as Ledger;
    const host = hostFor?.(instance);
    const treasurer = hostFor ? host?.treasurer === true : true;
    const byAssessment = balances(ledger);
    const assessments = new Map(ledger.assessments.map((row) => [row.id, row]));
    const visible = (member_id: string) =>
      ledger.style === "ledger" ? treasurer : !hostFor || host?.member_id === member_id;
    const entries = ledger.entries.map((row): DuesRow => {
      if (row.kind === "receipt") {
        const { member_id, household_id } = assessments.get(row.assessment_id)!;
        return { ...row, member_id, household_id, visible: visible(member_id), readOnly: ledger.readOnly === true };
      }
      const balance = byAssessment.get(row.entryId)!;
      const { outstanding, paid } = balance;
      const status = row.waived
        ? "waived"
        : !outstanding
          ? "paid"
          : host?.today && row.due < host.today
            ? "overdue"
            : paid
              ? "partial"
              : "unpaid";
      return {
        ...row,
        ...balance,
        status,
        visible: visible(row.member_id),
        readOnly: ledger.readOnly === true,
        can_record: !row.waived,
        can_remind: Boolean(host?.reminders && outstanding),
        can_pay: Boolean(host?.payments && host.member_id === row.member_id && outstanding),
      };
    });
    return { entries, treasurer };
  };
}

export function ledgerTotals(entries: readonly DuesRow[]) {
  return entries.reduce(
    (totals, row) =>
      row.kind !== "assessment" || !row.visible
        ? totals
        : {
            assessed: clean(totals.assessed + (row.waived ? 0 : row.amount)),
            collected: clean(totals.collected + row.paid),
            outstanding: clean(totals.outstanding + row.outstanding),
          },
    { assessed: 0, collected: 0, outstanding: 0 },
  );
}

/** A sum in the app's currency when the host has one. */
export const duesMoney = (amount: number, lang?: string, currency?: c.AppCurrency) =>
  c.moneyLine(amount, currency, undefined, lang);

const refLabel = (ref: string, lang?: string) =>
  ref.charAt(0).toLocaleUpperCase(c.localeOf(lang)) + ref.slice(1).replaceAll("_", " ");

export function duesGroups(rows: readonly DuesRow[], lang?: string) {
  const groups = new Map<string | undefined, DuesRow[]>();
  for (const row of rows) {
    const group = groups.get(row.household_id);
    if (group) group.push(row);
    else groups.set(row.household_id, [row]);
  }
  const w = communityWordsFor(lang).dues;
  return [...groups].map(([id, entries]) => ({
    entries,
    heading: id ? w.household(refLabel(id, lang)) : groups.size > 1 ? w.ungrouped : undefined,
  }));
}

export function duesRowCopy(row: DuesRow, ledger: boolean, lang?: string, currency?: c.AppCurrency) {
  const w = communityWordsFor(lang).dues;
  const money = (amount: number) => duesMoney(amount, lang, currency);
  const name = refLabel(row.member_id, lang);
  const title = row.kind === "assessment" ? name : w.receipt(name, refLabel(row.entryId, lang));
  const fields: [string, string][][] =
    row.kind === "assessment"
      ? [
          [["due", w.due(c.appointmentDate(row.due, lang))]],
          [
            ["paid", w.paid(money(row.paid))],
            ["outstanding", w.balance(money(row.outstanding))],
          ],
          ...(row.credit > 0 ? [[["credit", w.credit(money(row.credit))] as [string, string]]] : []),
        ]
      : [
          [
            ["method", w.method[row.method]],
            ["date", c.appointmentDate(row.date, lang)],
          ],
        ];
  const controls =
    row.readOnly ? [] : row.kind === "assessment"
      ? ([
          ledger && !row.waived && "record",
          ledger && row.can_remind && "remind",
          !ledger && row.can_pay && "pay",
        ] as const)
      : ([ledger && !row.voided && "void"] as const);
  const badge = row.kind === "assessment" ? w.status[row.status] : row.voided ? w.voided : undefined;
  return { title, fields, controls, badge, amount: money(row.amount) };
}

export function duesReading(
  input: unknown,
  state: c.StateName,
  lang?: string,
  _data?: unknown,
  currency?: c.AppCurrency,
): string[] {
  if (state !== "filled") return [];
  const { entries, style, cadence } = input as Ledger;
  const w = communityWordsFor(lang).dues;
  const money = (amount: number) => duesMoney(amount, lang, currency);
  const totals = ledgerTotals(entries);
  return [
    ...(cadence ? [w.cadence[cadence]] : []),
    ...(["assessed", "collected", "outstanding"] as const).map((key) => `${w[key]} ${money(totals[key])}`),
    ...duesGroups(
      entries.filter((row) => row.visible),
      lang,
    ).flatMap(({ entries, heading }) => [
      ...(heading ? [heading] : []),
      ...entries.map((row) => {
        const { title, fields, amount, badge, controls } = duesRowCopy(
          row,
          style === "ledger",
          lang,
          currency,
        );
        return `${row.id}: ${[
          title,
          amount,
          ...fields.flat().map(([, text]) => text),
          badge,
          ...controls.map((key) => key && w[key]),
        ]
          .filter(Boolean)
          .join(w.separator)}`;
      }),
    ]),
  ];
}
