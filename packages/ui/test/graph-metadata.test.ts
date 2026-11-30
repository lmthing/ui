import { expect, it } from "vitest";
import { components, partsOf, slotsOf, type Definition } from "../src/entry/catalog";

const defs: Readonly<Record<string, Definition>> = components;

it("derives typed wire slots for core and pack screens without exposing presentation or secrets", () => {
  expect(slotsOf("List")).toContainEqual({
    path: ["rows"],
    kind: "rows",
    nullable: false,
    optional: false,
    fields: expect.objectContaining({ title: { kind: "text", nullable: false, optional: false } }),
  });
  const list = slotsOf("List").find((slot) => slot.kind === "rows");
  expect(list?.fields).not.toHaveProperty("goto");
  expect(list?.fields).not.toHaveProperty("tone");
  expect(slotsOf("Amount")).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ path: ["value"], kind: "money" }),
      expect.objectContaining({ path: ["currency"], kind: "enum-label" }),
    ]),
  );
  expect(slotsOf("Calendar")).toContainEqual(expect.objectContaining({ path: ["checkIn"], kind: "date" }));
  expect(slotsOf("HandoffReceipt").some(({ kind }) => kind === "instant")).toBe(true);
  expect(slotsOf("Product")).toContainEqual(expect.objectContaining({ path: ["price"], kind: "money" }));
  expect(slotsOf("PassCard").some(({ path }) => path.includes("memberId") || path.includes("code"))).toBe(
    false,
  );
  expect(() => slotsOf("constructor")).toThrow("Unknown catalog component");
});

it("describes root, row and distinct pick/type input contracts", () => {
  expect(partsOf("Button")).toEqual([
    { item: "none", part: "root", actions: [{ action: "press", source: "press", localOnly: false }] },
  ]);
  expect(partsOf("Field")).toContainEqual(
    expect.objectContaining({
      item: "none",
      part: "field",
      actions: expect.arrayContaining([
        expect.objectContaining({ action: "type", input: "text", when: { mode: "input" } }),
        expect.objectContaining({ action: "pick", input: "number", when: { kind: "slider" } }),
      ]),
    }),
  );
  expect(partsOf("Composer").flatMap(({ actions }) => actions)).toContainEqual(
    expect.objectContaining({ action: "submit", source: "send" }),
  );
  expect(partsOf("List")).toContainEqual(expect.objectContaining({ item: "each", collection: "rows" }));
  expect(() => partsOf("NotificationInbox")).toThrow("Unknown catalog component");
});

it("preserves numeric scale inputs and host-only capture", () => {
  expect(partsOf("Scale").map(({ part, actions }) => [part, actions[0]?.input])).toEqual([
    ["l1", "number"],
    ["l2", "number"],
    ["l3", "number"],
    ["l4", "number"],
    ["l5", "number"],
  ]);
  expect(partsOf("Signature").find(({ part }) => part === "pad")?.actions).toEqual([
    expect.objectContaining({ action: "pick", source: "set", input: "ref", localOnly: true }),
  ]);
  expect(partsOf("CardControls").find(({ part }) => part === "reveal")?.actions).toEqual([
    expect.objectContaining({ action: "press", localOnly: true }),
  ]);
});

it("describes nested object rows and heterogeneous table cell lists", () => {
  expect(slotsOf("Timetable").find(({ path }) => path.join(".") === "days")).toMatchObject({
    kind: "rows",
    fields: {
      periods: {
        kind: "rows",
        fields: {
          subject: { kind: "text", optional: false },
          teacher: { kind: "text", optional: true },
          room: { kind: "text", optional: true },
        },
      },
    },
  });
  expect(slotsOf("Table").find(({ path }) => path.join(".") === "rows")).toMatchObject({
    kind: "rows",
    fields: {
      cells: { kind: "list", element: { kind: "one-of", options: [{ kind: "text" }, { kind: "number" }] } },
    },
  });
});

it("keeps semantic input types separate from their wire encoding and does not bind private drafts", () => {
  const values = slotsOf("Field").filter(({ path }) => path.join(".") === "value");
  expect(values).toEqual(
    expect.arrayContaining(
      [
        { kind: "text", when: { kind: "text" } },
        { kind: "date", when: { kind: "date" } },
        { kind: "number", when: { kind: "number" }, wire: "text" },
        { kind: "boolean", when: { kind: "toggle" }, wire: "on-off" },
        { kind: "ref", when: { kind: "photo" } },
      ].map((descriptor) => expect.objectContaining(descriptor)),
    ),
  );
  expect(values.every(({ when }) => when && !["password", "code"].includes(when.kind ?? ""))).toBe(true);
  expect(slotsOf("CardControls").find(({ path }) => path.join(".") === "spendCap")).toMatchObject({
    kind: "money",
    units: "major",
  });
});

it("requires metadata for every declared actionable part and gesture, including local and nested controls", () => {
  const failures: string[] = [];
  for (const [id, def] of Object.entries(defs)) {
    const { meta } = def;
    const graphParts = partsOf(id);
    try {
      slotsOf(id);
    } catch (error) {
      failures.push(String(error));
    }
    function check(
      actions: Readonly<Record<string, readonly string[]>> | undefined,
      collection?: string,
      nested?: string,
    ) {
      for (const [part, names] of Object.entries(actions ?? {})) {
        const entry = graphParts.find(
          (ref) =>
            ref.part === part &&
            (ref.item === "each"
              ? ref.collection === collection && ref.nested === nested
              : collection === undefined),
        );
        for (const name of names) {
          const offer = entry?.actions.find(({ source }) => source === name);
          if (!offer || ((offer.action === "pick" || offer.action === "type") && !offer.input))
            failures.push(`${id}/${collection ?? "-"}/${nested ?? "-"}/${part}.${name}`);
        }
      }
    }
    check(meta.actions?.parts);
    check(meta.actions?.items, meta.items?.key);
    for (const collection of Object.values(meta.collections ?? {})) check(collection.actions, collection.key);
    if (meta.items?.nested)
      check(
        Object.fromEntries(
          Object.entries(meta.items.nested.parts).map(([part, { action }]) => [part, [action]]),
        ),
        meta.items.key,
        meta.items.nested.key,
      );
  }
  expect(failures).toEqual([]);
});
