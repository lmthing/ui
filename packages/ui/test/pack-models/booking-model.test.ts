import { expect, it } from "vitest";
import { bindProps, components, packModels, sampleRecords } from "@lmthing/ui/catalog";
import { modelToday } from "./model-today";

it("binds Appointment to every booking status the app can keep", () => {
  const model = packModels.booking;
  const use = model.uses.find(({ component }) => component === "Appointment")!;
  const fixture = sampleRecords(model, modelToday);
  const [booking] = fixture.records.booking!;
  const statuses = {
    requested: "pending",
    booked: "confirmed",
    checked_in: "checked_in",
    no_show: "no_show",
    cancelled: "cancelled",
  };
  expect(model.types.booking.fields.status.values.map(({ value }) => value)).toEqual(Object.keys(statuses));
  for (const [status, expected] of Object.entries(statuses)) {
    const records = { ...fixture.records, booking: [{ ...booking!, values: { ...booking!.values, status } }] };
    const input = bindProps(model, { ...fixture, records }, use);
    expect(components.Appointment.props.parse(input).status).toBe(expected);
  }
});
