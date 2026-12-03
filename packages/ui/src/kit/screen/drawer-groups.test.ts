import { expect, it } from "vitest";
import { drawerGroups } from "./drawer-groups";

it("keeps first-seen group and place order with up to three labelled groups", () => {
  const places = [
    { id: "a", group: "One" },
    { id: "b" },
    { id: "c", group: "Two" },
    { id: "d", group: "One" },
    { id: "e", group: "Three" },
  ];
  expect(drawerGroups(places).map((g) => [g.label, g.places.map((p) => p.id)])).toEqual([
    ["One", ["a", "d"]],
    ["", ["b"]],
    ["Two", ["c"]],
    ["Three", ["e"]],
  ]);
});
it("folds excess groups without dropping or reordering any place", () => {
  const places = ["One", "Two", "Three", "Four"].map((group) => ({ group }));
  expect(drawerGroups(places)).toEqual([{ label: "", places }]);
  expect(drawerGroups([])).toEqual([]);
});
