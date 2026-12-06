import {
  appointmentDate,
  currencies,
  defaultCurrency,
  moneyLine,
  percentageLine,
  type AppCurrency,
  type Currency,
  type DeviceData,
} from "../../../catalog";
import { paperworkWordsFor } from "../lang";

type Receipt = {
  date: string;
  amount: number;
  allocation?: number | undefined;
  category?: string | undefined;
  file?: string | undefined;
  tags: readonly string[];
};
type Line = { part: string; line: string };

/** The currency the host's records carry, else the app's, else the default. */
export function receiptCurrency(data?: DeviceData, app?: AppCurrency): AppCurrency {
  const code = data?.currency?.[0];
  return currencies.find((currency: Currency) => currency === code) ?? app ?? defaultCurrency;
}

export function receiptDetails(row: Receipt, currency: AppCurrency, lang?: string, reading = false): Line[] {
  const words = paperworkWordsFor(lang).receipts;
  const money = (amount: number) => moneyLine(amount, currency, undefined, lang);
  const lines: Line[] = [
    { part: "amount", line: money(row.amount) },
    { part: "date", line: appointmentDate(row.date, lang) },
  ];
  const joined = reading ? words.separator.trimStart() : "";
  if (row.category) lines.push({ part: "category", line: `${joined}${row.category}` });
  if (row.allocation !== undefined) {
    const share = row.amount * (row.allocation / 100);
    lines.push({ part: "allocation", line: words.allocation(percentageLine(row.allocation, lang)) });
    lines.push({ part: "allocated_amount", line: `${joined}${money(share)}` });
  }
  if (row.file) {
    lines.push({ part: "file", line: words.attached });
    if (reading) lines.push({ part: "file", line: words.privateFile });
  }
  if (row.tags.length) lines.push({ part: "tags", line: row.tags.join(words.separator) });
  return lines;
}
