import { appointmentDate } from "../../../catalog";
import { inventoryWordsFor } from "../lang";

type Condition = { condition_out?: string | undefined; condition_in?: string | undefined };
type Loan = Condition & {
  since: string;
  due?: string | undefined;
  way: "lent" | "borrowed";
  person: string;
  returned_on?: string | undefined;
};

/** "Returned 3 Dec 2026" for a loan that came back; undefined while it is out. */
export function loanReturned({ returned_on }: Pick<Loan, "returned_on">, lang?: string) {
  return returned_on ? inventoryWordsFor(lang).loans.returnedOn(appointmentDate(returned_on, lang)) : undefined;
}

export function loanCondition({ condition_out, condition_in }: Condition, lang?: string) {
  const words = inventoryWordsFor(lang).loans;
  return [
    { part: "condition_out", text: condition_out && words.condition_out(condition_out) },
    { part: "condition_in", text: condition_in && words.condition_in(condition_in) },
  ] as const;
}

/** Loan dates are civil days on the device, not UTC deadlines. */
export function loanToday(now = new Date()): string {
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, "0"))
    .join("-");
}

export function loanDates(
  { since, due }: Pick<Loan, "since" | "due">,
  detail: "full" | "brief",
  lang?: string,
  today = loanToday(),
) {
  const words = inventoryWordsFor(lang).loans;
  return {
    since: detail === "full" ? words.since(appointmentDate(since, lang)) : undefined,
    due: due && words.due(appointmentDate(due, lang)),
    overdue: due && due < today ? words.overdue : undefined,
  };
}

export function loanReading(
  { loans, detail }: { loans: Loan[]; detail: "full" | "brief" },
  lang?: string,
  today = loanToday(),
): string[] {
  const words = inventoryWordsFor(lang).loans;
  const rows = loans.map((loan, index) => {
    const returned = loanReturned(loan, lang);
    const { since, due, overdue } = loanDates(loan, detail, lang, today);
    const reminder = words.remind[loan.way](loan.person);
    const notes = loanCondition(loan, lang).map(({ text }) => text);
    const lines = [
      `${words.way[loan.way]}${loan.person}`,
      since,
      due,
      returned ? undefined : overdue,
      ...notes,
      ...(returned ? [returned] : [words.returned, reminder]),
    ];
    return `r${index + 1} ${words.reading(lines.filter((line): line is string => Boolean(line)))}`;
  });
  return rows;
}
