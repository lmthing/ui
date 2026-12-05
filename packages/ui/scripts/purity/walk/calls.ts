import ts from "typescript";
import { allowedNew, mutatingMethods } from "../allowed";
import { fail, unwrap, type PartContext } from "./context";
import { visitExpression } from "./expressions";

/** Methods that change their receiver: the listed ones and every `setX` (Date, Map-like setters). */
export const mutator = (name: string) => mutatingMethods.includes(name) || /^set[A-Z]/.test(name);

/** A value the part made itself in this function: a literal, a `new` value, or a function-local const/let bound to one. */
export function owned(ctx: PartContext, value: ts.Expression, depth = 0): boolean {
  const node = unwrap(value);
  if (depth > 8) return false;
  if (ts.isArrayLiteralExpression(node) || ts.isObjectLiteralExpression(node) || ts.isNewExpression(node))
    return true;
  if (!ts.isIdentifier(node)) return false;
  const binding = ctx.resolve(node);
  return (
    binding.kind === "local" &&
    !binding.moduleLevel &&
    (binding.flavor === "const" || binding.flavor === "let") &&
    !!binding.init &&
    owned(ctx, binding.init, depth + 1)
  );
}

/** Only function-local `let` names, and members of values the part made in the same function, may change. */
export function checkAssignment(ctx: PartContext, target: ts.Expression) {
  const node = unwrap(target);
  if (ts.isIdentifier(node)) {
    const binding = ctx.resolve(node);
    if (binding.kind === "local" && binding.flavor === "let" && !binding.moduleLevel) return;
    return fail(
      ctx,
      node,
      "assign",
      `"${node.text}" may not be assigned: only a function-local let may change`,
    );
  }
  if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
    if (ts.isIdentifier(unwrap(node.expression)) && owned(ctx, node.expression)) return;
    return fail(ctx, node, "assign", "only values the part made in the same function may be changed");
  }
  fail(ctx, node, "assign", "destructuring assignment is not allowed");
}

export function visitCall(ctx: PartContext, node: ts.CallExpression) {
  const callee = node.expression;
  if (callee.kind === ts.SyntaxKind.ImportKeyword)
    return fail(ctx, node, "syntax", "dynamic import() is not allowed");
  if (callee.kind === ts.SyntaxKind.SuperKeyword) return fail(ctx, node, "syntax", "`super` is not allowed");
  const target = unwrap(callee);
  const method =
    ts.isPropertyAccessExpression(target) && ts.isIdentifier(target.name) ? target.name.text : "";
  if (mutator(method) && !owned(ctx, (target as ts.PropertyAccessExpression).expression))
    fail(ctx, target, "call", `.${method}() changes a value the part did not make in this function`);
  if (
    target.getText(ctx.ast) === "JSON.stringify" &&
    (node.arguments.length !== 1 || ts.isSpreadElement(node.arguments[0]!))
  )
    fail(
      ctx,
      node,
      "call",
      "JSON.stringify takes one argument: a replacer would walk values the part cannot name",
    );
  visitExpression(ctx, callee);
  node.arguments.forEach((argument) => visitExpression(ctx, argument));
}

export function visitNew(ctx: PartContext, node: ts.NewExpression) {
  const target = unwrap(node.expression);
  const root = ts.isPropertyAccessExpression(target) ? target.expression : target;
  const plain =
    ts.isIdentifier(root) &&
    (root === target || ts.isIdentifier((target as ts.PropertyAccessExpression).name));
  const name = plain && ctx.resolve(root).kind === "global" ? target.getText(ctx.ast) : undefined;
  if (!name || !allowedNew.includes(name))
    fail(ctx, node, "new", `new ${node.expression.getText(ctx.ast)} is not allowed`);
  else (node.arguments ?? []).forEach((argument) => visitExpression(ctx, argument));
}
