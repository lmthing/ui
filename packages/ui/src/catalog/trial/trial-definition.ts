import { z } from "zod";
import type { Meta } from "../meta";
import type { Definition } from "../probes";
import type { TrialPart } from "./built-part";

/**
 * A catalog definition rebuilt from a trial part's data: the meta as declared and the props
 * from their JSON Schema. The same on the server and on the phone; no part code runs here.
 */
export function trialDefinition({ meta, props }: Pick<TrialPart, "meta" | "props">): Definition {
  const schema = z.fromJSONSchema(props as Parameters<typeof z.fromJSONSchema>[0]);
  if (!(schema instanceof z.ZodObject)) throw new Error(`Trial part ${meta.id} props must be an object`);
  return { meta: meta as Meta, props: schema, fallback: () => ({}), examples: [], probes: [] };
}
