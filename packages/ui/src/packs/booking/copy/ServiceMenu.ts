import { compactMoneyLine, durationLine, moneyLine, numberLine, type AppCurrency } from "../../../catalog";
import { bookingWordsFor } from "../lang";
/** The cue on an offering that opens its booking flow. */
export const { bookLabel } = bookingWordsFor();

/** A price in the app's currency. */
export function servicePrice(price: number, lang?: string, currency?: AppCurrency) {
  return moneyLine(price, currency, undefined, lang);
}

export const serviceCapacity = (capacity: number, lang?: string): string =>
  bookingWordsFor(lang).serviceCapacity(numberLine(capacity, lang));

export const serviceDeposit = (deposit: number, lang?: string, currency?: AppCurrency): string =>
  bookingWordsFor(lang).serviceDeposit(serviceDepositAmount(deposit, lang, currency));

export const serviceDepositAmount = (deposit: number, lang?: string, currency?: AppCurrency): string =>
  compactMoneyLine(deposit, currency, lang);

export function serviceReading(
  services: readonly {
    minutes: number;
    price?: number | undefined;
    capacity?: number | undefined;
    deposit?: number | undefined;
    portfolio?: { goto: string } | undefined;
  }[],
  lang?: string,
  currency?: AppCurrency,
) {
  const { bookLabel, servicePortfolio } = bookingWordsFor(lang);
  return services.flatMap(({ minutes, price, capacity = 1, deposit, portfolio }) => [
    durationLine(minutes, lang),
    ...(price === undefined ? [] : [servicePrice(price, lang, currency)]),
    ...(capacity > 1 ? [serviceCapacity(capacity, lang)] : []),
    ...(deposit === undefined ? [] : [serviceDeposit(deposit, lang, currency)]),
    bookLabel,
    ...(portfolio ? [servicePortfolio] : []),
  ]);
}
