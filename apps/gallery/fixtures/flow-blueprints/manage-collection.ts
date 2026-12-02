import {
  actions,
  banner,
  facts,
  note,
  result,
  type FlowFixture,
  type PreviewData,
  type PreviewFrame,
} from "./frames";

const rooms = [
  ["All rooms", "Show plants from every room."],
  ["Kitchen", "Plants on the kitchen sill and shelves."],
  ["Office", "Plants near the desk."],
  ["Hallway", "Plants by the entry."],
] as const;
const sources = [
  { id: "rubber_plant", name: "Rubber plant", light: "Bright, indirect light" },
  { id: "moth_orchid", name: "Moth orchid", light: "Bright, filtered light" },
] as const;
const data = {
  collection: "My plants",
  collection_short: "my plants",
  item_kind: "plant",
  item_label: "Plant",
  item_plural: "plants",
  item: "Bird’s nest fern",
  room: "Kitchen",
  selected: "1",
  scope: "All rooms",
  name_1: "Bird’s nest fern",
  room_1: "Kitchen",
  name_2: "Sweet basil",
  room_2: "Kitchen",
  name_3: "String of hearts",
  room_3: "Office",
  empty_line: "No plants yet",
  empty_action: "Add plant",
};
const sampleCapacity = 6; // List's fixture page size.
const fieldKey = (step: string) => `${step}/collection/field`;
const filterPrefix = "filter/collection/";
const roomsFor = (sample: PreviewData) =>
  rooms.filter(([label]) => !sample.filter_only || label === sample.filter_only);
const roomForAdd = (scope?: string) => (!scope || scope === data.scope ? data.room : scope);

const entries = (sample: PreviewData, scope = data.scope) =>
  Object.keys(sample).flatMap((key) => {
    if (!key.startsWith("name_")) return [];
    const id = key.slice("name_".length);
    const room = sample[`room_${id}`]!;
    return scope === data.scope || scope === room ? [{ id, room, name: sample[key]! }] : [];
  });
const details = (id: string, room: string) =>
  facts([
    ["Room", room],
    ["Plant ID", `PL-${id}`],
  ]);
const editName = (value?: string) => ({ Field: { label: "Plant name", ...(value ? { value } : {}) } });
const saved = (name: string, room: string): PreviewFrame => ({
  settled: true,
  next: "browse",
  slots: { highlight: result(name, `Saved to ${room}.`, "circle_check") },
});
const waiting = (name: string, playing = false): PreviewFrame => ({
  next: "saved",
  slots: {
    facts: facts([["Plant", name]]),
    summary: note(`${name} hasn’t been saved yet.${playing ? " Check the save, or go back to cancel." : ""}`),
  },
});

export const manageCollection = {
  data,
  examples: {
    one_item: {
      label: "One matching room",
      step: "filter",
      from: "browse",
      data: { ...data, filter_only: "Kitchen", filter_draft: "Kitchen" },
      choices: { collection: 2 },
    },
  },
  options: { link_existing: "Add from a plant catalog" },
  steps: (sample, option) => {
    const { item = data.item, selected = data.selected, room = data.room, scope = data.scope } = sample;
    const visible = entries(sample, scope);
    const catalog = option === "link_existing";
    const addingTo = roomForAdd(scope);
    const rooms = roomsFor(sample);
    const chosen = rooms.findIndex(([label]) => label === (sample.filter_draft ?? scope));
    const source = sources.find(({ id }) => id === sample.source) ?? sources[0];
    return {
      browse: {
        caption: `${scope} · ${visible.length} ${visible.length === 1 ? "plant" : "plants"}`,
        slots: {
          collection: {
            List: {
              rows: visible.map(({ name, room }) => ({
                title: name,
                meta: room,
                icon: "leaf",
                goto: "detail",
              })),
            },
          },
          actions: actions(
            ["Add plant", "plus", catalog ? "pick_existing" : "add"],
            ["Filter", "filter", "filter"],
          ),
        },
      },
      filter: {
        next: "browse",
        slots: {
          collection: {
            ...(rooms.length > 1
              ? {
                  Chips: {
                    style: "choose",
                    items: rooms.map(([label], at) => ({ label, on: at === chosen })),
                  },
                  Choice: { at: chosen, options: rooms.map(([title, sub]) => ({ title, sub })) },
                }
              : {}),
            List: {
              rows: rooms.map(([title], at) => ({
                title,
                goto: "filter",
                ...(at === chosen ? { badge: "Selected" } : {}),
              })),
            },
          },
        },
      },
      add: {
        next: "saving",
        slots: { summary: note(`Adding to ${addingTo}.`), collection: editName() },
      },
      detail: { next: "edit", slots: { facts: details(selected, room) } },
      edit: { next: "saving", slots: { facts: details(selected, room), collection: editName(item) } },
      pick_existing: {
        caption: "Plant catalog",
        slots: {
          collection: {
            List: {
              rows: sources.map(({ name, light }) => ({
                title: name,
                meta: light,
                icon: "sprout",
                goto: "link_existing",
              })),
            },
          },
        },
      },
      link_existing: {
        next: "saving",
        slots: {
          facts: facts([
            ["Plant", source.name],
            ["Light", source.light],
            ["Add to", addingTo],
          ]),
        },
      },
      saving: waiting(sample.pending_name ?? item, Boolean(sample.pending_name)),
      saved: saved(item, room),
    };
  },
  resolveLink: ({ screen, data: sample, address, goto, get }) => {
    const { id } = screen;
    const rowIndex = () => Number(address.match(/\/r(\d+)(?:\/|$)/)?.[1]) - 1;
    if (id === "browse") {
      if (goto === "filter") return { data: { ...sample, filter_draft: sample.scope! }, clear: filterPrefix };
      if (goto === "add") return { clear: "add/collection/" };
      const row = goto === "detail" && entries(sample, sample.scope)[rowIndex()];
      if (row) return { data: { ...sample, item: row.name, selected: row.id, room: row.room } };
    }
    if (id === "filter") {
      const rooms = roomsFor(sample);
      const collection = screen.components.find(({ id }) => id === "collection")!;
      if (collection.c === "List" && goto === "filter") {
        const scope = rooms[rowIndex()]?.[0];
        return scope ? { data: { ...sample, filter_draft: scope } } : undefined;
      }
      const choice =
        collection.c === "Choice"
          ? Number(get(`${filterPrefix}$at`) ?? collection.at)
          : rooms.findIndex((_, at) => get(`${filterPrefix}r${at + 1}`) === true);
      const scope = rooms[choice]?.[0] ?? sample.filter_draft ?? sample.scope!;
      if (!address) return { data: { ...sample, filter_draft: scope } };
      if (!entries(sample, scope).length)
        return {
          inspect: "empty",
          copy: { ...sample, empty_line: `No plants in ${scope}`, empty_action: "Change filter" },
        };
      return { data: { ...sample, scope }, returnTo: "browse" };
    }
    if (id === "detail" && goto === "edit") return { clear: "edit/collection/" };
    if (id === "pick_existing") {
      const source = sources[rowIndex()];
      if (source) return { data: { ...sample, item: source.name, source: source.id } };
    }
    if (id === "add" || id === "edit" || id === "link_existing") {
      const source = id === "link_existing" ? sources.find(({ id }) => id === sample.source) : undefined;
      const name = String(source?.name ?? get(fieldKey(id)) ?? (id === "edit" ? sample.item : "")).trim();
      if (source && entries(sample).some(({ id }) => sample[`source_${id}`] === source.id))
        return { inspect: "refusal" };
      const nameError = !name
        ? "Enter a plant name before saving."
        : name.length > 28
          ? "Use a plant name of 28 characters or fewer."
          : "";
      if (nameError)
        return {
          inspect: "error",
          copy: { ...sample, error: nameError, retry_step: id },
          ...(id !== "link_existing" ? { returnFocus: fieldKey(id) } : {}),
        };
      if (id !== "edit" && entries(sample).length === sampleCapacity)
        return {
          inspect: "error",
          copy: { ...sample, error: "This sample collection is full. No plant was added.", retry_step: id },
        };
      return { data: { ...sample, pending_name: name, operation: id } };
    }
    if (id === "saving") {
      const edit = sample.operation === "edit";
      const selected = edit ? sample.selected! : String(entries(sample).length + 1);
      const room = edit ? sample.room! : roomForAdd(sample.scope);
      const item = sample.pending_name!;
      return {
        data: {
          ...sample,
          selected,
          room,
          item,
          [`name_${selected}`]: item,
          [`room_${selected}`]: room,
          ...(sample.operation === "link_existing" ? { [`source_${selected}`]: sample.source! } : {}),
        },
      };
    }
    if (id === "saved") return { returnTo: "browse" };
  },
  states: ({ item = data.item, room = data.room, retry_step, error, empty_action, source }) => ({
    empty: { next: empty_action === "Change filter" ? "filter" : "add" },
    waiting: waiting(item),
    error: {
      next: retry_step ?? "edit",
      slots: { context: banner(error ?? `Couldn't save ${item}. The original is unchanged.`) },
    },
    refusal: {
      next: "pick_existing",
      slots: {
        facts: facts([["Plant", sources.find(({ id }) => id === source)?.name ?? item]]),
        context: note("This plant is already in your collection. Nothing was added."),
      },
    },
    success: saved(item, room),
  }),
} satisfies FlowFixture;
