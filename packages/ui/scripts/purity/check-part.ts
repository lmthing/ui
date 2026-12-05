import { basename } from "node:path";
import ts from "typescript";
import { checkStyles } from "../rules";
import { checkPrompt } from "./prompt";
import { bindPart, checkMeta, fail, visitTopLevel, type PartContext, type PurityFinding } from "./walk";

export type PartSource = {
  /** Path of the part's `.tsx` file; its base name is the component id. */
  file: string;
  source: string;
  /** The part's `.prompt.md` text. Required: a part without its prompt fails. */
  prompt: string | undefined;
};

/** Comments the compiler or bundler obeys: they could swap the JSX runtime or pull in files. */
const directives = /@jsx(?:ImportSource|Runtime|Frag)?\b|sourceMappingURL|@ts-|^\s*\/\/\/\s*</m;

function checkTree(ctx: PartContext) {
  const { ast } = ctx;
  if (directives.test(ast.text))
    fail(ctx, ast, "syntax", "compiler or bundler directives in comments are not allowed");
  for (const statement of ast.statements) visitTopLevel(ctx, statement);
  const view = ast.statements.some(
    (node) =>
      ts.isFunctionDeclaration(node) &&
      node.name?.text === ctx.id &&
      node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword),
  );
  if (!view) fail(ctx, ast, "top-level", `a part exports its view as \`export function ${ctx.id}\``);
  checkMeta(ctx);
  const styles = (node: ts.Node) => {
    const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1;
    for (const issue of checkStyles("", ctx.file, node, line))
      ctx.findings.push({ file: ctx.file, line: issue.line, rule: "style", reason: issue.detail });
    ts.forEachChild(node, styles);
  };
  styles(ast);
}

/**
 * Pass or fail one part as looks only: values in, kit pieces and theme tokens out.
 * Returns every finding; an empty list is a pass. Anything the check does not recognise is a finding.
 */
export function checkPart({ file, source, prompt }: PartSource): PurityFinding[] {
  const id = basename(file).replace(/\.tsx$/, "");
  const findings: PurityFinding[] = [];
  if (!file.endsWith(".tsx") || !/^[A-Z][A-Za-z0-9]{0,63}$/.test(id))
    return [{ file, line: 1, rule: "parse", reason: "a part is one PascalCase .tsx file" }];
  const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const { resolve, syntaxErrors } = bindPart(file, ast);
  for (const error of syntaxErrors) {
    const line = error.start === undefined ? 1 : ast.getLineAndCharacterOfPosition(error.start).line + 1;
    findings.push({
      file,
      line,
      rule: "parse",
      reason: ts.flattenDiagnosticMessageText(error.messageText, " "),
    });
  }
  if (findings.length) return findings;
  checkTree({ file, id, ast, resolve, findings });
  if (prompt === undefined)
    findings.push({ file, line: 1, rule: "prompt", reason: "the part's .prompt.md is missing" });
  else findings.push(...checkPrompt(file.replace(/\.tsx$/, ".prompt.md"), prompt));
  return findings.sort((a, b) => a.line - b.line);
}

export const passes = (part: PartSource) => checkPart(part).length === 0;
export type { PurityFinding };
