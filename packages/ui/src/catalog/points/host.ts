import { z } from "zod";

/** A piece's item id as the host view stamps it (`r1`, `r2`, ...): the address segment of the piece's parts. */
export const pointItem = z.string().regex(/^r[1-9]\d{0,2}$/u);

/** The sample's fields that are set, so an optional prop the sample leaves out stays out of the host's props. */
export function pointFields(sample: Readonly<Record<string, unknown>>, keys: readonly string[]) {
  return Object.fromEntries(keys.flatMap((key) => (sample[key] === undefined ? [] : [[key, sample[key]]])));
}

/**
 * A host's props for a sample at an item point (the contract tests): the item list `key` holds plain `filler`
 * pieces around the sample's own `piece` at the sample's item (`r3` is the third), at least `min` of them, beside
 * the host's `rest`.
 */
export function itemsHost(
  key: string,
  sample: Readonly<Record<string, unknown>>,
  piece: Record<string, unknown>,
  filler: (at: number) => Record<string, unknown>,
  rest: Record<string, unknown> = {},
  min = 0,
) {
  const index = Number(String(sample.item).slice(1));
  const length = Math.max(index, min);
  return { ...rest, [key]: Array.from({ length }, (_, at) => (at === index - 1 ? piece : filler(at))) };
}
