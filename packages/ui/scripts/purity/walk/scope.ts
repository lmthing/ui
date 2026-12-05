import ts from "typescript";

export type Flavor = "const" | "let" | "var" | "param" | "function" | "other";
export type Binding =
  | { kind: "import"; module: string; name: string; typeOnly: boolean }
  | {
      kind: "local";
      flavor: Flavor;
      moduleLevel: boolean;
      declaration: ts.Node;
      /** The initialiser of a plain `const x = ...` / `let x = ...`. */
      init?: ts.Expression;
      /** The value a destructured name was taken from: `const { a } = from`. */
      from?: ts.Expression;
    }
  | { kind: "global"; name: string };

/** Bind one file alone (no lib, no module resolution) so every name resolves to a declaration in it or to nothing. */
export function bindPart(file: string, ast: ts.SourceFile) {
  const host: ts.CompilerHost = {
    getSourceFile: (name) => (name === file ? ast : undefined),
    getDefaultLibFileName: () => "lib.d.ts",
    writeFile: () => {},
    getCurrentDirectory: () => "",
    getCanonicalFileName: (name) => name,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => "\n",
    fileExists: (name) => name === file,
    readFile: () => undefined,
  };
  const options: ts.CompilerOptions = {
    noLib: true,
    noResolve: true,
    jsx: ts.JsxEmit.ReactJSX,
    types: [],
    moduleDetection: ts.ModuleDetectionKind.Force,
    alwaysStrict: true,
  };
  const program = ts.createProgram([file], options, host);
  const checker = program.getTypeChecker();
  const syntaxErrors = program.getSyntacticDiagnostics(ast);
  const resolve = (id: ts.Identifier): Binding => {
    const symbol = ts.isShorthandPropertyAssignment(id.parent)
      ? checker.getShorthandAssignmentValueSymbol(id.parent)
      : checker.getSymbolAtLocation(id);
    const declaration = symbol?.declarations?.[0];
    if (!declaration || declaration.getSourceFile() !== ast) return { kind: "global", name: id.text };
    if (hiddenFromParameters(id, declaration)) return { kind: "global", name: id.text };
    return bindingOf(declaration);
  };
  return { resolve, syntaxErrors };
}

const within = (node: ts.Node, outer: ts.Node) => node.pos >= outer.pos && node.end <= outer.end;

/**
 * A parameter default cannot see its function's body (`function f(a = () => x) { const x = 1 }` reads the outer
 * `x`), but the TypeScript binder resolves it to the body's declaration. Treat such a name as unbound.
 */
function hiddenFromParameters(id: ts.Identifier, declaration: ts.Node) {
  for (let at: ts.Node = id; !ts.isSourceFile(at); at = at.parent) {
    const fn = at.parent;
    if (!ts.isFunctionLike(fn) || !ts.isParameter(at) || !("body" in fn) || !fn.body) continue;
    if (within(declaration, fn.body)) return true;
  }
  return false;
}

function importOf(declaration: ts.Node): Binding | undefined {
  const named = ts.isImportSpecifier(declaration);
  const clause = named
    ? declaration.parent.parent
    : ts.isImportClause(declaration)
      ? declaration
      : ts.isNamespaceImport(declaration)
        ? declaration.parent
        : undefined;
  if (!clause) return undefined;
  const spec = clause.parent.moduleSpecifier;
  const module = ts.isStringLiteral(spec) ? spec.text : "";
  const name = named
    ? (declaration.propertyName ?? declaration.name).text
    : ts.isImportClause(declaration)
      ? "default"
      : "*";
  return { kind: "import", module, name, typeOnly: clause.isTypeOnly || (named && declaration.isTypeOnly) };
}

function functionLike(node: ts.Node) {
  return ts.isFunctionLike(node) && !ts.isTypeNode(node);
}

function enclosedByFunction(node: ts.Node) {
  for (let at = node.parent; at && !ts.isSourceFile(at); at = at.parent) if (functionLike(at)) return true;
  return false;
}

function declarationOf(node: ts.Node): ts.VariableDeclaration | ts.ParameterDeclaration | undefined {
  let at: ts.Node = node;
  while (ts.isBindingElement(at) || ts.isObjectBindingPattern(at) || ts.isArrayBindingPattern(at))
    at = at.parent;
  return ts.isVariableDeclaration(at) || ts.isParameter(at) ? at : undefined;
}

function bindingOf(declaration: ts.Node): Binding {
  const imported = importOf(declaration);
  if (imported) return imported;
  const moduleLevel = !enclosedByFunction(declaration);
  if (ts.isFunctionDeclaration(declaration) || ts.isFunctionExpression(declaration))
    return { kind: "local", flavor: "function", moduleLevel, declaration };
  const owner = declarationOf(declaration);
  if (owner && ts.isParameter(owner))
    return { kind: "local", flavor: "param", moduleLevel: false, declaration };
  if (owner && ts.isVariableDeclarationList(owner.parent)) {
    const kind = owner.parent.flags & ts.NodeFlags.BlockScoped;
    const flavor = kind === ts.NodeFlags.Const ? "const" : kind === ts.NodeFlags.Let ? "let" : "var";
    const value = owner.initializer;
    const init = declaration === owner ? value : undefined;
    const from = declaration !== owner ? value : undefined;
    return {
      kind: "local",
      flavor,
      moduleLevel,
      declaration,
      ...(init ? { init } : {}),
      ...(from ? { from } : {}),
    };
  }
  return { kind: "local", flavor: "other", moduleLevel, declaration };
}
