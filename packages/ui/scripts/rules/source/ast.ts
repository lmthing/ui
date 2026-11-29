import ts from "typescript";
import type { Violation } from "../config";
import { checkImport } from "./imports";
import { checkStyles } from "./styles";

export function checkSource(
  root: string,
  file: string,
  source: string,
  files: ReadonlySet<string>,
): Violation[] {
  if (!/\.(?:ts|tsx|mts)$/.test(file) || file.endsWith(".generated.ts")) return [];
  const ast = ts.createSourceFile(
    file,
    source,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const violations: Violation[] = [];
  const visit = (node: ts.Node) => {
    const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
    violations.push(...checkImport(file, node, files, line), ...checkStyles(root, file, node, line));
    ts.forEachChild(node, visit);
  };
  visit(ast);
  return violations;
}
