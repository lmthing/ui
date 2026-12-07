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

/**
 * A model for the shapes over related rows: a club's members (the first is the person signed in), their logged
 * runs (distance in metres, money paid in cents), places inside places, and tasks waiting on earlier tasks.
 */
export const clubModel: PackModel = {
  pack: "social",
  roles: { runner: { name: "Runner", purpose: "Logs runs", identity: "member" } },
  types: {
    member: {
      name: "Member",
      plural: "Members",
      title: "name",
      count: 3,
      fields: {
        name: {
          kind: "text",
          label: "Name",
          required: true,
          max: 20,
          names: "person",
          sample: { pool: ["Ana", "Ben", "Cy"] },
        },
      },
    },
    run: {
      name: "Run",
      plural: "Runs",
      title: "note",
      count: 12,
      fields: {
        note: {
          kind: "text",
          label: "Note",
          required: true,
          max: 20,
          names: "words",
          sample: { pool: ["Easy", "Hills", "Long"] },
        },
        member: { kind: "ref", label: "Member", required: true, entity: "member", sample: { every: true } },
        km: {
          kind: "number",
          label: "Km",
          required: true,
          min: 0,
          max: 50,
          sample: { min: 2, max: 12, step: 0.5 },
        },
        fee: {
          kind: "money",
          label: "Fee",
          required: false,
          min: 0,
          max: 5000,
          sample: { min: 0, max: 500, step: 250 },
        },
        day: { kind: "date", label: "Day", required: true, sample: { days: [-13, 0] } },
      },
    },
    place: {
      name: "Place",
      plural: "Places",
      title: "name",
      count: 4,
      fields: {
        name: {
          kind: "text",
          label: "Name",
          required: true,
          max: 20,
          names: "place",
          sample: { pool: ["House", "Garage", "Shelf", "Box"] },
        },
        inside: { kind: "ref", label: "Inside", required: false, entity: "place" },
      },
    },
    task: {
      name: "Task",
      plural: "Tasks",
      title: "title",
      count: 4,
      fields: {
        title: {
          kind: "text",
          label: "Title",
          required: true,
          max: 20,
          names: "thing",
          sample: { pool: ["Plan", "Build", "Test", "Ship"] },
        },
      },
    },
    link: {
      name: "Link",
      plural: "Links",
      title: "why",
      count: 3,
      fields: {
        why: {
          kind: "text",
          label: "Why",
          required: true,
          max: 20,
          names: "words",
          sample: { pool: ["needs", "after", "uses"] },
        },
        task: { kind: "ref", label: "Task", required: true, entity: "task" },
        after: { kind: "ref", label: "After", required: true, entity: "task", sample: { earlier: "task" } },
      },
    },
  },
  jobs: {},
  uses: [],
  leaves: {},
  hosts: { playing: { kind: "boolean", why: "the device's player", sample: true } },
};
