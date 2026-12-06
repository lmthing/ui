import type { AddressedElement } from "../render";

const pressable = /\brole="(button|checkbox|switch|radio|link|tab)"|^<(button|input|textarea|select)\b/;

/** The part names (last address segment) that a person can press, check or type into in rendered markup. */
export function pressableParts(addresses: Map<string, AddressedElement>): Set<string> {
  const parts = new Set<string>();
  for (const [address, element] of addresses) {
    const live = (node: AddressedElement): boolean =>
      (pressable.test(node.attributes) && !/\baria-disabled="true"|\bdisabled=""/.test(node.attributes)) ||
      node.children.some(live);
    if (live(element)) parts.add(address.split("/").at(-1)!);
  }
  return parts;
}
