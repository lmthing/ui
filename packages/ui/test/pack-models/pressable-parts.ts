import type { AddressedElement } from "../render";

const pressable = /\brole="(button|checkbox|switch|radio|link|tab)"|^<(button|input|textarea|select)\b/;

/** The part names (last address segment) that a person can press, check or type into in rendered markup. */
export function pressableParts(addresses: Map<string, AddressedElement>): Set<string> {
  const parts = new Set<string>();
  for (const [address, element] of addresses) {
    const own = (node: AddressedElement) =>
      pressable.test(node.attributes) && !/\baria-disabled="true"|\bdisabled=""/.test(node.attributes);
    const live = (node: AddressedElement): boolean => own(node) || node.children.some(live);
    const part = address.split("/").at(-1)!;
    // A root holds the whole component (or row): only its own press counts, not the controls inside it.
    if (part === "root" ? own(element) : live(element)) parts.add(part);
  }
  return parts;
}
