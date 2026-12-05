import { pageButton, type ScreenLike } from "@lmthing/ui/catalog";

const rows = [
  { title: "Sunrise vinyasa", meta: "Monday · 07:00" },
  { title: "Gentle hatha", meta: "Monday · 12:30" },
  { title: "Yin and breath", meta: "Tuesday · 19:00" },
];

/** A long list as a host pages it: the second page, with the page buttons the List's paging asks for. */
export const pagedListScreens = (["words", "arrows"] as const).map(
  (paging) =>
    ({
      id: `paged_list_${paging}`,
      components: [
        { c: "Header", id: "header", title: "Agenda" },
        { c: "List", id: "classes", lead: "none", trail: "none", paging, rows },
        { c: "Button", id: "classes_previous", ...pageButton(paging, "previous") },
        { c: "Button", id: "classes_next", ...pageButton(paging, "next") },
      ],
    }) satisfies ScreenLike,
);
