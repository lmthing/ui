import ts from "typescript";

/**
 * What the slow lane read off the trial's placed line (trial parts T4): the one prop bound to a list of records,
 * which becomes `meta.items.key`, and the fixed words the line wrote, which become defaults so every other prop
 * is optional (a screen writer offers a pack component only through a record-bound collection slot).
 */
export type ListShape = { key: string; defaults: Record<string, unknown> };

type Edit = { start: number; end: number; text: string };

function apply(source: string, edits: Edit[]) {
  let out = source;
  for (const edit of [...edits].sort((a, b) => b.start - a.start))
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
  return out;
}

function fail(why: string): never {
  throw new Error(`The part cannot be a catalog list: ${why}`);
}

/** `part="..."` literals inside a node, in source order. */
function partsIn(node: ts.Node): string[] {
  const found: string[] = [];
  const visit = (child: ts.Node) => {
    if (
      ts.isJsxAttribute(child) &&
      child.name.getText() === "part" &&
      child.initializer &&
      ts.isStringLiteral(child.initializer)
    )
      found.push(child.initializer.text);
    ts.forEachChild(child, visit);
  };
  visit(node);
  return found;
}

function jsxOf(expression: ts.Expression | undefined): ts.JsxElement | ts.JsxSelfClosingElement | undefined {
  let node = expression;
  while (node && ts.isParenthesizedExpression(node)) node = node.expression;
  return node && (ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node)) ? node : undefined;
}

function rowOf(callback: ts.ArrowFunction | ts.FunctionExpression) {
  if (!ts.isBlock(callback.body)) return jsxOf(callback.body as ts.Expression);
  const returns = callback.body.statements.filter(ts.isReturnStatement);
  return returns.length === 1 ? jsxOf(returns[0]!.expression) : undefined;
}

/** The one `.map(...)` in the view whose receiver is the list prop (`plants` or `props.plants`). */
function listMap(view: ts.FunctionDeclaration, key: string) {
  const maps: ts.CallExpression[] = [];
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isPropertyAccessExpression(node.expression) &&
      node.expression.name.text === "map"
    ) {
      const receiver = node.expression.expression;
      if (
        (ts.isIdentifier(receiver) && receiver.text === key) ||
        (ts.isPropertyAccessExpression(receiver) && receiver.name.text === key)
      )
        maps.push(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(view);
  return maps;
}

function objectProperty(object: ts.ObjectLiteralExpression, name: string) {
  return object.properties.find(
    (property): property is ts.PropertyAssignment =>
      ts.isPropertyAssignment(property) && property.name.getText() === name,
  );
}

/** The `meta` object literal (`export const meta = {...} as const satisfies ...`). */
function metaObject(file: ts.SourceFile) {
  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const declaration of statement.declarationList.declarations) {
      if (declaration.name.getText() !== "meta" || !declaration.initializer) continue;
      let node: ts.Expression = declaration.initializer;
      while (ts.isSatisfiesExpression(node) || ts.isAsExpression(node)) node = node.expression;
      if (ts.isObjectLiteralExpression(node)) return node;
    }
  }
  return fail("it has no meta object.");
}

function propsStatement(file: ts.SourceFile) {
  const found = file.statements.find(
    (statement): statement is ts.VariableStatement =>
      ts.isVariableStatement(statement) &&
      statement.declarationList.declarations.some((d) => d.name.getText() === "props"),
  );
  return found ?? fail("it has no props.");
}

/**
 * Make a promoted part a catalog list a screen writer can be offered (trial parts T4): each row the view draws
 * from the list prop becomes an addressed item (`r1`, `r2`, ... with its own `root`, ui conformance), the meta
 * declares `items` with the parts drawn inside a row, and every prop the line wrote gets that value as its
 * default, so the list is the only required prop. The view must draw its rows with one `.map` over the list
 * whose callback returns one element; anything else fails with the reason, and nothing is promoted.
 */
export function promoteList(source: string, viewName: string, shape: ListShape) {
  const file = ts.createSourceFile("part.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const view = file.statements.find(
    (statement): statement is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(statement) && statement.name?.text === viewName,
  );
  if (!view) fail(`it has no view named ${viewName}.`);
  const maps = listMap(view, shape.key);
  if (maps.length !== 1) fail(`the view draws ${shape.key} with ${maps.length} .map calls, not one.`);
  const callback = maps[0]!.arguments[0];
  if (!callback || !(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback)))
    fail(`the rows of ${shape.key} are not drawn by an inline function.`);
  const row = rowOf(callback);
  if (!row) fail(`each row of ${shape.key} is not one element.`);
  const opening = ts.isJsxElement(row) ? row.openingElement : row;
  const edits: Edit[] = [];

  // The row's index names its item; add one when the callback takes only the row.
  const [first, second] = callback.parameters;
  if (!first) fail(`the rows of ${shape.key} are drawn without the row.`);
  let index = second?.name.getText();
  if (!index) {
    index = "rowIndex";
    const parenthesised = source.slice(callback.getStart(), first.getStart()).includes("(");
    edits.push({
      start: first.getStart(),
      end: first.getEnd(),
      text: parenthesised ? `${first.getText()}, ${index}` : `(${first.getText()}, ${index})`,
    });
  }

  // The row element is the item's root; its key moves to the item around it.
  const attributes = opening.attributes.properties.filter(ts.isJsxAttribute);
  const key = attributes.find((attribute) => attribute.name.getText() === "key");
  const part = attributes.find((attribute) => attribute.name.getText() === "part");
  if (key) edits.push({ start: key.getFullStart(), end: key.getEnd(), text: "" });
  if (part) edits.push({ start: part.getStart(), end: part.getEnd(), text: 'part="root"' });
  else edits.push({ start: opening.tagName.getEnd(), end: opening.tagName.getEnd(), text: ' part="root"' });
  const keyText = key?.initializer ? key.initializer.getText() : `{${index}}`;
  edits.push({
    start: row.getStart(),
    end: row.getStart(),
    text: `<PromotedItem key=${keyText} index={${index}}>`,
  });
  edits.push({ start: row.getEnd(), end: row.getEnd(), text: "</PromotedItem>" });

  // The row's own part comes first in source order; it is the item's root now.
  const rowParts = partsIn(row);
  const own = part?.initializer && ts.isStringLiteral(part.initializer) ? 1 : 0;
  const itemParts = [...new Set(["root", ...rowParts.slice(own)])];
  const outside = new Set(partsIn(view).filter((name) => !rowParts.includes(name)));

  // meta: parts drawn outside the rows stay component parts; `items` lists the row's parts.
  const meta = metaObject(file);
  const parts = objectProperty(meta, "parts");
  if (!parts || !ts.isArrayLiteralExpression(parts.initializer)) fail("its meta has no parts list.");
  const kept = parts.initializer.elements
    .filter(ts.isStringLiteral)
    .map((element) => element.text)
    .filter((name) => name === "root" || outside.has(name));
  if (objectProperty(meta, "items")) fail("its meta already declares items.");
  edits.push({
    start: parts.getStart(),
    end: parts.getEnd(),
    text: `parts: ${JSON.stringify(kept)},\n  items: { key: ${JSON.stringify(shape.key)}, parts: ${JSON.stringify(itemParts)} }`,
  });

  // props: the trial's own schema, with the line's words as defaults.
  const statement = propsStatement(file);
  const defaults = Object.entries(shape.defaults);
  if (defaults.length) {
    const declaration = statement.declarationList.declarations[0]!;
    edits.push({
      start: statement.getStart(),
      end: declaration.name.getEnd(),
      text: "const trialProps",
    });
    const extend = defaults
      .map(([prop, value]) => `${prop}: trialProps.shape.${prop}.default(${JSON.stringify(value)})`)
      .join(", ");
    edits.push({
      start: statement.getEnd(),
      end: statement.getEnd(),
      text: `\n\n/** Words the trial's line wrote, as defaults: only the list is required of a screen writer. */\nexport const props = trialProps.extend({ ${extend} });`,
    });
  }

  // One addressed item per row (the kit's part scope), defined once after the view.
  edits.push({
    start: view.getEnd(),
    end: view.getEnd(),
    text: [
      "",
      "",
      "/** One row of the list as an addressed item, `r1`, `r2`, ... (promoted from a trial part). */",
      "function PromotedItem({ index, children }: { index: number; children: ReactNode }) {",
      "  const context = usePartContext();",
      "  return <PartContext.Provider value={{ ...context, item: `r${index + 1}` }}>{children}</PartContext.Provider>;",
      "}",
    ].join("\n"),
  });
  let out = apply(source, edits);
  out = out.replace(
    /import \{([^}]*)\} from "((?:\.\.\/)+kit)";/u,
    (_, names: string, from: string) =>
      `import {${names.trimEnd()}, PartContext, usePartContext } from "${from}";`,
  );
  if (!out.includes("PartContext, usePartContext")) fail("it does not import the kit.");
  return { source: `import type { ReactNode } from "react";\n${out}`, itemParts };
}
