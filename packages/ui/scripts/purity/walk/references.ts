import ts from "typescript";
import {
  allowedGlobals,
  forbiddenMemberPattern,
  forbiddenMembers,
  kitHook,
  kitState,
  type ModuleKey,
  type Use,
} from "../allowed";
import { fail, unwrap, type PartContext } from "./context";
import { moduleKey, useOf } from "./imports";
import { checkStateCall, handleUseAllowed, isStateHandle } from "./local-state";

export function badMemberName(name: string) {
  return forbiddenMembers.includes(name) || forbiddenMemberPattern.test(name);
}

/** The exported view itself: `export function <Id>`. The part may never reach it as a value. */
export function isView(ctx: PartContext, node: ts.Node) {
  return ts.isFunctionDeclaration(node) && node.name?.text === ctx.id && ts.isSourceFile(node.parent);
}

/** `const t = { __proto__: null, a: ... }`: an object with no prototype, so any key reads only its own values. */
export function nullTable(ctx: PartContext, value: ts.Expression): boolean {
  const node = unwrap(value);
  if (!ts.isIdentifier(node)) return false;
  const binding = ctx.resolve(node);
  if (binding.kind !== "local" || binding.flavor !== "const" || !binding.init) return false;
  const init = unwrap(binding.init);
  return (
    ts.isObjectLiteralExpression(init) &&
    init.properties.every(
      (property) => ts.isPropertyAssignment(property) && !ts.isComputedPropertyName(property.name),
    ) &&
    init.properties.some(isNullProto)
  );
}

export function isNullProto(property: ts.ObjectLiteralElementLike) {
  return (
    ts.isPropertyAssignment(property) &&
    (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) &&
    property.name.text === "__proto__" &&
    property.initializer.kind === ts.SyntaxKind.NullKeyword
  );
}

/** A key that is a literal allowed name or that is a number whatever the values are. */
export function safeKey(ctx: PartContext, key: ts.Expression): boolean {
  const node = unwrap(key);
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return !badMemberName(node.text);
  return numeric(ctx, node, 0);
}

const numberOperators = new Set([
  ts.SyntaxKind.MinusToken,
  ts.SyntaxKind.AsteriskToken,
  ts.SyntaxKind.AsteriskAsteriskToken,
  ts.SyntaxKind.SlashToken,
  ts.SyntaxKind.PercentToken,
  ts.SyntaxKind.AmpersandToken,
  ts.SyntaxKind.BarToken,
  ts.SyntaxKind.CaretToken,
  ts.SyntaxKind.LessThanLessThanToken,
  ts.SyntaxKind.GreaterThanGreaterThanToken,
  ts.SyntaxKind.GreaterThanGreaterThanGreaterThanToken,
]);
const unaryNumber = [ts.SyntaxKind.MinusToken, ts.SyntaxKind.PlusToken, ts.SyntaxKind.TildeToken];

/** True only when the expression evaluates to a number (or a bigint) at run time, whatever its inputs. */
export function numeric(ctx: PartContext, key: ts.Expression, depth: number): boolean {
  const node = unwrap(key);
  if (depth > 8) return false;
  if (ts.isNumericLiteral(node)) return true;
  if (ts.isPrefixUnaryExpression(node)) return unaryNumber.includes(node.operator);
  if (ts.isBinaryExpression(node)) {
    if (numberOperators.has(node.operatorToken.kind)) return true;
    return (
      node.operatorToken.kind === ts.SyntaxKind.PlusToken &&
      numeric(ctx, node.left, depth + 1) &&
      numeric(ctx, node.right, depth + 1)
    );
  }
  if (ts.isConditionalExpression(node))
    return numeric(ctx, node.whenTrue, depth + 1) && numeric(ctx, node.whenFalse, depth + 1);
  if (!ts.isIdentifier(node)) return false;
  const binding = ctx.resolve(node);
  return (
    binding.kind === "local" &&
    binding.flavor === "const" &&
    !!binding.init &&
    numeric(ctx, binding.init, depth + 1)
  );
}

function hookUse(ctx: PartContext, call: ts.Node): boolean {
  const parent = call.parent;
  if (ts.isPropertyAccessExpression(parent) && parent.expression === call)
    return (kitHook.fields as readonly string[]).includes(parent.name.text);
  if (
    !ts.isVariableDeclaration(parent) ||
    parent.initializer !== call ||
    !ts.isObjectBindingPattern(parent.name)
  )
    return false;
  return parent.name.elements.every((element) => {
    const key = element.propertyName ?? element.name;
    return (
      !element.dotDotDotToken &&
      ts.isIdentifier(element.name) &&
      ts.isIdentifier(key) &&
      (kitHook.fields as readonly string[]).includes(key.text)
    );
  });
}

/** Does this name (`x`, or `ns.x` for a namespace import) appear in a form its allowed use permits? */
function usedAs(
  ctx: PartContext,
  node: ts.Expression,
  use: Use | "hook" | "state",
  global: boolean,
): boolean {
  const parent = node.parent;
  const called = ts.isCallExpression(parent) && parent.expression === node;
  const passed = global && ts.isCallExpression(parent) && parent.arguments.includes(node);
  if (use === "value") return true;
  if (use === "hook") return called && hookUse(ctx, parent);
  // The call's own shape is reported by checkStateCall; here only "called, not passed around".
  if (use === "state") return called && (checkStateCall(ctx, parent), true);
  if (use === "call") return called || passed;
  if (use === "tag")
    return (ts.isJsxOpeningLikeElement(parent) || ts.isJsxClosingElement(parent)) && parent.tagName === node;
  if (use.call && (called || passed)) return true;
  return (
    ts.isPropertyAccessExpression(parent) &&
    parent.expression === node &&
    use.members.includes(parent.name.text)
  );
}

export function useOfImport(module: ModuleKey, name: string): Use | "hook" | "state" | undefined {
  if (module === "kit" && name === kitHook.name) return "hook";
  if (module === "kit" && name === kitState.name) return "state";
  return useOf(module, name);
}

/** `ns.Name` for `import * as ns`: the member's name and the node that stands for it, or nothing. */
export function namespaceMember(id: ts.Identifier) {
  const parent = id.parent;
  return ts.isPropertyAccessExpression(parent) && parent.expression === id && ts.isIdentifier(parent.name)
    ? { name: parent.name.text, node: parent }
    : undefined;
}

/** Every identifier read by the part resolves to a local, an allowed import or an allowed global, used as allowed. */
export function checkReference(ctx: PartContext, id: ts.Identifier) {
  const binding = ctx.resolve(id);
  if (binding.kind === "local") {
    if (binding.flavor === "other")
      return fail(
        ctx,
        id,
        "syntax",
        `"${id.text}" is bound by something other than a variable, parameter or function`,
      );
    if (isView(ctx, binding.declaration))
      fail(ctx, id, "alias", `the view ${ctx.id} may not be used inside the part`);
    if (isStateHandle(ctx, binding.declaration) && !handleUseAllowed(ctx, id))
      fail(ctx, id, "hook", `the handle "${id.text}" is only given to <${kitState.tag} local>`);
    return;
  }
  if (binding.kind === "global") {
    const use = Object.hasOwn(allowedGlobals, binding.name) ? allowedGlobals[binding.name] : undefined;
    if (!use) return fail(ctx, id, "global", `global "${binding.name}" is not allowed`);
    if (!usedAs(ctx, id, use, true))
      fail(ctx, id, "alias", `global "${binding.name}" used in a way not allowed`);
    return;
  }
  const key = moduleKey(binding.module, ctx.file, ctx.id);
  if (!key || binding.typeOnly)
    return fail(ctx, id, "import", `"${binding.name}" is not an allowed value import`);
  const member = binding.name === "*" ? namespaceMember(id) : { name: binding.name, node: id };
  if (!member) return fail(ctx, id, "alias", `namespace "${id.text}" may only be read as ${id.text}.Name`);
  const use = useOfImport(key, member.name);
  if (!use) return fail(ctx, id, "import", `"${member.name}" is not an allowed value import`);
  if (!usedAs(ctx, member.node, use, false))
    fail(ctx, id, use === "hook" || use === "state" ? "hook" : "alias", aliasReason(member.name, use));
}

function aliasReason(name: string, use: Use | "hook" | "state") {
  if (use === "state") return `${name}() may only be called, as const [value, handle] = ${name}(initial)`;
  if (use === "hook")
    return `${name}() may only be read for ${kitHook.fields.join(", ")}, straight off the call`;
  if (use === "call") return `"${name}" may only be called`;
  if (use === "tag") return `"${name}" may only be drawn as a JSX tag`;
  return `"${name}" may only be read for ${typeof use === "object" ? use.members.join(", ") : "its members"}`;
}
