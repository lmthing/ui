import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { z } from "zod";
import { text } from "../props";
import {
  builtPartSchema,
  canonicalJson,
  partHash,
  sha256Hex,
  trialDefinition,
  trialPartSchema,
} from "./index";

const bytes = (value: string) => new TextEncoder().encode(value);
const props = z.strictObject({ title: text(32), caption: text(60).optional() });
const part = {
  part: "milestone",
  meta: {
    id: "Milestone",
    group: "content" as const,
    purpose: "Celebrate one reached milestone.",
    pick: "A reached goal shown proudly.",
    region: "body" as const,
    weight: 2 as const,
    tier: "phone" as const,
    realPath: "A row in the on-device database.",
    parts: ["root", "title", "caption"],
    states: ["filled"] as ["filled"],
  },
  props: z.toJSONSchema(props, { io: "input" }) as Record<string, z.core.util.JSONType>,
  examples: [{ title: "30 days of yoga" }],
  prompt: "## Purpose\n\nCelebrate one reached milestone.\n\n## Pick\n\nA reached goal shown proudly.\n",
  module: "module.exports = {};",
};

it("hashes like FIPS 180-4 on short, block-edge and long input", () => {
  expect(sha256Hex(bytes(""))).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  expect(sha256Hex(bytes("abc"))).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  for (const size of [55, 56, 63, 64, 65, 1000, 70_000]) {
    const text = "é".repeat(size);
    expect(sha256Hex(bytes(text))).toBe(createHash("sha256").update(text).digest("hex"));
  }
});

it("writes one canonical text whatever the key order", () => {
  expect(canonicalJson({ b: [1, { d: null, c: "x" }], a: true, skip: undefined })).toBe(
    '{"a":true,"b":[1,{"c":"x","d":null}]}',
  );
  expect(() => canonicalJson({ n: Number.NaN })).toThrow();
});

it("addresses a part by everything it draws or reads", () => {
  const hash = partHash(part);
  expect(builtPartSchema.safeParse({ ...part, hash }).success).toBe(true);
  expect(partHash({ ...part, meta: { ...part.meta, parts: ["root", "caption", "title"] } })).not.toBe(hash);
  expect(partHash({ ...part, module: `${part.module} ` })).not.toBe(hash);
  expect(partHash({ ...part, prompt: `${part.prompt} ` })).not.toBe(hash);
  expect(partHash(JSON.parse(JSON.stringify(part)))).toBe(hash);
});

it("rebuilds the props from data, and refuses meta that could act", () => {
  const def = trialDefinition(part);
  expect(def.props.safeParse({ title: "30 days" }).success).toBe(true);
  expect(def.props.safeParse({ title: "" }).success).toBe(false);
  expect(def.props.safeParse({ title: "x", extra: 1 }).success).toBe(false);
  expect(def.props.shape.title?.meta()).toMatchObject({ kind: "text", max: 32 });
  const hash = partHash(part);
  const graphPart = { part: part.part, hash, meta: part.meta, props: part.props };
  expect(trialPartSchema.safeParse(graphPart).success).toBe(true);
  expect(
    trialPartSchema.safeParse({ ...graphPart, meta: { ...part.meta, actions: { parts: {} } } }).success,
  ).toBe(false);
  expect(trialPartSchema.safeParse({ ...graphPart, meta: { ...part.meta, tier: "service" } }).success).toBe(
    false,
  );
  expect(trialPartSchema.safeParse({ ...graphPart, hash: "A".repeat(64) }).success).toBe(false);
});
