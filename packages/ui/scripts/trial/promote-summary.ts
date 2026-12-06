import ts from "typescript";
import {
  apply,
  defaultEdits,
  metaObject,
  objectProperty,
  propsStatement,
  type ListShape,
} from "./promote-list";

/**
 * Make a promoted part a catalog summary (trial parts T5): the one prop its trial line bound to a count, a total
 * or a split by status becomes `meta.summary`, so a screen writer offers it a closed measure over any screen's
 * records, and every prop the line wrote gets that value as its default. The view is unchanged: a summary has no
 * rows to address. Fails with the reason when the meta or props are not the trial template's.
 */
export function promoteSummary(
  source: string,
  shape: ListShape & { summary: NonNullable<ListShape["summary"]> },
) {
  const file = ts.createSourceFile("part.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const meta = metaObject(file);
  const parts = objectProperty(meta, "parts");
  if (!parts) throw new Error("The part cannot be a catalog summary: its meta has no parts list.");
  if (objectProperty(meta, "summary") || objectProperty(meta, "items"))
    throw new Error("The part cannot be a catalog summary: its meta already declares a summary or items.");
  const statement = propsStatement(file);
  if (!new RegExp(`\\b${shape.key}\\s*:`, "u").test(statement.getText()))
    throw new Error(`The part cannot be a catalog summary: it has no prop ${shape.key}.`);
  return apply(source, [
    {
      start: parts.getEnd(),
      end: parts.getEnd(),
      text: `,\n  summary: { key: ${JSON.stringify(shape.key)}, aggregate: ${JSON.stringify(shape.summary)} }`,
    },
    ...defaultEdits(statement, shape.defaults, shape.key),
  ]);
}
