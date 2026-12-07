import { expect, it } from "vitest";
import { components, packOf } from "@lmthing/ui/catalog";
import type { Definition } from "../probes";
import { componentNeeds } from "./field-needs";

const packDefs = Object.entries(components as Record<string, Definition>).filter(([id]) =>
  Boolean((packOf as Record<string, string | undefined>)[id]),
);

it("states the needs of every pack component from its own schema", () => {
  for (const [, def] of packDefs) expect(() => componentNeeds(def)).not.toThrow();
  expect(packDefs.length).toBeGreaterThan(200);
});

it("reads ClassRoster's rows, required inputs and actions", () => {
  const needs = componentNeeds((components as Record<string, Definition>).ClassRoster!);
  expect(needs.key).toBe("attendees");
  expect(needs.rows.map(({ name, kind, required }) => `${name}:${kind}:${required}`)).toEqual([
    "id:id:true",
    "name:text:true",
    "photo:photo:false",
    "status:enum:true",
    "paid:boolean:false",
  ]);
  expect(needs.rows.find(({ name }) => name === "status")?.values).toEqual([
    "booked",
    "checked_in",
    "no_show",
  ]);
  expect(needs.props.find(({ name }) => name === "at")?.kind).toBe("instant");
  expect(needs.props.find(({ name }) => name === "capacity")).toMatchObject({
    kind: "integer",
    min: 2,
    max: 60,
  });
  expect(needs.actions).toContainEqual({ part: "checkin", action: "toggle", item: true });
  expect(needs.blocked).toEqual([]);
  // An attendee's name names a person, so a host never binds it to the class's title.
  expect(needs.rows.find(({ name }) => name === "name")?.subject).toBe("person");
  expect(needs.rows.find(({ name }) => name === "status")?.subject).toBeUndefined();
  // An icon is decoration, so one value may stand for every row.
  const care = componentNeeds((components as Record<string, Definition>).CareSchedule!);
  expect(care.rows.find(({ name }) => name === "icon")?.decoration).toBe(true);
  expect(care.rows.find(({ name }) => name === "repeat")?.decoration).toBeUndefined();
});

it("names the pack components a host cannot fill from records", () => {
  const blocked = packDefs.filter(([, def]) => componentNeeds(def).blocked.length).map(([id]) => id);
  // A component that owns a runtime, needs host commands or takes an unstated input is listed, never guessed.
  expect(blocked).toContain("Table");
  expect(blocked).not.toContain("ClassRoster");
});

it("declares nested set actions once, retaining existing indexed declarations", () => {
  const defs = components as Record<string, Definition>;
  expect(componentNeeds(defs.Workout!).actions).toEqual([
    { part: "rest", action: "stop", item: false },
    { part: "finish", action: "press", item: false },
    { part: "sets[].done", action: "toggle", item: true },
    { part: "sets[].weight", action: "set", item: true },
    { part: "sets[].reps", action: "set", item: true },
  ]);
  const symptoms = componentNeeds(defs.SymptomLog!).actions;
  expect(symptoms).toContainEqual({ part: "symptom_1", action: "toggle", item: true });
  expect(symptoms.some(({ part }) => part.startsWith("symptoms[]"))).toBe(false);
});
