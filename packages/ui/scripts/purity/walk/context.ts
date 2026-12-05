import ts from "typescript";
import type { Binding } from "./scope";

export const ruleIds = [
  "parse",
  "syntax",
  "top-level",
  "import",
  "global",
  "alias",
  "member",
  "computed",
  "call",
  "new",
  "assign",
  "hook",
  "jsx-tag",
  "jsx-attr",
  "jsx-handler",
  "sink",
  "style",
  "prompt",
  "meta",
] as const;
export type PurityRule = (typeof ruleIds)[number];
export type PurityFinding = { file: string; line: number; rule: PurityRule; reason: string };

/** Everything one walk over one part needs: the tree, its bindings and the findings so far. */
export type PartContext = {
  file: string;
  id: string;
  ast: ts.SourceFile;
  resolve: (id: ts.Identifier) => Binding;
  findings: PurityFinding[];
};

export function fail(ctx: PartContext, node: ts.Node, rule: PurityRule, reason: string) {
  const line = ctx.ast.getLineAndCharacterOfPosition(node.getStart(ctx.ast)).line + 1;
  ctx.findings.push({ file: ctx.file, line, rule, reason });
}

export const kindName = (node: ts.Node) => ts.SyntaxKind[node.kind];

/** Strip wrappers that change nothing at run time: parentheses, `as`, `satisfies` and `!`. */
export function unwrap(node: ts.Expression): ts.Expression {
  if (
    ts.isParenthesizedExpression(node) ||
    ts.isAsExpression(node) ||
    ts.isSatisfiesExpression(node) ||
    ts.isNonNullExpression(node)
  )
    return unwrap(node.expression);
  return node;
}
