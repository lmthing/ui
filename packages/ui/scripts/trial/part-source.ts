import ts from "typescript";

/** The modules a trial part's browser module may require, and what the part's source calls them. */
export const viewScope = { "../kit": "@lmthing/ui/kit" } as const;
/** The JSX runtime the build adds; the host provides it with the kit. */
export const jsxRuntime = "react/jsx-runtime";

type Split = { source: string; imports: Record<string, string[]> };

function declared(statement: ts.Statement): ts.Identifier[] {
  if (ts.isFunctionDeclaration(statement)) return statement.name ? [statement.name] : [];
  if (!ts.isVariableStatement(statement)) return [];
  const names = (name: ts.BindingName): ts.Identifier[] =>
    ts.isIdentifier(name)
      ? [name]
      : name.elements.flatMap((entry) => (ts.isBindingElement(entry) ? names(entry.name) : []));
  return statement.declarationList.declarations.flatMap(({ name }) => names(name));
}

/** Value references only: type positions, property names and declared names are not uses. */
function uses(node: ts.Node, checker: ts.TypeChecker, found = new Set<ts.Symbol>()) {
  const visit = (child: ts.Node, parent: ts.Node) => {
    if (ts.isTypeNode(child) || ts.isTypeAliasDeclaration(child) || ts.isInterfaceDeclaration(child)) return;
    if (ts.isIdentifier(child)) {
      const named =
        (ts.isPropertyAccessExpression(parent) ||
          ts.isPropertyAssignment(parent) ||
          ts.isMethodDeclaration(parent) ||
          ts.isBindingElement(parent) ||
          ts.isVariableDeclaration(parent) ||
          ts.isParameter(parent) ||
          ts.isFunctionDeclaration(parent) ||
          ts.isJsxAttribute(parent)) &&
        (parent as { name?: ts.Node }).name === child;
      const symbol = ts.isShorthandPropertyAssignment(parent)
        ? checker.getShorthandAssignmentValueSymbol(parent)
        : named || (ts.isBindingElement(parent) && parent.propertyName === child)
          ? undefined
          : checker.getSymbolAtLocation(child);
      if (symbol) found.add(symbol);
    }
    ts.forEachChild(child, (nested) => visit(nested, child));
  };
  visit(node, node);
  return found;
}

/**
 * Keep the statements the seeds reach, and only the import names they use as values. Every
 * kept import must be in `scope`; its specifier is rewritten to the scope's name.
 */
function reach(
  path: string,
  source: string,
  seeds: (s: ts.Statement) => boolean,
  scope: Record<string, string>,
) {
  const ast = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const options = { noLib: true, noResolve: true, jsx: ts.JsxEmit.ReactJSX };
  const host = ts.createCompilerHost(options);
  host.getSourceFile = (file) => (file === ast.fileName ? ast : undefined);
  const checker = ts.createProgram([ast.fileName], options, host).getTypeChecker();
  const owners = new Map<ts.Symbol, ts.Statement>();
  const imported = new Map<ts.Symbol, { from: string; name: string; local: string }>();
  for (const statement of ast.statements) {
    for (const name of declared(statement)) owners.set(checker.getSymbolAtLocation(name)!, statement);
    if (!ts.isImportDeclaration(statement) || statement.importClause?.isTypeOnly) continue;
    const from = (statement.moduleSpecifier as ts.StringLiteral).text;
    const bindings = statement.importClause?.namedBindings;
    if (statement.importClause?.name || (bindings && !ts.isNamedImports(bindings)))
      throw new Error(`${path}: import names one by one from ${from}`);
    for (const spec of bindings?.elements ?? [])
      if (!spec.isTypeOnly)
        imported.set(checker.getSymbolAtLocation(spec.name)!, {
          from,
          name: (spec.propertyName ?? spec.name).text,
          local: spec.name.text,
        });
  }
  const kept = new Set<ts.Statement>();
  const needed = new Map<string, Map<string, string>>();
  const walk = (statement: ts.Statement) => {
    if (kept.has(statement)) return;
    kept.add(statement);
    for (const symbol of uses(statement, checker)) {
      const owner = owners.get(symbol);
      if (owner) walk(owner);
      const entry = imported.get(symbol);
      if (!entry) continue;
      const target = scope[entry.from];
      if (!target)
        throw new Error(`${path}: ${entry.name} from "${entry.from}" is outside this build's scope`);
      if (!needed.has(target)) needed.set(target, new Map());
      needed.get(target)!.set(entry.local, entry.name);
    }
  };
  ast.statements.filter(seeds).forEach(walk);
  const printer = ts.createPrinter();
  const body = ast.statements
    .filter((statement) => kept.has(statement))
    .map((statement) => printer.printNode(ts.EmitHint.Unspecified, statement, ast));
  const head = [...needed].map(
    ([from, names]) =>
      `import { ${[...names].map(([local, name]) => (local === name ? name : `${name} as ${local}`)).join(", ")} } from ${JSON.stringify(from)};`,
  );
  const imports = Object.fromEntries([...needed].map(([from, names]) => [from, [...names.values()].sort()]));
  return { source: [...head, ...body].join("\n") + "\n", imports } satisfies Split;
}

const named = (statement: ts.Statement, names: readonly string[]) =>
  declared(statement).some(({ text }) => names.includes(text));

/** Only the view and what it uses: values from the kit, nothing from zod or the catalog. */
export function viewSource(path: string, source: string, view: string): Split {
  return reach(path, source, (statement) => named(statement, [view]), viewScope);
}

/** Only the data the build reads (`meta`, `props`, `examples`), with the given import paths. */
export function dataSource(path: string, source: string, scope: Record<string, string>): Split {
  return reach(path, source, (statement) => named(statement, ["meta", "props", "examples"]), scope);
}
