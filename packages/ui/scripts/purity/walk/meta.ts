import ts from "typescript";
import { liveMetaKeys } from "../allowed";
import { fail, unwrap, type PartContext } from "./context";

function exportedMeta(ast: ts.SourceFile) {
  for (const statement of ast.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    if (!statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) continue;
    const found = statement.declarationList.declarations.find(
      (declaration) => ts.isIdentifier(declaration.name) && declaration.name.text === "meta",
    );
    if (found) return found;
  }
  return undefined;
}

/** `export const meta` is a literal that names this part and asks the kit for no live machinery. */
export function checkMeta(ctx: PartContext) {
  const declaration = exportedMeta(ctx.ast);
  const value = declaration?.initializer && unwrap(declaration.initializer);
  if (!declaration || !value || !ts.isObjectLiteralExpression(value))
    return fail(ctx, declaration ?? ctx.ast, "meta", "a part exports `meta` as an object literal");
  for (const property of value.properties) {
    const key =
      property.name && !ts.isComputedPropertyName(property.name) ? property.name.getText(ctx.ast) : "";
    if (liveMetaKeys.includes(key.replace(/["']/g, "")))
      fail(
        ctx,
        property,
        "meta",
        `meta.${key} asks the kit to run live machinery; a trial part is looks only`,
      );
    if (key !== "id") continue;
    const id = ts.isPropertyAssignment(property) ? unwrap(property.initializer) : undefined;
    if (!id || !ts.isStringLiteral(id) || id.text !== ctx.id)
      fail(ctx, property, "meta", `meta.id must be the literal "${ctx.id}", the part's file name`);
  }
  if (!value.properties.some((property) => property.name?.getText(ctx.ast) === "id"))
    fail(ctx, value, "meta", `meta.id must be the literal "${ctx.id}", the part's file name`);
}
