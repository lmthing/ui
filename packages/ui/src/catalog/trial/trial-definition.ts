import { z } from "zod";
import type { Meta } from "../meta";
import type { Definition } from "../probes";
import type { TrialPart } from "./built-part";

/** The one list prop whose rows carry a `goto` text cell, when the part has exactly one (trial parts T5). */
function pressableList(schema: z.ZodObject) {
  const lists = Object.entries(schema.shape).flatMap(([key, prop]) => {
    const array = prop instanceof z.ZodArray ? prop : undefined;
    const row = array?.element instanceof z.ZodObject ? array.element : undefined;
    const goto = row?.shape.goto;
    const raw = goto instanceof z.ZodOptional ? goto.unwrap() : goto;
    return array && row && raw instanceof z.ZodString ? [{ key, array, row }] : [];
  });
  return lists.length === 1 ? lists[0] : undefined;
}

/**
 * A catalog definition rebuilt from a trial part's data: the meta as declared and the props
 * from their JSON Schema. The same on the server and on the phone; no part code runs here.
 * T5: a part with one list whose rows carry a `goto` cell (drawn in the kit's `KitItem`) has addressed rows a
 * host may press: the definition declares `items` and the press rule Gallery's rows use (a linked row's root),
 * and derives `linked` from `goto`. The part's own meta stays looks only.
 */
export function trialDefinition({ meta, props }: Pick<TrialPart, "meta" | "props">): Definition {
  const schema = z.fromJSONSchema(props as Parameters<typeof z.fromJSONSchema>[0]);
  if (!(schema instanceof z.ZodObject)) throw new Error(`Trial part ${meta.id} props must be an object`);
  const list = pressableList(schema);
  if (!list) return { meta: meta as Meta, props: schema, fallback: () => ({}), examples: [], probes: [] };
  const json = z.toJSONSchema(list.array, { io: "input", unrepresentable: "any" });
  let rows = z.array(list.row.overwrite((row) => ({ ...row, linked: row.goto !== undefined })));
  if (typeof json.minItems === "number") rows = rows.min(json.minItems);
  if (typeof json.maxItems === "number") rows = rows.max(json.maxItems);
  return {
    meta: {
      ...(meta as Meta),
      items: { key: list.key, parts: ["root"] },
      actions: { items: { root: ["press"] }, when: { root: { linked: true } } },
    },
    props: schema.extend({ [list.key]: rows }),
    fallback: () => ({}),
    examples: [],
    probes: [],
  };
}
