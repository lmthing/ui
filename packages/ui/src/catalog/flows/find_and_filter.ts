import { prompt } from "../../entry/flow-find_and_filter.generated";
import type { FlowBlueprint } from "./blueprint";
import { screenParts } from "./screens";

const { alt, screen, step } = screenParts("airbnb");
const seeker = step("seeker");
const curator = step("curator");

const searchContext = [
  ...alt(
    "Segmented",
    "Use a compact scope or layout bar below the header for mutually exclusive modes or views.",
    {},
    "hig",
    "notion",
  ),
  ...alt(
    "Search",
    "Keep the active query field sticky with a clear control while refining facets or results.",
    {},
    "hig",
    "material",
  ),
];

const formFields = [
  ...alt(
    "Choice",
    "Use grouped single- or multi-choice rows inside a facet panel or rule preset picker.",
    { detail: ["full", "brief"] },
    "airbnb",
    "linear",
  ),
  ...alt(
    "Field",
    "Use labelled text, number, date, or range inputs when filters need custom thresholds or bounds.",
    { detail: ["full"] },
    "airbnb",
    "notion",
  ),
];

const formActions = [
  ...alt(
    "Button",
    "Keep one primary submit or live-count apply action separated from the filter controls.",
    { emphasis: ["normal"] },
    "airbnb",
    "linear",
  ),
  ...alt(
    "Actions",
    "Pair Clear all or Reset beside Apply when users adjust several facets together.",
    { arrange: ["grid", "rows"] },
    "airbnb",
    "notion",
  ),
];

const filterFacts = alt(
  "KeyValue",
  "Keep active query, filters, sort order, or record facts visible without re-opening the editor.",
  { arrange: ["rows"] },
  "linear",
  "notion",
);

const viewReceipt = alt(
  "HandoffReceipt",
  "Confirm who saved the filtered view and under which stable reference without overwriting teammates' views.",
  { detail: ["full"] },
  "linear",
  "notion",
);

export const findAndFilter: FlowBlueprint<"find_and_filter"> = {
  ...prompt,
  id: "find_and_filter",
  title: "Find and filter",
  roles: ["seeker", "curator"],
  references: {
    airbnb: {
      app: "Airbnb",
      url: "https://www.airbnb.com/help",
      observation:
        "Progressive search, category strip, grouped filter sheet with live result counts, and linked map/list toggle.",
    },
    spotify: {
      app: "Spotify",
      url: "https://support.spotify.com",
      observation:
        "Browse-category tiles before typing, federated top-result spotlight with categorized sections, and quick media pills.",
    },
    linear: {
      app: "Linear",
      url: "https://linear.app/docs/filters",
      observation:
        "Keyword search, structured property/operator filters with AND/OR logic, quick filter pills, and saved custom views.",
    },
    notion: {
      app: "Notion",
      url: "https://www.notion.com/help/views-filters-and-sorts",
      observation:
        "Multi-condition filter builder with AND/OR groups, view layout switching, and personal vs. shared saved views.",
    },
    hig: {
      app: "Apple HIG",
      url: "https://developer.apple.com/design/human-interface-guidelines/searching",
      observation:
        "Search fields with descriptive placeholders, live filtering, recent suggestions, and mutually exclusive scope bars.",
    },
    material: {
      app: "Material 3",
      url: "https://m3.material.io/components/search/guidelines",
      observation:
        "Persistent search entry expanding into suggestions and horizontal filter/suggestion chip sets.",
    },
  },
  steps: {
    discover: seeker(
      "browse",
      "{collection_title}",
      {
        context: alt(
          "Search",
          "Lead discovery with a prominent search bar and domain-specific placeholder.",
          {},
          "spotify",
          "airbnb",
          "hig",
          "material",
        ),
        summary: [
          ...alt(
            "Chips",
            "Place a short category or suggested-filter strip directly under search for one-tap browsing.",
            { lead: ["icon", "none"] },
            "airbnb",
            "material",
          ),
          ...alt(
            "Segmented",
            "Offer pre-built view tabs before searching when workspace collections have fixed starter slices.",
            {},
            "notion",
            "linear",
          ),
        ],
        collection: [
          ...alt(
            "List",
            "Show recent searches, suggested completions, or starter rows for direct jump-in.",
            {
              arrange: ["rows"],
              lead: ["icon", "none"],
              trail: ["chevron", "none"],
              detail: ["full", "brief"],
              group: ["none", "sections"],
            },
            "spotify",
            "hig",
            "material",
          ),
          ...alt(
            "Card",
            "Highlight a featured browse category or starter collection tile when visual exploration leads.",
            { media: ["cover", "icon", "none"], detail: ["brief", "full"] },
            "spotify",
          ),
          ...alt(
            "ProductGrid",
            "Show a visual grid of browseable catalog tiles with prices and quick comparison.",
            { arrange: ["grid", "rows"] },
            "airbnb",
            "spotify",
          ),
        ],
      },
      "Search & filter",
    ),
    refine: seeker(
      "list",
      "Refine {collection_label}",
      {
        context: searchContext,
        summary: [
          ...alt(
            "Chips",
            "Offer quick single-tap facet chips when 3 to 6 orthogonal categories cover most queries.",
            { lead: ["icon", "none"] },
            "spotify",
            "material",
          ),
          ...alt(
            "FilterBar",
            "Combine search with 1 to 4 named option pickers, current sort order, and Clear when simple facets suffice.",
            { detail: ["full", "brief"] },
            "linear",
            "notion",
            "airbnb",
          ),
        ],
        collection: [
          ...alt(
            "List",
            "Show live suggestions, matching previews, or active facet summaries while narrowing the query.",
            {
              arrange: ["rows"],
              lead: ["icon", "none"],
              trail: ["chevron", "badge"],
              detail: ["full", "brief"],
            },
            "hig",
            "material",
          ),
          ...alt(
            "Choice",
            "Let seekers toggle sort order or preset filter scopes directly in a focused list.",
            { detail: ["full", "brief"] },
            "linear",
            "notion",
          ),
        ],
        actions: formActions,
      },
      "Show {match_count} results",
    ),
    filter_sheet: seeker(
      "form",
      "Filters",
      {
        summary: [
          ...alt(
            "Stats",
            "Show the live matching count as facets change before applying the filter panel.",
            { arrange: ["grid", "rows"] },
            "airbnb",
          ),
          ...alt(
            "Banner",
            "Summarize the current search scope and live result count above grouped facets.",
            { tone: ["neutral"], media: ["none", "icon"] },
            "airbnb",
            "linear",
          ),
        ],
        collection: [
          ...formFields,
          ...alt(
            "Chips",
            "Group compact multi-select amenity or tag pills inside the facet panel.",
            { lead: ["icon", "none"] },
            "airbnb",
            "material",
          ),
        ],
        actions: formActions,
      },
      "Show {match_count} results",
      "count_up",
    ),
    // FilterBuilder is proposed for multi-condition AND/OR rules (docs/flows/components/FilterBuilder.md). Until then use FilterBar for named field pickers or Choice for preset rule combinations.
    rule_builder: seeker(
      "form",
      "Filter rules",
      {
        summary: [
          ...alt(
            "FilterBar",
            "Use named field pickers and sort controls while structured operator rules await FilterBuilder.",
            { detail: ["full", "brief"] },
            "linear",
            "notion",
          ),
          ...alt(
            "Note",
            "State the active AND/OR combinator rule clearly above the condition inputs.",
            { tone: ["neutral"] },
            "linear",
            "notion",
          ),
        ],
        collection: formFields,
        facts: filterFacts,
        actions: formActions,
      },
      "Apply filters",
    ),
    results: seeker(
      "list",
      "{results_title}",
      {
        context: searchContext,
        summary: [
          ...alt(
            "Chips",
            "Pin active filter chips or quick preset view toggles at the top of matching results.",
            { lead: ["icon", "none"] },
            "linear",
            "spotify",
          ),
          ...alt(
            "Stats",
            "Display the settled match count and summary metrics above the result list.",
            { arrange: ["grid", "rows"] },
            "airbnb",
            "linear",
          ),
          ...alt(
            "Banner",
            "Show the active query, area, or sort context in a compact status strip.",
            { tone: ["neutral"], media: ["none", "icon"] },
            "airbnb",
            "linear",
          ),
        ],
        highlight: alt(
          "Card",
          "Spotlight the strongest federated Top result above categorized sections when one match clearly leads.",
          {
            emphasis: ["hero", "normal"],
            media: ["thumb", "cover", "icon", "none"],
            detail: ["full", "brief"],
          },
          "spotify",
          "hig",
        ),
        collection: [
          ...alt(
            "List",
            "Use scannable rows or grouped federated sections when comparing titles, metadata, and categories.",
            {
              arrange: ["rows", "grid"],
              lead: ["thumb", "icon", "none"],
              trail: ["chevron", "badge"],
              detail: ["full", "brief"],
              group: ["none", "sections"],
            },
            "spotify",
            "hig",
            "notion",
          ),
          ...alt(
            "WorkQueueRow",
            "Use dense operational rows with record IDs, status, owner, due date, and urgency for workspace triage.",
            { detail: ["full", "brief"] },
            "linear",
          ),
          ...alt(
            "MapList",
            "Use linked map pins and place rows when spatial proximity and map/list switching drive selection.",
            { detail: ["full", "brief"] },
            "airbnb",
          ),
          ...alt(
            "ProductGrid",
            "Use a visual catalog grid when cover photography and price comparison lead discovery.",
            { arrange: ["grid", "rows"] },
            "airbnb",
            "spotify",
          ),
        ],
        actions: [
          ...alt(
            "Button",
            "Offer one clear action to reopen filters or save the current filtered slice.",
            { emphasis: ["normal", "quiet"] },
            "airbnb",
            "linear",
          ),
          ...alt(
            "Actions",
            "Pair Refine filters and Save view when seekers can also curate workspace views.",
            { arrange: ["grid", "rows"] },
            "linear",
            "notion",
          ),
        ],
      },
      "Refine filters",
      "count_up",
    ),
    item_detail: seeker("detail", "{item_title}", {
      facts: filterFacts,
      context: alt(
        "Note",
        "Keep a clear trail back to the exact active query, filters, and scroll position.",
        { tone: ["neutral"] },
        "airbnb",
        "linear",
      ),
    }),
    save_view: curator(
      "form",
      "Save custom view",
      {
        collection: [
          ...alt(
            "Field",
            "Ask for the saved view name with a persistent label before pinning it.",
            { detail: ["full"] },
            "linear",
            "notion",
          ),
          ...alt(
            "Choice",
            "Choose view visibility (personal vs. shared with team) without mutating shared defaults silently.",
            { detail: ["brief", "full"] },
            "linear",
            "notion",
          ),
        ],
        facts: alt(
          "KeyValue",
          "Summarize the exact filters, sort order, and layout included in the saved view.",
          { arrange: ["rows"], lead: ["none", "icon"] },
          "linear",
          "notion",
        ),
        actions: formActions,
      },
      "Save view",
    ),
    view_saved: curator(
      "success",
      "View saved",
      {
        highlight: alt(
          "Success",
          "Confirm the named view is pinned and ready without losing the underlying filter definition.",
          { detail: ["full", "brief"] },
          "linear",
          "notion",
        ),
        facts: viewReceipt,
      },
      "Open saved view",
      "record_arrive",
    ),
  },
  states: {
    empty: {
      ...screen(
        "list",
        "{collection_title}",
        {
          summary: [
            ...alt(
              "Chips",
              "Surface active filters so seekers can remove individual constraints from a zero-results state.",
              { lead: ["none", "icon"] },
              "linear",
              "notion",
            ),
            ...alt(
              "Note",
              "Suggest broadening the query or relaxing restrictive filters instead of showing a dead end.",
              { tone: ["neutral"] },
              "airbnb",
              "spotify",
            ),
          ],
          highlight: alt(
            "Empty",
            "Explain clearly that zero items match the current query and active filters.",
            { detail: ["full", "brief"] },
            "airbnb",
            "linear",
          ),
        },
        "Clear all filters",
      ),
      copy: {
        title: "{collection_title}",
        primaryAction: "Clear all filters",
        empty: "No matches for {query_summary}.",
      },
    },
    waiting: {
      ...screen("list", "{collection_title}", {
        context: alt(
          "Search",
          "Keep the search input responsive while updated results load so typing is never blocked.",
          {},
          "material",
          "linear",
        ),
        summary: [
          ...alt(
            "Banner",
            "Show non-blocking refresh status above stale or loading rows during search or map pan.",
            { tone: ["neutral"], media: ["icon", "none"] },
            "airbnb",
            "linear",
          ),
          ...alt(
            "Note",
            "Indicate softly that matches are updating without wiping visible context.",
            { tone: ["neutral"] },
            "airbnb",
            "material",
          ),
        ],
        collection: alt(
          "List",
          "Keep prior rows or clean row placeholders visible while filtered results refresh.",
          { arrange: ["rows"], detail: ["brief", "full"], lead: ["none", "icon"], trail: ["none"] },
          "airbnb",
          "linear",
        ),
      }),
      copy: {
        title: "{collection_title}",
        waiting: "Updating results for {query_summary}…",
      },
    },
    error: screen(
      "detail",
      "{error_title}",
      {
        facts: filterFacts,
        context: alt(
          "Banner",
          "Show an inline failure or invalid-rule banner while preserving the typed query and valid filters.",
          { tone: ["bad"], media: ["icon", "none"] },
          "spotify",
          "airbnb",
          "linear",
        ),
      },
      "Retry",
    ),
    refusal: screen(
      "detail",
      "Scope or permission limit",
      {
        facts: filterFacts,
        context: alt(
          "Note",
          "Explain why this search scope or shared view action is unavailable and point to the supported surface.",
          { tone: ["neutral"] },
          "spotify",
          "notion",
        ),
      },
      "Switch scope",
    ),
    success: screen(
      "success",
      "Matches found",
      {
        highlight: alt(
          "Success",
          "Confirm the settled match summary or saved view outcome clearly.",
          { detail: ["full", "brief"] },
          "spotify",
          "linear",
        ),
        summary: [
          ...alt(
            "Stats",
            "Surface settled match counts and active filter totals alongside the confirmation.",
            { arrange: ["grid", "rows"] },
            "airbnb",
            "linear",
          ),
          ...alt(
            "Note",
            "Keep the active query and filter scope legible beside the match outcome.",
            { tone: ["neutral"] },
            "hig",
            "notion",
          ),
        ],
        facts: viewReceipt,
      },
      "View results",
      "count_up",
    ),
  },
  options: {
    filter_sheet: {
      when: "Open a dedicated grouped facet panel with live match-count preview when many attributes would clutter the main viewport.",
      steps: ["filter_sheet"],
    },
    structured_filters: {
      when: "Use multi-condition property, operator, and value rules with AND/OR logic for workspace collections sliced arbitrarily.",
      steps: ["rule_builder"],
    },
    saved_views: {
      when: "Add curator controls to name, save, and share a filtered, sorted view with teammates for recurring triage.",
      steps: ["save_view", "view_saved"],
    },
  },
};
