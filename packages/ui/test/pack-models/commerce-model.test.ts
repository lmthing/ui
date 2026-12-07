import { expect, it } from "vitest";
import { bindProps, components, packModels, sampleRecords, type PackModel } from "@lmthing/ui/catalog";
import { modelToday } from "./model-today";

it("binds OrderStatus when only two order statuses are kept", () => {
  const model: PackModel = packModels.commerce;
  const fixture = sampleRecords(model, modelToday);
  const order = model.types.order!;
  const status = order.fields.status!;
  if (status.kind !== "enum") throw new Error("Orders need status choices");
  const values = status.values.slice(0, 2);
  const reduced: PackModel = {
    ...model,
    types: { ...model.types, order: { ...order, fields: { ...order.fields, status: { ...status, values } } } },
  };
  const uses = model.uses.filter(({ component }) => component === "OrderStatus");
  expect(uses).toHaveLength(2);
  for (const [at, { value }] of values.entries()) {
    const [first] = fixture.records.order!;
    const records = { ...fixture.records, order: [{ ...first!, values: { ...first!.values, status: value } }] };
    for (const use of uses) {
      const input = bindProps(reduced, { ...fixture, records }, use);
      expect(components.OrderStatus.props.parse(input)).toMatchObject({
        steps: values.map(({ label }) => ({ label })),
        at,
      });
    }
  }
});
