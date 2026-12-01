import { signatureDetail, signatureHomes, type ScreenLike, type SlotPreference } from "@lmthing/ui/catalog";

type Line = ScreenLike["components"][number];
function line(id: string, { c, style, variants }: SlotPreference, props: Record<string, unknown>): Line {
  return { id, c, ...(style ? { style } : {}), ...variants, ...props };
}

function detail(
  id: string,
  title: string,
  pairs: { label: string; value: string }[],
  photo?: string,
): ScreenLike {
  return {
    id,
    components: [
      { id: "heading", c: "Header", title: "Record details", style: "back" },
      line("header", signatureDetail.header[photo ? 0 : 3], { title, ...(photo ? { photo } : {}) }),
      line("facts", signatureDetail.facts[0], { pairs }),
    ],
  };
}

const plants = [
  { goto: "fern", title: "Bird’s nest fern", room: "Bathroom", due: "Today", photo: "lib:fern" },
  { goto: "monstera", title: "Monstera", room: "Living room", due: "Thursday", photo: "lib:monstera" },
  { goto: "aloe", title: "Aloe", room: "Kitchen", due: "Saturday", photo: "lib:aloe" },
];
const walks = [
  { goto: "clover", title: "Clover", time: "09:00", end: "10:00" },
  { goto: "juniper", title: "Juniper", time: "11:00", end: "12:00" },
  { goto: "maple", title: "Maple", time: "13:00", end: "14:00" },
];
const tools = [
  { goto: "drill", title: "Cordless drill", photo: "lib:drill", state: "Available" },
  { goto: "sander", title: "Orbital sander", photo: "lib:sander", state: "On loan" },
];
const visits = [
  { goto: "lee", title: "Lee M.", time: "09:10", state: "Arrived", tone: "good" },
  { goto: "diaz", title: "Diaz A.", time: "09:20", state: "Arrived", tone: "good" },
  { goto: "park", title: "Park J.", time: "09:30", state: "Expected", tone: "neutral" },
];
const tile = (label: string, count: number) => ({ label, value: String(count) });
const next = plants[0]!;

function pair(
  label: string,
  id: string,
  title: string,
  sub: string,
  ordinary: Line[],
  signature: Line[],
  records: ScreenLike[],
) {
  const heading = { id: "heading", c: "Header", title, sub };
  return {
    label,
    ordinary: { id, components: [heading, ...ordinary] },
    signature: { id, components: [heading, ...signature] },
    records,
  };
}

const plantRows = {
  rows: plants.map(({ goto, title, room, due, photo }) => ({ goto, title, photo, meta: `${room} · ${due}` })),
};
const plantSummary = line("summary", signatureHomes.focus.summary[0], {
  tiles: [
    tile("Due today", plants.filter(({ due }) => due === "Today").length),
    tile("Plants", plants.length),
  ],
});
const nextPlant = {
  title: next.title,
  body: next.room,
  meta: "Water today",
  photo: next.photo,
  goto: next.goto,
};

const walkSummary = line("summary", signatureHomes.agenda.summary[0], {
  tiles: [tile("Walks today", walks.length)],
});
const toolRows = {
  rows: tools.map(({ goto, title, photo, state }) => ({
    goto,
    title,
    photo,
    meta: state,
    trail: "chevron",
  })),
};
const toolSummary = line("summary", signatureHomes.collection.summary[0], {
  tiles: [
    tile("Available", tools.filter(({ state }) => state === "Available").length),
    tile("Tools", tools.length),
  ],
});
const visitRows = {
  rows: visits.map(({ goto, title, time, state, tone }) => ({ goto, title, meta: time, badge: state, tone })),
};
const visitSummary = line("summary", signatureHomes.overview.summary[0], {
  tiles: ["Arrived", "Expected"].map((state) =>
    tile(state, visits.filter((visit) => visit.state === state).length),
  ),
});

export const signatureHomePairs = {
  focus: pair(
    "Ledge keeper",
    "ledge",
    "Plant care",
    "Monday, November 23",
    [
      line("collection", { c: "List", variants: { lead: "thumb" } }, plantRows),
      plantSummary,
      line("highlight", { c: "Card", variants: { emphasis: "quiet", media: "thumb" } }, nextPlant),
    ],
    [
      line("highlight", signatureHomes.focus.highlight[0], nextPlant),
      plantSummary,
      line("collection", signatureHomes.focus.collection[0], plantRows),
    ],
    plants.map(({ goto, title, room, due, photo }) =>
      detail(
        goto,
        title,
        [
          { label: "Room", value: room },
          { label: "Next watering", value: due },
        ],
        photo,
      ),
    ),
  ),
  agenda: pair(
    "Trot walker",
    "trot",
    "Walk schedule",
    "Monday, November 23",
    [
      walkSummary,
      line(
        "collection",
        { c: "List" },
        {
          rows: walks.map(({ goto, title, time, end }) => ({ goto, title, meta: `${time}–${end}` })),
        },
      ),
    ],
    [line("collection", signatureHomes.agenda.collection[0], { items: walks }), walkSummary],
    walks.map(({ goto, title, time, end }) =>
      detail(goto, title, [
        { label: "Starts", value: time },
        { label: "Ends", value: end },
      ]),
    ),
  ),
  collection: pair(
    "Shelf member",
    "shelf",
    "Tool library",
    "Neighbourhood lending",
    [toolSummary, line("collection", { c: "List", variants: { lead: "thumb" } }, toolRows)],
    [line("collection", signatureHomes.collection.collection[0], toolRows), toolSummary],
    tools.map(({ goto, title, state, photo }) =>
      detail(goto, title, [{ label: "Availability", value: state }], photo),
    ),
  ),
  overview: pair(
    "Clinic reception",
    "clinic",
    "Reception queue",
    "Monday, November 23",
    [line("collection", { c: "List" }, visitRows), visitSummary],
    [visitSummary, line("collection", signatureHomes.overview.collection[0], visitRows)],
    visits.map(({ goto, title, time, state }) =>
      detail(goto, title, [
        { label: "Appointment", value: time },
        { label: "Status", value: state },
      ]),
    ),
  ),
};
