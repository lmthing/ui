import { expect, it } from "vitest";
import { bindProps, packModels, sampleRecords, type ComponentUse } from "@lmthing/ui/catalog";
import { modelToday } from "./model-today";

it("shows the parent and the current storage spot in that order", () => {
  const model = packModels.inventory;
  const uses: readonly ComponentUse[] = model.uses;
  const storage = uses.find(({ component }) => component === "Storage")!;
  const fixture = sampleRecords(model, modelToday);
  expect(bindProps(model, fixture, storage).path).toEqual(["Garage", "Back shelf"]);
  expect(bindProps(model, fixture, { ...storage, where: {} }).path).toEqual(["Garage"]);
});
