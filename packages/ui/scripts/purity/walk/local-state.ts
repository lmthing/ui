import ts from "typescript";
import { kitState, wordLiteral } from "../allowed";
import { fail, unwrap, type PartContext } from "./context";
import { moduleKey } from "./imports";

/**
 * Contained state (trial parts T6, behaviour tier 2). A part may hold a value that lives inside it, through one
 * kit hook only, in one shape: `const [open, toggle] = useKitState(false)` (or a word literal), as a statement of a
 * PascalCase function's body before anything but other `const` declarations, so React calls it the same way every
 * time. The value is read freely; the handle is only ever the `local` attribute of `<KitSwitch>`.
 */
function isStateCallee(ctx: PartContext, callee: ts.Expression): boolean {
  const node = unwrap(callee);
  const id = ts.isPropertyAccessExpression(node) ? node.expression : node;
  if (!ts.isIdentifier(id)) return false;
  const binding = ctx.resolve(id);
  if (binding.kind !== "import" || binding.typeOnly) return false;
  if (moduleKey(binding.module, ctx.file, ctx.id) !== "kit") return false;
  const name = ts.isPropertyAccessExpression(node) ? node.name.text : binding.name;
  return binding.name === "*"
    ? ts.isPropertyAccessExpression(node) && name === kitState.name
    : name === kitState.name;
}

function component(node: ts.Node): node is ts.FunctionDeclaration {
  return (
    ts.isFunctionDeclaration(node) &&
    !!node.name &&
    /^[A-Z]/.test(node.name.text) &&
    ts.isSourceFile(node.parent)
  );
}

/** Is this call of `useKitState` in the one allowed shape? Reports why not. */
export function checkStateCall(ctx: PartContext, call: ts.CallExpression): boolean {
  const declaration = call.parent;
  const list = ts.isVariableDeclaration(declaration) ? declaration.parent : undefined;
  const statement = list?.parent;
  const block = statement?.parent;
  const shape =
    ts.isVariableDeclaration(declaration) &&
    declaration.initializer === call &&
    ts.isArrayBindingPattern(declaration.name) &&
    declaration.name.elements.length === 2 &&
    declaration.name.elements.every(
      (element) =>
        ts.isBindingElement(element) &&
        !element.dotDotDotToken &&
        !element.initializer &&
        ts.isIdentifier(element.name),
    ) &&
    !!list &&
    (list.flags & ts.NodeFlags.Const) !== 0;
  if (!shape)
    return reason(ctx, call, "useKitState() is only `const [value, handle] = useKitState(initial)`");
  const initial = call.arguments.length === 1 ? unwrap(call.arguments[0]!) : undefined;
  const literal =
    !!initial &&
    (initial.kind === ts.SyntaxKind.TrueKeyword ||
      initial.kind === ts.SyntaxKind.FalseKeyword ||
      (ts.isStringLiteral(initial) && wordLiteral.test(initial.text)));
  if (!literal) return reason(ctx, call, "useKitState() starts from true, false or one fixed word");
  const placed =
    !!statement &&
    !!block &&
    ts.isVariableStatement(statement) &&
    ts.isBlock(block) &&
    component(block.parent) &&
    block.statements
      .slice(0, block.statements.indexOf(statement))
      .every((before) => ts.isVariableStatement(before));
  if (!placed)
    return reason(
      ctx,
      call,
      "useKitState() is a statement of a component's body, before anything but const declarations",
    );
  if (call.typeArguments?.length) return reason(ctx, call, "useKitState() takes no type arguments");
  return true;
}

function reason(ctx: PartContext, node: ts.Node, text: string) {
  fail(ctx, node, "hook", text);
  return false;
}

/** A name bound as the handle of a `useKitState` call: the second element of its array pattern. */
export function isStateHandle(ctx: PartContext, declaration: ts.Node): boolean {
  if (!ts.isBindingElement(declaration) || !ts.isArrayBindingPattern(declaration.parent)) return false;
  const pattern = declaration.parent;
  const variable = pattern.parent;
  return (
    pattern.elements.indexOf(declaration) === 1 &&
    ts.isVariableDeclaration(variable) &&
    !!variable.initializer &&
    ts.isCallExpression(unwrap(variable.initializer)) &&
    isStateCallee(ctx, (unwrap(variable.initializer) as ts.CallExpression).expression)
  );
}

/** The handle's one use: `<KitSwitch local={handle}>`, the name alone. */
export function handleUseAllowed(ctx: PartContext, id: ts.Identifier): boolean {
  const expression = id.parent;
  const attribute = expression?.parent;
  const tag = attribute?.parent?.parent;
  return (
    ts.isJsxExpression(expression) &&
    expression.expression === id &&
    ts.isJsxAttribute(attribute) &&
    ts.isIdentifier(attribute.name) &&
    attribute.name.text === kitState.attribute &&
    !!tag &&
    ts.isJsxOpeningLikeElement(tag) &&
    tagName(ctx, tag.tagName) === kitState.tag
  );
}

/** `local` takes only a handle, and only on `KitSwitch`. */
export function checkLocalAttribute(
  ctx: PartContext,
  node: ts.Node,
  tag: ts.JsxTagNameExpression | undefined,
  value: ts.Expression | undefined,
) {
  const id = value && unwrap(value);
  const handle = !!id && ts.isIdentifier(id) && id === value && isLocalHandle(ctx, id);
  if (!tag || tagName(ctx, tag) !== kitState.tag || !handle)
    fail(ctx, node, "jsx-attr", `"local" is only a useKitState handle, given straight to <${kitState.tag}>`);
}

function isLocalHandle(ctx: PartContext, id: ts.Identifier) {
  const binding = ctx.resolve(id);
  return binding.kind === "local" && isStateHandle(ctx, binding.declaration);
}

/** The kit name a tag draws: `kit.Name`, or the imported name behind an identifier (never an alias's own text). */
function tagName(ctx: PartContext, tag: ts.JsxTagNameExpression) {
  if (ts.isPropertyAccessExpression(tag)) return tag.name.text;
  if (!ts.isIdentifier(tag)) return "";
  const binding = ctx.resolve(tag);
  return binding.kind === "import" && moduleKey(binding.module, ctx.file, ctx.id) === "kit"
    ? binding.name
    : "";
}
