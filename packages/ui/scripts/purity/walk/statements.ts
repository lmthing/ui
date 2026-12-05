import ts from "typescript";
import { fail, kindName, type PartContext } from "./context";
import { checkImport } from "./imports";
import { visitBindingName, visitExpression, visitFunction } from "./expressions";

/** Only `export` may modify a declaration: no `declare`, `default`, `async` or `abstract`. */
export function checkModifiers(ctx: PartContext, node: ts.Node) {
  const modifiers = ts.canHaveModifiers(node) ? (ts.getModifiers(node) ?? []) : [];
  for (const modifier of modifiers)
    if (modifier.kind !== ts.SyntaxKind.ExportKeyword)
      fail(ctx, modifier, "syntax", `modifier "${modifier.getText(ctx.ast)}" is not allowed`);
  if (ts.canHaveDecorators(node) && ts.getDecorators(node)?.length)
    fail(ctx, node, "syntax", "decorators are not allowed");
}

function visitVariables(ctx: PartContext, node: ts.VariableStatement, top: boolean) {
  checkModifiers(ctx, node);
  const kind = node.declarationList.flags & ts.NodeFlags.BlockScoped;
  if (kind === ts.NodeFlags.Using || kind === ts.NodeFlags.AwaitUsing)
    return fail(ctx, node, "syntax", "`using` declarations are not allowed");
  if (kind !== ts.NodeFlags.Const && (top || kind !== ts.NodeFlags.Let))
    fail(
      ctx,
      node,
      top ? "top-level" : "syntax",
      top ? "module state: only `const` at top level" : "`var` is not allowed",
    );
  for (const declaration of node.declarationList.declarations) {
    visitBindingName(ctx, declaration.name, declaration.initializer);
    if (declaration.initializer) visitExpression(ctx, declaration.initializer);
  }
}

/** Module top level: imports, `const` declarations, functions, types and nothing that runs on its own. */
export function visitTopLevel(ctx: PartContext, node: ts.Statement) {
  if (ts.isImportDeclaration(node)) return checkImport(ctx, node);
  if (ts.isVariableStatement(node)) return visitVariables(ctx, node, true);
  if (ts.isFunctionDeclaration(node)) return visitFunction(ctx, node);
  if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) return checkModifiers(ctx, node);
  if (ts.isExportDeclaration(node) && node.isTypeOnly && !node.moduleSpecifier) return;
  if (ts.isEmptyStatement(node)) return;
  fail(ctx, node, "top-level", `${kindName(node)} at module top level is not allowed`);
}

function visitLoop(ctx: PartContext, node: ts.ForStatement | ts.ForOfStatement) {
  if (ts.isForOfStatement(node) && node.awaitModifier)
    return fail(ctx, node, "syntax", "`for await` is not allowed");
  const init = ts.isForStatement(node) ? node.initializer : node.initializer;
  if (init && ts.isVariableDeclarationList(init)) {
    const kind = init.flags & ts.NodeFlags.BlockScoped;
    if (kind !== ts.NodeFlags.Const && kind !== ts.NodeFlags.Let)
      fail(ctx, init, "syntax", "only const and let loops are allowed");
    for (const declaration of init.declarations) {
      visitBindingName(ctx, declaration.name, declaration.initializer);
      if (declaration.initializer) visitExpression(ctx, declaration.initializer);
    }
  } else if (init) visitExpression(ctx, init);
  if (ts.isForStatement(node)) {
    if (node.condition) visitExpression(ctx, node.condition);
    if (node.incrementor) visitExpression(ctx, node.incrementor);
  } else visitExpression(ctx, node.expression);
  visitStatement(ctx, node.statement);
}

/** Statements inside a function body. */
export function visitStatement(ctx: PartContext, node: ts.Statement): void {
  if (ts.isBlock(node)) return node.statements.forEach((child) => visitStatement(ctx, child));
  if (ts.isVariableStatement(node)) return visitVariables(ctx, node, false);
  if (ts.isExpressionStatement(node)) return visitExpression(ctx, node.expression);
  if (ts.isReturnStatement(node)) return void (node.expression && visitExpression(ctx, node.expression));
  if (ts.isIfStatement(node)) {
    visitExpression(ctx, node.expression);
    visitStatement(ctx, node.thenStatement);
    return void (node.elseStatement && visitStatement(ctx, node.elseStatement));
  }
  if (ts.isForStatement(node) || ts.isForOfStatement(node)) return visitLoop(ctx, node);
  if (ts.isWhileStatement(node) || ts.isDoStatement(node)) {
    visitExpression(ctx, node.expression);
    return visitStatement(ctx, node.statement);
  }
  if (ts.isSwitchStatement(node)) {
    visitExpression(ctx, node.expression);
    for (const clause of node.caseBlock.clauses) {
      if (ts.isCaseClause(clause)) visitExpression(ctx, clause.expression);
      clause.statements.forEach((child) => visitStatement(ctx, child));
    }
    return;
  }
  if ((ts.isBreakStatement(node) || ts.isContinueStatement(node)) && !node.label) return;
  if (ts.isFunctionDeclaration(node)) return visitFunction(ctx, node);
  if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node) || ts.isEmptyStatement(node)) return;
  fail(ctx, node, "syntax", `${kindName(node)} is not allowed in a part`);
}
