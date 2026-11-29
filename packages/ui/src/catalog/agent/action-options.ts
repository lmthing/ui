import type { Meta } from "../meta";
import { wordsFor } from "../lang";
import { repeatOptions } from "../copy";
import type { Values } from "./act";
import type { Affordance } from "./affordances";
import { setAt } from "./clocks";
import { pickerAt } from "./live-inputs";
import { itemEditAt } from "./report-edits";
import { selectionAt } from "./selection";
import {
  choiceOptions,
  normalizeChoices,
  resolveChoice,
  selectionOffer,
  type ChoiceOption,
} from "./validate-value";

export type ActionOption = { value: string | number; label: string; selected: boolean };
export type ActionDescription = { address: string; action: string; options?: ActionOption[] };

function describe(options: ChoiceOption[], current: unknown, preferLabel = false): ActionOption[] {
  return options.flatMap(({ value, label }) => {
    // Pickers accept labels first. A colliding canonical value must use its own label instead.
    const payload = preferLabel
      ? [value, label].find((candidate) => resolveChoice(options, candidate, true)?.value === value)
      : value;
    return payload === undefined
      ? []
      : [
          {
            value: payload,
            label: label ?? String(value),
            selected: value === current,
          },
        ];
  });
}

/** Field predates selection declarations; preserve its label-valued dispatch contract. */
export function fieldActionOptions(props: Values, lang?: string): ActionOption[] | undefined {
  if (props.kind === "choice") return describe(normalizeChoices(props.options), props.value);
  if (props.kind !== "repeat") return;
  const { repeatLabels } = wordsFor(lang);
  return describe(
    repeatOptions.map((value) => ({ value, label: repeatLabels[value] })),
    props.repeat,
  );
}

/** Describe only a supplied offer, using the same projected props as the dispatcher. */
export function actionOptions(
  meta: Meta,
  props: Values,
  offer: Affordance,
  instance: string,
  lang?: string,
): ActionOption[] | undefined {
  if (offer.hostReveal || offer.hostSecret) return;
  const target = offer.address === instance ? "root" : offer.address.slice(instance.length + 1);
  if (offer.action === "set") {
    const set = setAt(meta, props, target);
    return set?.spec.type === "choice" ? describe(normalizeChoices(set.spec.choices), set.value) : undefined;
  }
  if (offer.action !== "select") return;
  if (meta.id === "Field" && target === "field") return fieldActionOptions(props, lang);
  if (offer.nestedChoice) return describe(offer.nestedChoice.options, offer.nestedChoice.current);
  const options = choiceOptions(meta, props, target);
  if (options) {
    const picker = pickerAt(meta, props, target);
    const item = itemEditAt(meta, props, target);
    const current = picker
      ? picker.row[picker.spec.prop]
      : item?.spec.action === "select"
        ? item.row[item.spec.prop]
        : props[selectionOffer(meta, target)!.prop];
    return describe(options, current, !!picker);
  }
  const selected = selectionAt(meta, props, target);
  if (!selected || !["string", "number"].includes(typeof selected.value)) return;
  const row = "row" in selected ? selected.row : undefined;
  const label = row?.label ?? row?.title ?? row?.day;
  const value = selected.value as string | number;
  const current =
    meta.select?.mode === "flags" || meta.select?.runtime
      ? row?.[meta.select.prop] === true
        ? value
        : undefined
      : (props[meta.select!.prop] ?? (meta.id === "Choice" && row?.on === true ? value : undefined));
  return describe([{ value, ...(typeof label === "string" ? { label } : {}) }], current);
}
