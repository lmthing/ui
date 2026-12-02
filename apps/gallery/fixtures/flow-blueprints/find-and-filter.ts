import { actions, banner, facts, note, receipt, result, type FlowFixture, type PreviewData } from "./frames";

const sample: PreviewData = {
  collection_title: "Workshop catalog",
  collection_label: "tools",
  results_title: "4 matching tools",
  match_count: "4",
  item_title: "Cordless drill",
  query_summary: "drill · North bay",
  view_name: "North bay available",
  view_scope: "Shared with team",
  error_title: "Results not refreshed",
};

const catalogItems = [
  {
    id: "EQ-204",
    title: "Cordless drill",
    meta: "North bay · £18/day",
    section: "Power tools",
    badge: "Top match",
    location: "North bay",
    status: "Available",
    owner: "Tool desk",
    due: "Ready today",
    priority: "high" as const,
    price: 18,
    photo: "lib:drill",
    goto: "item_detail",
  },
  {
    id: "EQ-209",
    title: "Orbital sander",
    meta: "East bench · £14/day",
    section: "Finishing",
    badge: "Available",
    location: "East bench",
    status: "Available",
    owner: "Workshop",
    due: "Ready today",
    priority: "normal" as const,
    price: 14,
    photo: "lib:sander",
    goto: "item_detail",
  },
  {
    id: "EQ-215",
    title: "Bench planer",
    meta: "North bay · Due Thu",
    section: "Timber",
    badge: "Due Thu",
    location: "North bay",
    status: "Due Thu",
    owner: "Mina",
    due: "Thu 14:00",
    priority: "urgent" as const,
    price: 24,
    photo: "lib:drill",
    goto: "item_detail",
  },
  {
    id: "EQ-221",
    title: "Router table",
    meta: "South rack · £22/day",
    section: "Timber",
    badge: "Available",
    location: "South rack",
    status: "Available",
    owner: "Tool desk",
    due: "Ready today",
    priority: "normal" as const,
    price: 22,
    photo: "lib:sander",
    goto: "item_detail",
  },
];

const activeFilterChips = {
  style: "filter" as const,
  items: [
    { label: "North bay", icon: "pin" as const, on: true },
    { label: "Available", icon: "check" as const, on: true },
    { label: "Power tools", icon: "wrench" as const, on: false },
  ],
};

const viewTabs = {
  options: [{ label: "All tools" }, { label: "Available" }, { label: "Map" }],
  at: 0,
};

const resultLayouts = {
  List: {
    rows: catalogItems.map(({ title, meta, section, badge, photo, goto }) => ({
      title,
      meta,
      section,
      badge,
      photo,
      goto,
    })),
  },
  WorkQueueRow: {
    rows: catalogItems.map(({ title, id, status, owner, due, priority, goto }) => ({
      title,
      recordRef: id,
      status,
      owner,
      due,
      priority,
      action: "Inspect item",
      goto,
    })),
  },
  MapList: {
    style: "split" as const,
    places: catalogItems.map(({ title, location, status, goto }) => ({
      name: title,
      meta: `${location} · ${status}`,
      goto,
    })),
  },
  ProductGrid: {
    items: catalogItems.map(({ title, price, photo, badge, goto }) => ({
      name: title,
      price,
      photo,
      ...(badge === "Top match" ? { badge } : {}),
      goto,
    })),
  },
};

function refineTarget(option: string) {
  if (option === "filter_sheet") return "filter_sheet";
  if (option === "structured_filters") return "rule_builder";
  return "refine";
}

function queryFacts({ query_summary = sample.query_summary! }: PreviewData) {
  return facts([
    ["Query", "drill"],
    ["Active filters", query_summary],
    ["Sort order", "Best match"],
  ]);
}

const viewFieldKey = "save_view/collection/field";

export const findAndFilter = {
  data: sample,
  options: {
    filter_sheet: "Grouped filter panel",
    structured_filters: "Structured rule builder",
    saved_views: "Save and share a view",
    empty_results: "Over-filtered zero matches",
    query_error: "Query refresh fails",
    scope_refused: "Team view permission refused",
  },
  resolveLink: ({ screen, data, address, option, get }) => {
    if (!address) return;
    if (screen.id === "refine" && address.startsWith("refine/actions")) {
      if (option === "empty_results") return { inspect: "empty", copy: data };
      if (option === "query_error" && !data.query_retried) {
        const retried = { ...data, query_retried: "yes" };
        return { data: retried, inspect: "error", copy: retried };
      }
    }
    if (screen.id === "save_view" && address.startsWith("save_view/actions")) {
      if (option === "scope_refused") return { inspect: "refusal", copy: data };
      const raw = get(`${viewFieldKey}/$draft`) ?? get(viewFieldKey);
      const value = typeof raw === "string" ? raw.trim() : (data.view_name ?? sample.view_name!);
      const invalid = Boolean(get(`${viewFieldKey}/$error`));
      if (invalid || !value) {
        const message = invalid ? "Use 40 characters or fewer." : "Enter a view name before saving.";
        return {
          inspect: "error",
          copy: { ...data, error_title: "View not saved", retry_step: "save_view", field_error: message },
          fieldError: { address: viewFieldKey, message },
        };
      }
      return { data: { ...data, view_name: value } };
    }
  },
  steps: (data, option) => ({
    discover: {
      caption: "Browse categories or type keywords",
      next: refineTarget(option),
      slots: {
        context: { Search: { hint: "Search tools, bays, or IDs" } },
        summary: {
          Chips: {
            style: "filter",
            items: [
              { label: "Power tools", icon: "wrench", on: false },
              { label: "North bay", icon: "pin", on: false },
              { label: "Available", icon: "check", on: false },
            ],
          },
          Segmented: viewTabs,
        },
        collection: {
          List: {
            rows: [
              {
                title: "Cordless drill",
                meta: "Recent search",
                section: "Recent",
                icon: "search",
                goto: "item_detail",
              },
              {
                title: "Power tools",
                meta: "12 items · North bay",
                section: "Categories",
                icon: "wrench",
                goto: "results",
              },
            ],
          },
          Card: {
            title: "Power tools",
            body: "12 drills, sanders, and saws ready to reserve.",
            meta: "North bay",
            photo: "lib:drill",
            goto: "results",
          },
          ProductGrid: {
            items: catalogItems.slice(0, 2).map(({ title, price, photo, goto }) => ({
              name: title,
              price,
              photo,
              goto,
            })),
          },
        },
      },
    },
    refine: {
      caption: "Active query and facets",
      next: "results",
      slots: {
        context: {
          Segmented: viewTabs,
          Search: { hint: "drill · refine keywords" },
        },
        summary: {
          FilterBar: {
            hint: "drill",
            filters: [
              { label: "Bay", options: ["North bay", "East bench", "South rack"], value: "North bay" },
              { label: "Status", options: ["Available", "Due Thu"], value: "Available" },
            ],
            sort: "Best match",
          },
          Chips: activeFilterChips,
        },
        collection: {
          List: {
            rows: catalogItems.slice(0, 2).map(({ title, meta, badge, goto }) => ({
              title,
              meta,
              badge,
              icon: "wrench",
              goto,
            })),
          },
          Choice: {
            question: "Sort matching tools",
            options: [
              { title: "Best match", sub: "Relevance and availability", on: true },
              { title: "Lowest daily rate", sub: "Price low to high" },
              { title: "Nearest bay", sub: "By workshop zone" },
            ],
          },
        },
        actions: {
          ...actions(["Show 4 results", "search", "results"], ["Clear all", "undo", "discover"]),
        },
      },
    },
    filter_sheet: {
      caption: "Grouped facets · live count",
      next: "results",
      slots: {
        summary: {
          Stats: {
            period: "Live preview",
            tiles: [
              { label: "Matching tools", value: "4" },
              { label: "Active filters", value: "2" },
            ],
          },
          Banner: { text: "4 matching tools across North bay and Available." },
        },
        collection: {
          Choice: {
            question: "Availability window",
            options: [
              { title: "Available today", sub: "Ready for immediate pickup", on: true },
              { title: "Due within 48h", sub: "Returning soon" },
              { title: "Include maintenance", sub: "Show held equipment" },
            ],
          },
          Field: {
            kind: "range",
            label: "Daily rate (£)",
            min: 0,
            max: 50,
            lower: 10,
            upper: 30,
            hint: "Slide to narrow by daily rate.",
          },
          Chips: activeFilterChips,
        },
        actions: {
          ...actions(["Show 4 results", "check", "results"], ["Clear all", "undo", "discover"]),
        },
      },
    },
    rule_builder: {
      caption: "Multi-condition rules",
      next: "results",
      slots: {
        summary: {
          FilterBar: {
            hint: "Match ALL rules (AND)",
            filters: [
              { label: "Property", options: ["Bay", "Status", "Category"], value: "Bay" },
              { label: "Operator", options: ["is", "is not", "contains"], value: "is" },
            ],
            sort: "Best match",
          },
          Note: { text: "Matching ALL conditions (AND): Bay is North bay, Status is Available." },
        },
        collection: {
          Choice: {
            question: "Combinator & preset rules",
            multi: true,
            options: [
              { title: "Bay is North bay", sub: "Property = Bay", on: true },
              { title: "Status is not Held", sub: "Exclude repair holds", on: true },
              { title: "Rate <= £25/day", sub: "Numeric threshold" },
            ],
          },
          Field: {
            kind: "text",
            label: "Value rule",
            value: "drill",
            hint: "Exact ID or partial keyword.",
          },
        },
        facts: facts([
          ["Combinator", "ALL (AND)"],
          ["Rule 1", "Bay is North bay"],
          ["Rule 2", "Status is Available"],
        ]),
        actions: {
          ...actions(["Apply filters", "check", "results"], ["Reset rules", "undo", "discover"]),
        },
      },
    },
    results: {
      caption: "Sorted by best match",
      next: refineTarget(option),
      ...(option === "saved_views" || option === "scope_refused" ? { handoff: "save_view" } : {}),
      slots: {
        context: {
          Segmented: viewTabs,
          Search: { hint: "drill · 4 results" },
        },
        summary: {
          Chips: activeFilterChips,
          Stats: {
            period: "Current filter slice",
            tiles: [
              { label: "Matches", value: "4" },
              { label: "Active filters", value: "2" },
            ],
          },
          Banner: { text: "Showing 4 tools for drill in North bay." },
        },
        highlight: {
          Card: {
            title: "Cordless drill",
            body: "North bay · Available today · £18/day",
            meta: "EQ-204",
            badge: "Top result",
            photo: "lib:drill",
            goto: "item_detail",
          },
        },
        collection: resultLayouts,
        actions: {
          ...actions(
            ["Refine filters", "sliders", refineTarget(option)],
            ["Save view", "bookmark", "save_view"],
          ),
        },
      },
    },
    item_detail: {
      caption: "Back preserves query & filters",
      slots: {
        facts: facts([
          ["Equipment ID", "EQ-204"],
          ["Location", "North bay"],
          ["Status", "Available today"],
          ["Daily rate", "£18/day"],
        ]),
        context: note("Active query (drill) and filters (North bay, Available) remain intact on Back."),
      },
    },
    save_view: {
      caption: "Curator · save filtered view",
      next: "view_saved",
      slots: {
        collection: {
          Field: {
            kind: "text",
            label: "View name",
            value: data.view_name ?? sample.view_name!,
            hint: "Up to 40 characters.",
          },
          Choice: {
            question: "Visibility",
            options: [
              { title: "Shared with team", sub: "Pinned in workspace views", on: true },
              { title: "Just for me", sub: "Personal view only" },
            ],
          },
        },
        facts: facts([
          ["Query", "drill"],
          ["Filters", "North bay · Available"],
          ["Layout & sort", "List · Best match"],
        ]),
        actions: {
          ...actions(["Save view", "bookmark", "view_saved"], ["Cancel", "close", "results"]),
        },
      },
    },
    view_saved: {
      caption: "Pinned workspace view",
      settled: true,
      next: "results",
      slots: {
        highlight: result(
          "Saved view ready",
          `${data.view_name ?? sample.view_name!} · Shared with team`,
          "bookmark",
        ),
        facts: receipt(
          data.view_name ?? sample.view_name!,
          "VW-118",
          "Curator",
          "Workspace",
          "received",
          "North bay · Available. Saved separately.",
        ),
      },
    },
  }),
  states: (data) => ({
    empty: {
      next: "discover",
      slots: {
        summary: {
          Chips: activeFilterChips,
          ...note("Remove a filter above or clear all filters to broaden results."),
        },
      },
    },
    waiting: {
      slots: {
        context: { Search: { hint: "drill · North bay" } },
        summary: {
          ...banner("Updating results for drill in North bay…"),
          ...note("Keeping your typed query and active filters while matches refresh."),
        },
        collection: {
          List: {
            rows: catalogItems.slice(0, 2).map(({ title, meta }) => ({ title, meta })),
          },
        },
      },
    },
    error: {
      next: data.retry_step ?? "refine",
      slots: {
        facts:
          data.retry_step === "save_view"
            ? facts([["View name", data.view_name ?? sample.view_name!]])
            : queryFacts(data),
        context: banner(
          data.field_error ?? "Could not refresh results. Your query and filters are still intact.",
        ),
      },
    },
    refusal: {
      next: "save_view",
      slots: {
        facts: facts([
          ["View name", data.view_name ?? sample.view_name!],
          ["Requested scope", "Shared with team"],
          ["Allowed scope", "Just for me"],
        ]),
        context: note("Only workspace admins can pin team-wide views. Switch scope to save a personal view."),
      },
    },
    success: {
      settled: true,
      next: "results",
      slots: {
        highlight: result("4 matches found", "Cordless drill is the top match in North bay.", "check"),
        summary: {
          Stats: {
            period: "Matched slice",
            tiles: [
              { label: "Matches", value: "4" },
              { label: "Active filters", value: "2" },
            ],
          },
          ...note("Active filters: North bay · Available."),
        },
        facts: receipt(
          data.view_name ?? sample.view_name!,
          "VW-118",
          "Seeker",
          "Results",
          "received",
          "Query and active filters preserved.",
        ),
      },
    },
  }),
} satisfies FlowFixture;
