import type { PackModel } from "./model-schema";

/** A two-type model for the engine's own tests: lessons and the people booked on them. */
export const tinyModel: PackModel = {
  pack: "booking",
  roles: { client: { name: "Client", purpose: "Books" }, staff: { name: "Staff", purpose: "Teaches" } },
  types: {
    lesson: {
      name: "Lesson",
      plural: "Lessons",
      title: "name",
      count: 2,
      fields: {
        name: {
          kind: "text",
          label: "Name",
          required: true,
          max: 20,
          names: "service",
          sample: { pool: ["Flow", "Core"] },
        },
        date: { kind: "date", label: "Date", required: true, sample: { days: [1, 3] } },
        time: {
          kind: "time",
          label: "Time",
          required: true,
          sample: { from: "08:00", to: "10:00", step: 30 },
        },
        price: {
          kind: "money",
          label: "Price",
          required: true,
          min: 0,
          max: 9000,
          sample: { min: 1000, max: 2000, step: 500 },
        },
      },
    },
    seat: {
      name: "Seat",
      plural: "Seats",
      title: "who",
      count: 3,
      fields: {
        lesson: { kind: "ref", label: "Lesson", required: true, entity: "lesson" },
        who: {
          kind: "text",
          label: "Who",
          required: true,
          max: 20,
          names: "person",
          sample: { pool: ["Ana", "Ben", "Cy"] },
        },
        state: {
          kind: "enum",
          label: "State",
          required: true,
          values: [
            { value: "in", label: "In" },
            { value: "out", label: "Out" },
          ],
          final: ["out"],
        },
      },
    },
  },
  jobs: {
    take: {
      name: "Take a seat",
      role: "client",
      op: "create",
      on: "seat",
      status: { field: "state", to: "in" },
    },
  },
  uses: [],
  leaves: {},
};
