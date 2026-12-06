import ts from "typescript";
import {
  allowedAttributes,
  bannedAttributes,
  kitState,
  sinkAttributes,
  sinkLiteral,
  wordAttributes,
  wordLiteral,
} from "../allowed";
import { fail, unwrap, type PartContext } from "./context";
import { visitExpression } from "./expressions";
import { moduleKey, useOf } from "./imports";
import { isView } from "./references";
import { checkLocalAttribute } from "./local-state";
import { checkHandler, fixedOrPassed } from "./sinks";

type Tag = "kit" | "local";

function localComponent(declaration: ts.Node, init?: ts.Expression) {
  if (ts.isFunctionDeclaration(declaration)) return true;
  const value = init && unwrap(init);
  return !!value && (ts.isArrowFunction(value) || ts.isFunctionExpression(value));
}

function namespaceTag(ctx: PartContext, tag: ts.JsxTagNameExpression): boolean {
  if (!ts.isPropertyAccessExpression(tag) || !ts.isIdentifier(tag.expression) || !ts.isIdentifier(tag.name))
    return false;
  const binding = ctx.resolve(tag.expression);
  if (binding.kind !== "import" || binding.name !== "*" || binding.typeOnly) return false;
  const key = moduleKey(binding.module, ctx.file, ctx.id);
  return !!key && useOf(key, tag.name.text) === "tag";
}

function tagKind(ctx: PartContext, tag: ts.JsxTagNameExpression): Tag | undefined {
  if (namespaceTag(ctx, tag)) return "kit";
  if (!ts.isIdentifier(tag))
    return void fail(ctx, tag, "jsx-tag", `<${tag.getText(ctx.ast)}> is not an allowed tag`);
  if (/^[a-z]/.test(tag.text))
    return void fail(ctx, tag, "jsx-tag", `raw element <${tag.text}> is not allowed`);
  const binding = ctx.resolve(tag);
  if (binding.kind === "import") {
    const key = moduleKey(binding.module, ctx.file, ctx.id);
    if (key && !binding.typeOnly && useOf(key, binding.name) === "tag") return "kit";
  } else if (binding.kind === "local" && binding.moduleLevel && !isView(ctx, binding.declaration)) {
    if (
      binding.flavor === "function" ||
      (binding.flavor === "const" && localComponent(binding.declaration, binding.init))
    )
      return "local";
  }
  fail(ctx, tag, "jsx-tag", `<${tag.text}> is not an allowed kit tag or a component of this part`);
}

function checkAttribute(
  ctx: PartContext,
  tag: Tag | undefined,
  name: string,
  node: ts.Node,
  value?: ts.Expression,
  tagName?: ts.JsxTagNameExpression,
) {
  if (bannedAttributes.includes(name))
    return fail(ctx, node, "jsx-attr", `attribute "${name}" is not allowed`);
  if (name === kitState.attribute) return checkLocalAttribute(ctx, node, tagName, value);
  if (tag === "kit" && !allowedAttributes.includes(name))
    fail(ctx, node, "jsx-attr", `attribute "${name}" is not on the allowed list for kit tags`);
  if (/^on[A-Z]/.test(name)) checkHandler(ctx, node, value);
  else if (tag === "kit" && value && functionValue(ctx, value))
    fail(
      ctx,
      node,
      "jsx-attr",
      `"${name}" is given a function: the kit could call it with values the part cannot name`,
    );
  const fixed = sinkAttributes.includes(name)
    ? sinkLiteral
    : wordAttributes.includes(name)
      ? wordLiteral
      : undefined;
  if (fixed && !(value && fixedOrPassed(ctx, value, fixed)))
    fail(
      ctx,
      node,
      "sink",
      `"${name}" must be a fixed value or one passed along unchanged, never built in the part`,
    );
}

function attributeValue(attribute: ts.JsxAttribute): ts.Expression | undefined {
  const init = attribute.initializer;
  if (!init) return undefined;
  if (ts.isJsxExpression(init)) return init.expression;
  return init;
}

/** The named attributes a spread can set, when every branch is a literal object (or nothing); else undefined. */
function spreadShape(
  ctx: PartContext,
  value: ts.Expression,
  depth = 0,
): [string, ts.Node, ts.Expression][] | undefined {
  const node = unwrap(value);
  if (depth > 8) return undefined;
  if (node.kind === ts.SyntaxKind.FalseKeyword || node.kind === ts.SyntaxKind.NullKeyword) return [];
  if (ts.isConditionalExpression(node)) return joined(ctx, [node.whenTrue, node.whenFalse], depth);
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (op === ts.SyntaxKind.AmpersandAmpersandToken) return spreadShape(ctx, node.right, depth + 1);
    if (op === ts.SyntaxKind.BarBarToken || op === ts.SyntaxKind.QuestionQuestionToken)
      return joined(ctx, [node.left, node.right], depth);
    return undefined;
  }
  if (ts.isIdentifier(node)) {
    const binding = ctx.resolve(node);
    if (binding.kind === "global" && node.text === "undefined") return [];
    return binding.kind === "local" && binding.flavor === "const" && binding.init
      ? spreadShape(ctx, binding.init, depth + 1)
      : undefined;
  }
  if (!ts.isObjectLiteralExpression(node)) return undefined;
  const shape: [string, ts.Node, ts.Expression][] = [];
  for (const property of node.properties) {
    if (ts.isShorthandPropertyAssignment(property)) shape.push([property.name.text, property, property.name]);
    else if (
      ts.isPropertyAssignment(property) &&
      (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))
    )
      shape.push([property.name.text, property, property.initializer]);
    else if (ts.isSpreadAssignment(property)) {
      const inner = spreadShape(ctx, property.expression, depth + 1);
      if (!inner) return undefined;
      shape.push(...inner);
    } else return undefined;
  }
  return shape;
}

function joined(ctx: PartContext, values: ts.Expression[], depth: number) {
  const shapes = values.map((value) => spreadShape(ctx, value, depth + 1));
  return shapes.every((shape) => shape !== undefined) ? shapes.flat() : undefined;
}

function visitSpread(ctx: PartContext, tag: Tag | undefined, spread: ts.JsxSpreadAttribute) {
  visitExpression(ctx, spread.expression);
  if (tag === "local") return;
  const shape = spreadShape(ctx, spread.expression);
  if (!shape)
    return fail(
      ctx,
      spread,
      "jsx-attr",
      "a spread into a kit tag must be a literal object, so its attributes are known",
    );
  for (const [name, node, value] of shape) checkAttribute(ctx, tag, name, node, value);
}

function visitOpening(ctx: PartContext, node: ts.JsxOpeningLikeElement): Tag | undefined {
  const tag = tagKind(ctx, node.tagName);
  for (const attribute of node.attributes.properties) {
    if (ts.isJsxSpreadAttribute(attribute)) {
      visitSpread(ctx, tag, attribute);
      continue;
    }
    if (!ts.isIdentifier(attribute.name)) {
      fail(ctx, attribute, "jsx-attr", "namespaced attributes are not allowed");
      continue;
    }
    const value = attributeValue(attribute);
    checkAttribute(ctx, tag, attribute.name.text, attribute, value, node.tagName);
    if (value) visitExpression(ctx, value);
  }
  return tag;
}

/** A function written in the part anywhere in a value: an arrow, a function expression, or a name bound to one. */
function functionValue(ctx: PartContext, value: ts.Expression, depth = 0): boolean {
  const node = unwrap(value);
  if (depth > 8) return false;
  const inner = (child: ts.Expression) => functionValue(ctx, child, depth + 1);
  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) return true;
  if (ts.isConditionalExpression(node)) return inner(node.whenTrue) || inner(node.whenFalse);
  if (ts.isBinaryExpression(node)) return inner(node.left) || inner(node.right);
  if (ts.isArrayLiteralExpression(node)) return node.elements.some(inner);
  if (ts.isSpreadElement(node) || ts.isSpreadAssignment(node)) return inner(node.expression);
  if (ts.isObjectLiteralExpression(node))
    return node.properties.some((property) =>
      ts.isMethodDeclaration(property)
        ? true
        : ts.isPropertyAssignment(property)
          ? inner(property.initializer)
          : ts.isShorthandPropertyAssignment(property)
            ? inner(property.name)
            : ts.isSpreadAssignment(property) && inner(property.expression),
    );
  if (!ts.isIdentifier(node)) return false;
  const binding = ctx.resolve(node);
  if (binding.kind !== "local") return false;
  if (binding.flavor === "function") return true;
  return !!binding.init && inner(binding.init);
}

function visitChild(ctx: PartContext, child: ts.JsxChild, tag?: Tag) {
  if (ts.isJsxText(child)) return;
  if (tag === "kit" && ts.isJsxExpression(child) && child.expression && functionValue(ctx, child.expression))
    fail(
      ctx,
      child,
      "jsx-attr",
      "a kit tag is given a function as a child: the kit could call it with values the part cannot name",
    );
  if (ts.isJsxExpression(child)) return void (child.expression && visitExpression(ctx, child.expression));
  visitJsx(ctx, child);
}

export function visitJsx(ctx: PartContext, node: ts.JsxChild | ts.JsxFragment): void {
  if (ts.isJsxSelfClosingElement(node)) return void visitOpening(ctx, node);
  if (ts.isJsxElement(node)) {
    const tag = visitOpening(ctx, node.openingElement);
    return node.children.forEach((child) => visitChild(ctx, child, tag));
  }
  if (ts.isJsxFragment(node)) return node.children.forEach((child) => visitChild(ctx, child));
  visitChild(ctx, node);
}
