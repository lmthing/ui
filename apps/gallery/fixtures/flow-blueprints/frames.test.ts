import { expect, it } from "vitest";
import { flowBlueprints } from "@lmthing/ui/catalog";
import { previewScreen, previewSlotProps, type PreviewFrame } from "./frames";

const screen = flowBlueprints.get("manage_collection")!.steps.filter!;
const data = { thing: "plants", item_plural: "plants" };

it("uses shared defaults even when a slot supplies another carrier", () => {
  const sample: PreviewFrame = {
    next: "browse",
    copy: { title: "Filter {thing}", primaryAction: "Show {thing}" },
    slots: { header: { Hero: { title: "Other header" } }, actions: { Actions: { items: [] } } },
    caption: "One room",
  };
  expect(previewSlotProps("header", screen, sample, data, {}, true)).toEqual({
    title: "Filter plants",
    sub: "One room",
    style: "back",
  });
  expect(previewSlotProps("actions", screen, sample, data, {})).toEqual({
    label: "Show plants",
    goto: "browse",
  });
});

it("keeps explicit props and withholds choices without props or a default", () => {
  const list = { rows: [{ title: "Kitchen", goto: "filter" }] };
  const sample: PreviewFrame = { next: "browse", slots: { collection: { List: list } } };
  for (const collection of [0, 1])
    expect(previewSlotProps("collection", screen, sample, data, { collection })).toBeUndefined();
  expect(previewSlotProps("collection", screen, sample, data, { collection: 2 })).toBe(list);
  expect(
    previewScreen("filter", screen, sample, data, { collection: 2 }, false).components.find(
      ({ id }) => id === "collection",
    ),
  ).toMatchObject({ c: "List", ...list });
  expect(() => previewScreen("filter", screen, sample, data, {}, false)).toThrow(
    "Missing sample for filter/collection/Chips",
  );
});
