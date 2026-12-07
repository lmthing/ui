import { emptyLine, moneyLine, numberLine, type AppCurrency, type StateName } from "../../../catalog";
import { commerceWordsFor } from "../lang";

type SavedItem = {
  name: string;
  price: number;
  saved_price?: number | undefined;
  target_price?: number | undefined;
  stock?: number | undefined;
};

const lowStock = 3;

export function savedItemCopy(item: SavedItem, lang?: string, currency?: AppCurrency) {
  const { product, savedList } = commerceWordsFor(lang);
  const money = (amount: number) => moneyLine(amount, currency, undefined, lang);
  const { price, saved_price, stock, target_price } = item;
  const drop = saved_price === undefined ? 0 : Math.round(saved_price * 100) - Math.round(price * 100);
  const badge =
    stock === 0
      ? { tone: "bad" as const, text: product.soldOut }
      : stock !== undefined && stock <= lowStock
        ? { tone: "warn" as const, text: product.stock(numberLine(stock, lang)) }
        : drop > 0
          ? { tone: "good" as const, text: savedList.priceDrop(money(drop / 100)) }
          : undefined;
  return {
    current: money(price),
    previous:
      saved_price === undefined || saved_price === price ? undefined : savedList.previous(money(saved_price)),
    target: target_price === undefined ? undefined : money(target_price),
    badge,
  };
}

export function savedListReading(
  {
    items,
    shared,
    edits = true,
    moves = true,
  }: {
    items: (SavedItem & { id: string })[];
    shared: boolean;
    edits?: boolean;
    moves?: boolean;
  },
  state: StateName,
  lang?: string,
  currency?: AppCurrency,
): string[] {
  if (state !== "filled" && state !== "success") return [];
  const { savedList, receiptSeparator } = commerceWordsFor(lang);
  const lines = items.map((item) => {
    const { current, previous, target, badge } = savedItemCopy(item, lang, currency);
    return [
      item.id,
      item.name,
      current,
      previous,
      badge?.text,
      edits && savedList.target,
      edits && target,
      shared && savedList.claim,
      moves && item.stock !== 0 && savedList.move,
    ]
      .filter(Boolean)
      .join(receiptSeparator);
  });
  if (!items.length) lines.push(emptyLine(undefined, lang));
  else if (moves && items.some(({ stock }) => stock !== 0)) lines.unshift(savedList.readActions);
  return state === "success" ? [savedList.success, ...lines] : lines;
}
