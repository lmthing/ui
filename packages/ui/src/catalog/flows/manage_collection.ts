import { prompt } from "../../entry/flow-manage_collection.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, screen, step, facts, field } = screenParts("notion");
const owner = step("owner");
const items = alt(
  "List",
  "Use rows when labels and a short fact distinguish entries; use a grid with real thumbnails when appearance matters.",
  { arrange: ["rows", "grid"], detail: ["full"], lead: ["icon", "thumb", "none"], trail: ["chevron"] },
  "notion_views",
  "letterboxd_views",
  "planta",
);
const filter = [
  ...alt(
    "Chips",
    "Use single-choice chips for 2–7 short scopes within the component limit, including a way to show all items.",
    { lead: ["none"] },
    "letterboxd_views",
  ),
  ...alt(
    "Choice",
    "Use single-choice options for 2–7 short scopes within the component limit when supporting text helps.",
    { detail: ["full"] },
    "notion_views",
  ),
  ...alt(
    "List",
    "Use selectable rows for one to many items within the row limit, or long labels; a row press selects one scope before Show results, with only that row marked Selected.",
    { arrange: ["rows"], detail: ["full"], lead: ["none"], trail: ["none"] },
    "notion_select",
    "notion_views",
  ),
];
const waiting = screen(
  "detail",
  "Saving {item_kind}",
  {
    facts,
    summary: alt(
      "Note",
      "Keep the item's name visible and say what still has to settle; do not offer another save.",
      {},
      "hig",
    ),
  },
  "Check save",
);
const saved = screen(
  "success",
  "{item_label} saved",
  {
    highlight: alt(
      "Success",
      "Confirm the accepted change to the same named item, not merely the save tap.",
      { detail: ["full"] },
      "hig",
    ),
  },
  "Back to collection",
);

export const manageCollection: FlowBlueprint<"manage_collection"> = {
  ...prompt,
  id: "manage_collection",
  title: "Manage a collection",
  roles: ["owner"],
  references: {
    notion: {
      app: "Notion",
      url: "https://www.notion.com/help/intro-to-databases",
      observation:
        "Database entries are pages; opening one exposes its properties before its body, with editing controlled by permissions.",
    },
    notion_views: {
      app: "Notion",
      url: "https://www.notion.com/help/views-filters-and-sorts",
      observation:
        "A view can present the same entries as rows or images and limit them by property criteria.",
    },
    notion_select: {
      app: "Notion",
      url: "https://www.notion.com/help/database-properties",
      observation:
        "Select chooses one value from a user-defined list of tags; property values also supply database filter criteria.",
    },
    planta: {
      app: "Planta",
      url: "https://support.getplanta.com/how-do-i-move-a-plant-to-a-different-site/",
      observation: "The owner opens a specific plant from their collection before changing its site.",
    },
    letterboxd: {
      app: "Letterboxd",
      url: "https://support.letterboxd.com/hc/en-us/articles/15179261056143-What-s-the-difference-between-my-lists-and-my-watchlist",
      observation:
        "Saving a film adds it to a watchlist without creating or editing the film's source record.",
    },
    letterboxd_views: {
      app: "Letterboxd",
      url: "https://letterboxd.com/faq/",
      observation: "Filters sit above the watchlist posters on the website and on a separate screen on iOS.",
    },
    material: {
      app: "Material 3",
      url: flowDesignGuidance.material,
      observation:
        "Keep a blocked decision focused on the current task instead of asking for the same action again.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation:
        "Keep feedback close to the item it describes and reserve prominent confirmation for a meaningful result.",
    },
  },
  steps: {
    browse: owner(
      "list",
      "{collection}",
      {
        collection: items,
        actions: alt(
          "Actions",
          "Offer add and filter beside the collection rather than as entries in it.",
          { arrange: ["grid"] },
          "notion_views",
        ),
      },
      "Add {item_kind}",
    ),
    filter: owner("list", "Filter {item_plural}", { collection: filter }, "Show results"),
    add: owner(
      "form",
      "Add {item_kind}",
      {
        summary: alt(
          "Note",
          "Name the destination when a new item will be added to a specific scope.",
          {},
          "planta",
        ),
        collection: field,
      },
      "Save {item_kind}",
    ),
    detail: owner("detail", "{item}", { facts }, "Edit {item_kind}"),
    edit: owner("form", "Edit {item_kind}", { facts, collection: field }, "Save changes"),
    pick_existing: owner("list", "Find {item_kind}", { collection: items }),
    link_existing: owner("detail", "Review catalog {item_kind}", { facts }, "Add to {collection_short}"),
    saving: { role: "owner", ...waiting },
    saved: { role: "owner", ...saved },
  },
  states: {
    empty: {
      ...screen(
        "list",
        "{collection}",
        {
          highlight: alt(
            "Empty",
            "Distinguish a first-use collection from a scope with no matches.",
            {},
            "notion_views",
          ),
        },
        "{empty_action}",
      ),
      copy: { title: "{collection}", empty: "{empty_line}", primaryAction: "{empty_action}" },
    },
    waiting: {
      ...waiting,
      copy: { ...waiting.copy, waiting: "{item} hasn't been saved yet." },
    },
    error: screen(
      "form",
      "Couldn't save {item_kind}",
      {
        context: alt(
          "Banner",
          "Explain the fix without discarding the named draft or the last saved value.",
          { tone: ["bad"] },
          "hig",
        ),
      },
      "Return to draft",
    ),
    refusal: screen(
      "detail",
      "{item_label} not added",
      {
        facts,
        context: alt(
          "Note",
          "Name the absence of write access or the existing membership; offer a route out, not a blind retry.",
          { tone: ["neutral"] },
          "notion",
          "letterboxd",
          "material",
        ),
      },
      "Back to results",
    ),
    success: saved,
  },
  options: {
    link_existing: {
      when: "Use the source picker and detail instead of the create form when add only saves an existing item's membership.",
      steps: ["pick_existing", "link_existing"],
    },
  },
};
