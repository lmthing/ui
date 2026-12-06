import {
  currencies,
  moneyLine,
  numberLine,
  pluralForm,
  type AppCurrency,
  type Currency,
  type StateName,
} from "../../../catalog";
import { commerceWordsFor, type CommerceWords } from "../lang";

/** Only a valid, nonempty host basket has a visible summary. */
export function basketSummary(records: readonly unknown[] | undefined) {
  const record = records?.[0];
  if (
    records?.length !== 1 ||
    !record ||
    typeof record !== "object" ||
    !("count" in record) ||
    !("total" in record)
  )
    return;
  const { count, total } = record;
  if (typeof count !== "number" || !Number.isSafeInteger(count) || count < 1) return;
  if (typeof total !== "number" || !Number.isFinite(total) || total < 0) return;
  const currency = "currency" in record ? record.currency : undefined;
  if (currency !== undefined && !currencies.includes(currency as Currency)) return;
  return { count, total, currency: currency as Currency | undefined };
}

export function cartBarLines(
  records: readonly unknown[] | undefined,
  lang: string | undefined,
  words: CommerceWords["cartBar"],
  appCurrency?: AppCurrency,
) {
  const summary = basketSummary(records);
  if (!summary) return;
  const { count, total, currency } = summary;
  return {
    label: words.view,
    count: words.count(numberLine(count, lang), pluralForm(count, lang) === "one"),
    // The basket's own currency wins; otherwise the app's.
    total: moneyLine(total, currency ?? appCurrency, undefined, lang),
  };
}

export function cartBarReading(
  state: StateName,
  records: readonly unknown[] | undefined,
  lang?: string,
  currency?: AppCurrency,
) {
  const lines = state === "filled" && cartBarLines(records, lang, commerceWordsFor(lang).cartBar, currency);
  return lines ? [lines.label, lines.count, lines.total] : [];
}
