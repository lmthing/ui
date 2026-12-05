import ts from "typescript";
import { fail, unwrap, type PartContext } from "./context";
import { isView } from "./references";

const narrowing = ["slice", "filter", "toSorted", "toReversed", "at", "find"];

/** The root of `a.b[0].c` or `a.slice(1)[0]`, or nothing when the chain builds or computes anything. */
function chainRoot(value: ts.Expression, calls: boolean): ts.Identifier | undefined {
  const node = unwrap(value);
  if (ts.isIdentifier(node)) return node;
  if (ts.isPropertyAccessExpression(node) && ts.isIdentifier(node.name))
    return chainRoot(node.expression, calls);
  if (ts.isElementAccessExpression(node) && ts.isNumericLiteral(unwrap(node.argumentExpression)))
    return chainRoot(node.expression, calls);
  if (calls && ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression))
    if (narrowing.includes(node.expression.name.text)) return chainRoot(node.expression.expression, calls);
  return undefined;
}

function owner(node: ts.Node): ts.SignatureDeclaration | undefined {
  for (let at = node.parent; at && !ts.isSourceFile(at); at = at.parent)
    if (ts.isFunctionLike(at) && !ts.isTypeNode(at)) return at;
  return undefined;
}

/** `x.k` where `const x = { k: v }`: the literal's own `v`, read without running anything. */
function literalMember(ctx: PartContext, node: ts.Expression): ts.Expression | undefined {
  if (!ts.isPropertyAccessExpression(node) || !ts.isIdentifier(node.expression)) return undefined;
  const binding = ctx.resolve(node.expression);
  const init =
    binding.kind === "local" && binding.flavor === "const" && binding.init ? unwrap(binding.init) : undefined;
  if (!init || !ts.isObjectLiteralExpression(init)) return undefined;
  const found = init.properties.find(
    (property) =>
      ts.isPropertyAssignment(property) &&
      (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) &&
      property.name.text === node.name.text,
  );
  return found && ts.isPropertyAssignment(found) ? found.initializer : undefined;
}

/** Passed along, not made here: a parameter, or a const that is itself fixed or only passed along. */
function passedAlong(
  ctx: PartContext,
  value: ts.Expression,
  literal: RegExp | undefined,
  depth: number,
): boolean {
  const member = literalMember(ctx, value);
  if (member) return fixedOrPassed(ctx, member, literal, depth + 1);
  const root = chainRoot(value, true);
  if (!root || depth > 8) return false;
  const binding = ctx.resolve(root);
  if (binding.kind === "global") return root.text === "undefined";
  if (binding.kind !== "local") return false;
  if (binding.flavor === "param") return true;
  const source = binding.init ?? binding.from;
  const literalHere = root === unwrap(value) ? literal : undefined;
  return binding.flavor === "const" && !!source && fixedOrPassed(ctx, source, literalHere, depth + 1);
}

/** A literal matching `literal`, nothing, or a value passed along unchanged; never a string built in code. */
export function fixedOrPassed(
  ctx: PartContext,
  value: ts.Expression,
  literal: RegExp | undefined,
  depth = 0,
): boolean {
  const node = unwrap(value);
  if (depth > 8) return false;
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return !!literal?.test(node.text);
  if (node.kind === ts.SyntaxKind.NullKeyword || node.kind === ts.SyntaxKind.FalseKeyword) return true;
  if (ts.isConditionalExpression(node))
    return (
      fixedOrPassed(ctx, node.whenTrue, literal, depth + 1) &&
      fixedOrPassed(ctx, node.whenFalse, literal, depth + 1)
    );
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (op === ts.SyntaxKind.AmpersandAmpersandToken)
      return fixedOrPassed(ctx, node.right, literal, depth + 1);
    if (op === ts.SyntaxKind.QuestionQuestionToken || op === ts.SyntaxKind.BarBarToken)
      return (
        fixedOrPassed(ctx, node.left, literal, depth + 1) &&
        fixedOrPassed(ctx, node.right, literal, depth + 1)
      );
    return false;
  }
  return passedAlong(ctx, node, literal, depth);
}

/** An event handler only forwards a handler the host gave the view: `onX={onPick}` or `onX={() => onPick(id)}`. */
export function checkHandler(ctx: PartContext, node: ts.Node, value?: ts.Expression) {
  const fn = value && unwrap(value);
  if (fn && fromViewParam(ctx, fn)) return;
  if (fn && ts.isArrowFunction(fn) && fn.parameters.length === 0 && !fn.modifiers?.length) {
    const only = ts.isBlock(fn.body) && fn.body.statements.length === 1 ? fn.body.statements[0] : undefined;
    const body = ts.isBlock(fn.body)
      ? only && ts.isExpressionStatement(only)
        ? only.expression
        : undefined
      : fn.body;
    const call = body && unwrap(body);
    if (call && ts.isCallExpression(call) && fromViewParam(ctx, call.expression)) return;
  }
  fail(ctx, node, "jsx-handler", "an event handler may only pass on, or call, a handler given to the view");
}

/** Rooted at a parameter of the view itself: something the host handed in, never a function of the part. */
function fromViewParam(ctx: PartContext, value: ts.Expression) {
  const root = chainRoot(value, false);
  const binding = root && ctx.resolve(root);
  if (!binding || binding.kind !== "local" || binding.flavor !== "param") return false;
  const fn = owner(binding.declaration);
  return !!fn && isView(ctx, fn);
}
