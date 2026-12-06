import ts from "typescript";
import { allowedModules, kitHook, kitState, type ModuleKey, type Use } from "../allowed";
import { fail, type PartContext } from "./context";

/** A part lives at `src/components/<Id>.tsx` or `src/packs/<pack>/components/<Id>.tsx`. */
export function moduleKey(specifier: string, file: string, id: string): ModuleKey | undefined {
  const up = /[\\/]packs[\\/][^\\/]+[\\/]components[\\/][^\\/]+$/.test(file) ? "../../../" : "../";
  const known: Record<string, ModuleKey> = {
    zod: "zod",
    react: "react",
    [`${up}catalog`]: "catalog",
    [`${up}kit`]: "kit",
    [`${up}entry/prompt-${id}.generated`]: "prompt",
  };
  return Object.hasOwn(known, specifier) ? known[specifier] : undefined;
}

export function useOf(module: ModuleKey, name: string): Use | undefined {
  const names: Record<string, Use> = allowedModules[module];
  return Object.hasOwn(names, name) ? names[name] : undefined;
}

export function checkImport(ctx: PartContext, node: ts.ImportDeclaration) {
  const spec = node.moduleSpecifier;
  const text = ts.isStringLiteral(spec) ? spec.text : "";
  const module = moduleKey(text, ctx.file, ctx.id);
  if (!module) return fail(ctx, node, "import", `import from "${text}" is not on the allowed list`);
  if (node.attributes) fail(ctx, node, "import", "import attributes are not allowed");
  const clause = node.importClause;
  if (!clause) return fail(ctx, node, "import", `side-effect import of "${text}" is not allowed`);
  if (clause.isTypeOnly) return;
  if (clause.name) fail(ctx, clause, "import", `default import from "${text}" is not allowed`);
  const bindings = clause.namedBindings;
  if (bindings && ts.isNamespaceImport(bindings)) return;
  for (const element of bindings?.elements ?? []) {
    if (element.isTypeOnly) continue;
    const name = (element.propertyName ?? element.name).text;
    if (!useOf(module, name) && !(module === "kit" && (name === kitHook.name || name === kitState.name)))
      fail(ctx, element, "import", `"${name}" from "${text}" is not on the allowed list`);
  }
}
