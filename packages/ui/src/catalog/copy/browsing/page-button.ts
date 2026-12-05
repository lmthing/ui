import type { IconName } from "../../icons";
import { wordsFor } from "../../lang";

/** How a long List's page buttons read: their words alone, or each word with its direction's arrow. */
export const listPaging = ["words", "arrows"] as const;
export type ListPaging = (typeof listPaging)[number];

const arrows = { previous: "chevron_left", next: "chevron_right" } as const satisfies Record<
  string,
  IconName
>;

/** The Button a host draws under a paged List for one direction; the word stays its accessible name. */
export function pageButton(paging: ListPaging | undefined, direction: "previous" | "next", lang?: string) {
  return {
    label: wordsFor(lang).pageLabels[direction],
    emphasis: "quiet" as const,
    ...(paging === "arrows" ? { icon: arrows[direction] } : {}),
  };
}
