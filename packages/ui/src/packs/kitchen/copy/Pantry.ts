import { appointmentDate } from "../../../catalog";

import { kitchenWordsFor } from "../lang";

export const { pantryLabels } = kitchenWordsFor();

/** Calendar dates follow the device's local day, not its UTC day. */
export function pantryToday(now = new Date()): string {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("-");
}

/** Today through three days ahead is soon; a use-by date ends at local midnight. */
export function pantryDates(use_by?: string, today = pantryToday(), lang?: string) {
  const { pantryLabels } = kitchenWordsFor(lang);
  if (!use_by) return { label: pantryLabels.undated, date: pantryLabels.missing, tone: "muted" as const };
  const days = (Date.parse(`${use_by}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000;
  return {
    label: days < 0 ? pantryLabels.expired : days <= 3 ? pantryLabels.soon : pantryLabels.dated,
    date: appointmentDate(use_by, lang),
    tone: days < 0 ? ("bad" as const) : days <= 3 ? ("warn" as const) : ("muted" as const),
  };
}

export function pantryIsLow(qty: string, low_at?: number): boolean {
  const amount = qty.match(/^(\d+(?:\.\d+)?)(?:\s|$)/)?.[1];
  return low_at !== undefined && amount !== undefined && Number(amount) <= low_at;
}

export function pantryOpened(opened_on: string, lang?: string): string {
  return kitchenWordsFor(lang).pantryOpened(appointmentDate(opened_on, lang));
}

/** Sort a copy so validator-owned ids retain their original record addresses. */
export function pantryOrder<T extends { use_by?: string | undefined }>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => (a.use_by ?? "99999").localeCompare(b.use_by ?? "99999"));
}

export function pantryReading(
  input: {
    detail?: "full" | "brief";
    items: {
      id?: string;
      name: string;
      qty: string;
      place: "cupboard" | "fridge" | "freezer";
      use_by?: string | undefined;
      low_at?: number | undefined;
      opened_on?: string | undefined;
    }[];
  },
  lang?: string,
): string[] {
  const { pantryLabels, pantryPlace } = kitchenWordsFor(lang);
  return pantryOrder(input.items).flatMap((item) => {
    const expiry = pantryDates(item.use_by, undefined, lang);
    return [
      `${item.id ?? item.name}: ${item.name}`,
      item.qty,
      ...(input.detail === "brief" ? [] : [pantryPlace(pantryLabels[item.place])]),
      expiry.label,
      expiry.date,
      ...(item.use_by ? [item.use_by] : []),
      ...(item.opened_on ? [pantryOpened(item.opened_on, lang), item.opened_on] : []),
      ...(pantryIsLow(item.qty, item.low_at) ? [pantryLabels.low] : []),
      pantryLabels.used,
    ];
  });
}
