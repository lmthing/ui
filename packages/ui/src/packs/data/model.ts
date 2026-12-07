import type { PackModel } from "../../catalog";

const [maya, sam, ivy] = ["Maya Lopez", "Sam Morgan", "Ivy Chen"] as const;

const stages = [
  { value: "lead", label: "Leads" },
  { value: "contacted", label: "Contacted" },
  { value: "proposal", label: "Proposal" },
  { value: "won", label: "Won" },
];

/** Data's data model (lmthing decisions 36 and 37): work items on a board, a sales pipeline, a change log, saved views. */
export const model = {
  pack: "data",
  roles: {
    member: { name: "Team member", purpose: "Works the board and the pipeline, reads what changed." },
  },
  types: {
    card: {
      name: "Work item",
      plural: "Work items",
      title: "title",
      count: 6,
      fields: {
        title: {
          kind: "text",
          label: "Title",
          required: true,
          max: 32,
          names: "thing",
          sample: {
            pool: [
              "Update the price list",
              "Call back Hughes & Co",
              "Fix the booking form",
              "Photos for the new range",
              "Quarterly VAT return",
              "Plan the spring sale",
            ],
          },
        },
        status: {
          kind: "enum",
          label: "Stage",
          required: true,
          values: [
            { value: "todo", label: "To do" },
            { value: "doing", label: "Doing" },
            { value: "done", label: "Done" },
          ],
          final: [],
          sample: { pool: ["todo", "doing", "done", "todo", "doing", "todo"] },
        },
        who: {
          kind: "text",
          label: "Owner",
          required: true,
          max: 16,
          names: "person",
          sample: { pool: [maya, sam, ivy] },
        },
        tag: {
          kind: "text",
          label: "Tag",
          required: true,
          max: 12,
          names: "words",
          sample: { pool: ["Sales", "Web", "Admin"] },
        },
      },
    },
    deal: {
      name: "Deal",
      plural: "Deals",
      title: "name",
      count: 10,
      fields: {
        name: {
          kind: "text",
          label: "Client",
          required: true,
          max: 28,
          names: "thing",
          sample: {
            pool: [
              "Hughes & Co",
              "Park Cafe",
              "North Gym",
              "Bell Dental",
              "Oak Studio",
              "River Books",
              "Lane Bakery",
              "Fern Florist",
              "Kite Lab",
              "Moss Yoga",
            ],
          },
        },
        stage: {
          kind: "enum",
          label: "Stage",
          required: true,
          values: stages,
          final: ["won"],
          sample: {
            pool: [
              "lead",
              "lead",
              "contacted",
              "lead",
              "proposal",
              "contacted",
              "won",
              "lead",
              "contacted",
              "lead",
            ],
          },
        },
      },
    },
    report: {
      name: "Report",
      plural: "Reports",
      title: "title",
      count: 1,
      fields: {
        title: {
          kind: "text",
          label: "Title",
          required: true,
          max: 32,
          names: "words",
          sample: { pool: ["Sales pipeline"] },
        },
      },
    },
    change: {
      name: "Change",
      plural: "Changes",
      title: "text",
      count: 4,
      fields: {
        who: {
          kind: "text",
          label: "Who",
          required: true,
          max: 20,
          names: "person",
          sample: { pool: [maya, sam, ivy, sam], with: "text" },
        },
        photo: {
          kind: "photo",
          label: "Photo",
          required: true,
          sample: {
            pool: ["lib:people_maya", "lib:people_sam", "lib:people_anna", "lib:people_sam"],
            with: "text",
          },
        },
        text: {
          kind: "text",
          label: "What",
          required: true,
          max: 80,
          names: "words",
          sample: {
            pool: [
              "Moved Fix the booking form to Doing",
              "Added Plan the spring sale",
              "Marked Quarterly VAT return done",
              "Renamed Photos for the new range",
            ],
          },
        },
        time: {
          kind: "text",
          label: "When",
          required: true,
          max: 12,
          names: "words",
          sample: { pool: ["09:10", "10:45", "13:20", "16:05"], with: "text" },
        },
        kind: {
          kind: "enum",
          label: "Kind",
          required: true,
          values: [
            { value: "created", label: "Created" },
            { value: "updated", label: "Updated" },
            { value: "deleted", label: "Deleted" },
          ],
          final: [],
          sample: { pool: ["updated", "created", "updated", "updated"] },
        },
      },
    },
    view: {
      name: "Saved view",
      plural: "Saved views",
      title: "label",
      count: 3,
      fields: {
        label: {
          kind: "text",
          label: "Name",
          required: true,
          max: 20,
          names: "words",
          sample: { pool: ["My open items", "This week", "Done in May"] },
        },
        summary: {
          kind: "text",
          label: "Shows",
          required: true,
          max: 36,
          names: "words",
          sample: {
            pool: ["Owner is me, not done", "Due in the next 7 days", "Done, May only"],
            with: "label",
          },
        },
        layout: {
          kind: "enum",
          label: "Layout",
          required: true,
          values: [
            { value: "table", label: "Table" },
            { value: "cards", label: "Cards" },
            { value: "board", label: "Board" },
          ],
          final: [],
        },
      },
    },
    chart: {
      name: "Chart",
      plural: "Charts",
      title: "title",
      count: 1,
      fields: {
        title: {
          kind: "text",
          label: "Title",
          required: true,
          max: 32,
          names: "words",
          sample: { pool: ["Weekly site traffic"] },
        },
        unit: {
          kind: "text",
          label: "Unit",
          required: true,
          max: 8,
          names: "words",
          sample: { pool: ["people"] },
        },
      },
    },
    metric: {
      name: "Metric",
      plural: "Metrics",
      title: "label",
      count: 2,
      fields: {
        label: {
          kind: "text",
          label: "Metric",
          required: true,
          max: 16,
          names: "words",
          sample: { pool: ["New visitors", "Returning"] },
        },
        chart: { kind: "ref", label: "Chart", required: true, entity: "chart" },
      },
    },
    week: {
      name: "Week",
      plural: "Weeks",
      title: "label",
      count: 6,
      fields: {
        label: {
          kind: "text",
          label: "Week",
          required: true,
          max: 6,
          names: "words",
          sample: { pool: ["Wk 1", "Wk 2", "Wk 3", "Wk 4", "Wk 5", "Wk 6"] },
        },
        start: {
          kind: "date",
          label: "Starts",
          required: true,
          sample: { days: [-40, -5], values: [-40, -33, -26, -19, -12, -5], with: "label" },
        },
      },
    },
    figure: {
      name: "Weekly figure",
      plural: "Weekly figures",
      title: "note",
      count: 12,
      fields: {
        note: {
          kind: "text",
          label: "Note",
          required: true,
          max: 20,
          names: "words",
          sample: { pool: ["Counted"] },
        },
        metric: {
          kind: "ref",
          label: "Metric",
          required: true,
          entity: "metric",
          sample: { counts: [6, 6] },
        },
        week: { kind: "ref", label: "Week", required: true, entity: "week", sample: { every: true } },
        value: {
          kind: "integer",
          label: "Value",
          required: true,
          min: 0,
          max: 100000,
          sample: {
            min: 150,
            max: 900,
            values: [420, 465, 510, 480, 560, 610, 180, 205, 240, 236, 262, 298],
          },
        },
      },
    },
    tracker: {
      name: "Daily tracker",
      plural: "Daily trackers",
      title: "title",
      count: 1,
      fields: {
        title: {
          kind: "text",
          label: "Title",
          required: true,
          max: 32,
          names: "words",
          sample: { pool: ["Orders per day"] },
        },
        unit: {
          kind: "text",
          label: "Unit",
          required: true,
          max: 8,
          names: "words",
          sample: { pool: ["orders"] },
        },
      },
    },
    order: {
      name: "Order",
      plural: "Orders",
      title: "ref",
      count: 30,
      fields: {
        ref: {
          kind: "text",
          label: "Order",
          required: true,
          max: 8,
          names: "code",
          sample: { pool: Array.from({ length: 30 }, (_, i) => `#${1040 + i}`) },
        },
        placed: {
          kind: "date",
          label: "Placed",
          required: true,
          sample: {
            period: "week",
            previousWeek: true,
            days: [-21, 6],
            values: [
              -21, -19, -18, -17, -17, -15, -14, -12, -11, -10, -10, -10, -9, -8, -7, -5, -4, -4, -3, -3, -2,
              -1, 0, 0, 1, 2, 3, 5, 6, 6,
            ],
            with: "ref",
          },
        },
      },
    },
  },
  jobs: {
    move_card: { name: "Move", role: "member", op: "update", on: "card", sets: ["status"] },
    save_view: { name: "Save view", role: "member", op: "create", on: "view", sets: ["label", "summary"] },
    delete_view: { name: "Remove view", role: "member", op: "delete", on: "view" },
  },
  uses: [
    {
      component: "Board",
      roles: ["member"],
      shows: "list",
      type: "card",
      props: {
        columns: { each: "status", cells: { label: { word: true } } },
        cards: {
          rows: "card",
          cells: {
            title: "title",
            column: { index: "status" },
            tag: "tag",
            who: "who",
            goto: { goto: "card" },
          },
        },
      },
      actions: { "root.press": { open: true }, "root.move": { job: "move_card" } },
    },
    {
      component: "Funnel",
      roles: ["member"],
      shows: "one",
      type: "report",
      props: {
        title: "title",
        stages: {
          each: "stage",
          on: "deal",
          cells: { label: { word: true }, count: { tally: "deal", field: "stage", reached: true } },
        },
      },
      actions: { "root.press": { hidden: "stages link nowhere" } },
    },
    {
      component: "ActivityLog",
      roles: ["member"],
      shows: "list",
      type: "change",
      props: {
        filters: { fixed: false, why: "show all changes without a separate filter control" },
        entries: {
          rows: "change",
          order: "time",
          cells: {
            who: "who",
            photo: "photo",
            text: "text",
            time: "time",
            kind: "kind",
            goto: { goto: "change" },
          },
        },
      },
      actions: { "kind.select": { hidden: "this list shows all changes" }, "root.press": { open: true } },
    },
    {
      component: "SavedViews",
      roles: ["member"],
      shows: "list",
      type: "view",
      props: {
        fromRecords: { fixed: true, why: "these are saved preset records, not a live query controller" },
        canSave: { fixed: false, why: "this list has no current query to save" },
        style: { fixed: "list", why: "a list, where a view can be removed" },
        views: {
          rows: "view",
          cells: { id: { id: true }, label: "label", summary: "summary", layout: "layout" },
        },
      },
      actions: {
        "save.press": { job: "save_view" },
        "root.select": { hidden: "there is no query attached to this list of saved presets" },
        "remove.press": { job: "delete_view" },
      },
    },
    {
      component: "LineChart",
      roles: ["member"],
      shows: "one",
      type: "chart",
      props: {
        title: "title",
        unit: "unit",
        labels: { list: "week", order: "start", value: "label" },
        series: {
          rows: "metric",
          via: "chart",
          cells: {
            label: "label",
            values: { list: "figure", via: "metric", order: "week.start", value: "value" },
          },
        },
      },
      actions: { "root.select": { local: "reads out one point" } },
    },
    {
      component: "Heatmap",
      roles: ["member"],
      shows: "one",
      type: "tracker",
      props: {
        title: "title",
        unit: "unit",
        style: { fixed: "weeks", why: "weeks of days, from the orders' dates" },
        weeks: { per: "day", rows: "order", date: "placed", from: -21, monday: true, periods: 28, split: 7 },
      },
      actions: {},
    },
  ],
  leaves: {
    BulkActions:
      "its rows are commands (archive, delete), not records; a command list is a screen's own controls",
    Table:
      "each row's cells are a positional list of several fields of one record, of mixed kinds under declared columns; no source builds a list from several fields, and `catalog/needs` states such a cell as `other`",
  },
} satisfies PackModel;
