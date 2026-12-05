import ts from "typescript";
import { forbiddenKeyPattern, forbiddenMembers, sinkAttributes, sinkLiteral } from "../allowed";
import { fail, kindName, unwrap, type PartContext } from "./context";
import { checkAssignment, mutator, visitCall, visitNew } from "./calls";
import { visitJsx } from "./jsx";
import { badMemberName, checkReference, isNullProto, nullTable, safeKey } from "./references";
import { checkModifiers, visitStatement } from "./statements";

type FunctionNode = ts.FunctionDeclaration | ts.FunctionExpression | ts.ArrowFunction | ts.MethodDeclaration;

export function visitFunction(ctx: PartContext, node: FunctionNode) {
  checkModifiers(ctx, node);
  if (node.asteriskToken) fail(ctx, node, "syntax", "generators are not allowed");
  for (const parameter of node.parameters) {
    if (ts.isIdentifier(parameter.name) && parameter.name.text === "this")
      fail(ctx, parameter, "syntax", "`this` parameters are not allowed");
    visitBindingName(ctx, parameter.name, parameter.initializer);
    if (parameter.initializer) visitExpression(ctx, parameter.initializer);
  }
  if (!node.body) return;
  if (ts.isBlock(node.body)) visitStatement(ctx, node.body);
  else visitExpression(ctx, node.body);
}

/** Destructuring reads properties: the same name rules as `a.b` and `a[k]` apply. */
export function visitBindingName(ctx: PartContext, name: ts.BindingName, _init?: ts.Expression): void {
  if (ts.isIdentifier(name)) return;
  for (const element of name.elements) {
    if (ts.isOmittedExpression(element)) continue;
    const key = element.propertyName;
    if (ts.isObjectBindingPattern(name) && !element.dotDotDotToken) {
      if (key && ts.isComputedPropertyName(key)) {
        if (!safeKey(ctx, key.expression))
          fail(ctx, key, "computed", "destructuring with a computed key that is not a safe literal");
        visitExpression(ctx, key.expression);
      } else {
        const text = key
          ? ts.isIdentifier(key) || ts.isStringLiteral(key)
            ? key.text
            : ""
          : (element.name as ts.Identifier).text;
        if (badMemberName(text)) fail(ctx, element, "member", `property "${text}" may not be read`);
        if (sinkAttributes.includes(text) && element.initializer) checkSinkDefault(ctx, element.initializer);
      }
    }
    if (element.initializer) visitExpression(ctx, element.initializer);
    visitBindingName(ctx, element.name);
  }
}

function checkSinkDefault(ctx: PartContext, init: ts.Expression) {
  const node = unwrap(init);
  if (!(ts.isStringLiteral(node) && sinkLiteral.test(node.text)))
    fail(ctx, init, "sink", "a default for a photo or link prop must be a fixed asset or screen id");
}

/**
 * Object keys are names other code may read (zod reads every shape key, inherited ones too), so a key follows the
 * same rule as `a.b`: a literal allowed name or a number. The one exception is `__proto__: null`.
 */
function checkKey(ctx: PartContext, property: ts.ObjectLiteralElementLike) {
  if (isNullProto(property)) return;
  const name = property.name;
  if (!name) return;
  if (ts.isComputedPropertyName(name)) {
    if (!safeKey(ctx, name.expression))
      fail(ctx, name, "computed", "a computed object key needs a number or a literal allowed name");
    return visitExpression(ctx, name.expression);
  }
  const text =
    ts.isIdentifier(name) || ts.isStringLiteral(name) || ts.isNumericLiteral(name) ? name.text : "";
  if (
    !ts.isNumericLiteral(name) &&
    (forbiddenMembers.includes(text) || forbiddenKeyPattern.test(text) || !text)
  )
    fail(ctx, name, "member", `object key "${text || name.getText(ctx.ast)}" is not an allowed name`);
}

function visitObject(ctx: PartContext, node: ts.ObjectLiteralExpression) {
  for (const property of node.properties) {
    if (ts.isPropertyAssignment(property) || ts.isMethodDeclaration(property)) {
      checkKey(ctx, property);
      if (ts.isPropertyAssignment(property)) visitExpression(ctx, property.initializer);
      else visitFunction(ctx, property);
    } else if (ts.isShorthandPropertyAssignment(property)) {
      if (property.objectAssignmentInitializer)
        fail(ctx, property, "syntax", "shorthand initialisers are not allowed");
      checkKey(ctx, property);
      checkReference(ctx, property.name);
    } else if (ts.isSpreadAssignment(property)) visitExpression(ctx, property.expression);
    else fail(ctx, property, "syntax", `${kindName(property)} (getters and setters) are not allowed`);
  }
}

function visitMember(ctx: PartContext, node: ts.PropertyAccessExpression | ts.ElementAccessExpression) {
  if (ts.isPropertyAccessExpression(node)) {
    if (ts.isPrivateIdentifier(node.name)) fail(ctx, node.name, "syntax", "private names are not allowed");
    else if (badMemberName(node.name.text))
      fail(ctx, node.name, "member", `property "${node.name.text}" may not be read`);
    else if (
      mutator(node.name.text) &&
      !(ts.isCallExpression(node.parent) && node.parent.expression === node)
    )
      fail(
        ctx,
        node.name,
        "call",
        `.${node.name.text} may only be called directly, on a value the part made`,
      );
  } else {
    if (!safeKey(ctx, node.argumentExpression) && !nullTable(ctx, node.expression))
      fail(
        ctx,
        node.argumentExpression,
        "computed",
        "computed access needs a number, a literal allowed name, or a `{ __proto__: null }` const table",
      );
    visitExpression(ctx, node.argumentExpression);
  }
  visitExpression(ctx, node.expression);
}

const banned: Partial<Record<ts.SyntaxKind, string>> = {
  [ts.SyntaxKind.ThisKeyword]: "`this` is not allowed",
  [ts.SyntaxKind.SuperKeyword]: "`super` is not allowed",
  [ts.SyntaxKind.MetaProperty]: "`import.meta` and `new.target` are not allowed",
  [ts.SyntaxKind.AwaitExpression]: "`await` is not allowed",
  [ts.SyntaxKind.YieldExpression]: "`yield` is not allowed",
  [ts.SyntaxKind.DeleteExpression]: "`delete` is not allowed",
  [ts.SyntaxKind.VoidExpression]: "`void` is not allowed",
  [ts.SyntaxKind.TaggedTemplateExpression]: "tagged templates are not allowed",
  [ts.SyntaxKind.ClassExpression]: "classes are not allowed",
  [ts.SyntaxKind.TypeAssertionExpression]: "angle-bracket assertions are not allowed",
};

function visitOperator(ctx: PartContext, node: ts.BinaryExpression) {
  const op = node.operatorToken.kind;
  if (op === ts.SyntaxKind.InstanceOfKeyword) fail(ctx, node, "syntax", "`instanceof` is not allowed");
  if (op >= ts.SyntaxKind.FirstAssignment && op <= ts.SyntaxKind.LastAssignment)
    checkAssignment(ctx, node.left);
  visitExpression(ctx, node.left);
  visitExpression(ctx, node.right);
}

export function visitExpression(ctx: PartContext, node: ts.Expression): void {
  const reason = banned[node.kind];
  if (reason) return fail(ctx, node, "syntax", reason);
  if (ts.isIdentifier(node)) return checkReference(ctx, node);
  if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node))
    return visitMember(ctx, node);
  if (ts.isCallExpression(node)) return visitCall(ctx, node);
  if (ts.isNewExpression(node)) return visitNew(ctx, node);
  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) return visitFunction(ctx, node);
  if (ts.isBinaryExpression(node)) return visitOperator(ctx, node);
  if (ts.isPrefixUnaryExpression(node) || ts.isPostfixUnaryExpression(node)) {
    const op = node.operator;
    if (op === ts.SyntaxKind.PlusPlusToken || op === ts.SyntaxKind.MinusMinusToken)
      checkAssignment(ctx, node.operand);
    return visitExpression(ctx, node.operand);
  }
  if (ts.isObjectLiteralExpression(node)) return visitObject(ctx, node);
  if (ts.isArrayLiteralExpression(node)) return node.elements.forEach((child) => visitExpression(ctx, child));
  if (ts.isTemplateExpression(node))
    return node.templateSpans.forEach((span) => visitExpression(ctx, span.expression));
  if (ts.isConditionalExpression(node)) {
    [node.condition, node.whenTrue, node.whenFalse].forEach((child) => visitExpression(ctx, child));
    return;
  }
  if (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node))
    return visitJsx(ctx, node);
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isNonNullExpression(node) ||
    ts.isTypeOfExpression(node) ||
    ts.isSpreadElement(node) ||
    ts.isExpressionWithTypeArguments(node)
  )
    return visitExpression(ctx, node.expression);
  if (literalKinds.has(node.kind) || ts.isOmittedExpression(node)) return;
  fail(ctx, node, "syntax", `${kindName(node)} is not allowed in a part`);
}

const literalKinds = new Set([
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NumericLiteral,
  ts.SyntaxKind.BigIntLiteral,
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.RegularExpressionLiteral,
  ts.SyntaxKind.TrueKeyword,
  ts.SyntaxKind.FalseKeyword,
  ts.SyntaxKind.NullKeyword,
]);
