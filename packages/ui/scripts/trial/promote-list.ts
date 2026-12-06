import ts from "typescript";

/**
 * What the slow lane read off the trial's placed line (trial parts T4): the one prop bound to a list of records,
 * which becomes `meta.items.key`, and the fixed words the line wrote, which become defaults so every other prop
 * is optional (a screen writer offers a pack component only through a record-bound collection slot). T5: or the
 * one prop bound to a count, a total or a split by status (`summary`), which becomes `meta.summary`.
 */
export type ListShape = {
  key: string;
  defaults: Record<string, unknown>;
  summary?: "count" | "total" | "status" | undefined;
};

export type Edit = { start: number; end: number; text: string };

export function apply(source: string, edits: Edit[]) {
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

export function objectProperty(object: ts.ObjectLiteralExpression, name: string) {
  return object.properties.find(
    (property): property is ts.PropertyAssignment =>
      ts.isPropertyAssignment(property) && property.name.getText() === name,
  );
}

/** The `meta` object literal (`export const meta = {...} as const satisfies ...`). */
export function metaObject(file: ts.SourceFile) {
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

/** The `z.strictObject({...})` (or `z.object`) call that shapes one row of the list prop. */
function rowObject(statement: ts.VariableStatement, key: string) {
  let found: ts.CallExpression | undefined;
  const visit = (node: ts.Node) => {
    if (found) return;
    if (ts.isPropertyAssignment(node) && node.name.getText() === key) {
      const inner = (child: ts.Node) => {
        if (
          !found &&
          ts.isCallExpression(child) &&
          ts.isPropertyAccessExpression(child.expression) &&
          ["strictObject", "object"].includes(child.expression.name.text) &&
          child.arguments[0] &&
          ts.isObjectLiteralExpression(child.arguments[0])
        )
          found = child;
        ts.forEachChild(child, inner);
      };
      inner(node.initializer);
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(statement);
  return found ?? fail(`its list ${key} has no row object.`);
}

/** The edits that give every prop the line wrote its words as a default, so only `bound` is required. */
export function defaultEdits(
  statement: ts.VariableStatement,
  values: Record<string, unknown>,
  bound: string,
): Edit[] {
  const defaults = Object.entries(values);
  if (!defaults.length) return [];
  const declaration = statement.declarationList.declarations[0]!;
  const extend = defaults
    .map(([prop, value]) => `${prop}: trialProps.shape.${prop}.default(${JSON.stringify(value)})`)
    .join(", ");
  return [
    { start: statement.getStart(), end: declaration.name.getEnd(), text: "const trialProps" },
    {
      start: statement.getEnd(),
      end: statement.getEnd(),
      text: `\n\n/** Words the trial's line wrote, as defaults: only ${bound} is required of a screen writer. */\nexport const props = trialProps.extend({ ${extend} });`,
    },
  ];
}

export function propsStatement(file: ts.SourceFile) {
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
  const [rowParam] = callback.parameters;
  if (!rowParam || !ts.isIdentifier(rowParam.name))
    fail(`the rows of ${shape.key} are not drawn from a named row.`);
  const rowName = rowParam.name.text;

  // T5: a row may open its record. It gets an optional `goto` cell (the host sets it when a row intent maps) and
  // a derived `linked` flag the press rule reads, as Gallery's rows do.
  const statement = propsStatement(file);
  const rowCall = rowObject(statement, shape.key);
  const cells = rowCall.arguments[0] as ts.ObjectLiteralExpression;
  const textCell = cells.properties.find(
    (property): property is ts.PropertyAssignment =>
      ts.isPropertyAssignment(property) && /^text\(/u.test(property.initializer.getText()),
  );
  if (!textCell) fail(`its rows have no text cell a screen reader could say.`);
  const addsGoto = !cells.properties.some((property) => property.name?.getText() === "goto");
  if (addsGoto) {
    const last = cells.properties[cells.properties.length - 1];
    edits.push(
      last
        ? { start: last.getEnd(), end: last.getEnd(), text: ", goto: screenId.optional()" }
        : { start: cells.getStart() + 1, end: cells.getStart() + 1, text: " goto: screenId.optional() " },
    );
  }
  edits.push({
    start: rowCall.getEnd(),
    end: rowCall.getEnd(),
    text: ".overwrite((row) => ({ ...row, linked: row.goto !== undefined }))",
  });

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

  // The kit's item around the row owns the item's root (its address and press); the row's key moves to it.
  // A trial whose rows a person can already tap draws them in KitItem (`item={`r${i + 1}`}`): the catalog
  // addresses rows by their stamped id instead.
  const attributes = opening.attributes.properties.filter(ts.isJsxAttribute);
  if (opening.tagName.getText() === "KitItem") {
    const item = attributes.find((attribute) => attribute.name.getText() === "item");
    if (!item?.initializer) fail("its kit item rows have no item.");
    edits.push({
      start: item.initializer.getStart(),
      end: item.initializer.getEnd(),
      text: `{${rowName}.id}`,
    });
  } else {
    const key = attributes.find((attribute) => attribute.name.getText() === "key");
    if (key) edits.push({ start: key.getFullStart(), end: key.getEnd(), text: "" });
    const keyText = key?.initializer ? key.initializer.getText() : `{${index}}`;
    const label = `${rowName}.${textCell.name.getText()}`;
    edits.push({
      start: row.getStart(),
      end: row.getStart(),
      text: `<KitItem key=${keyText} item={${rowName}.id} goto={${rowName}.goto} label={${label}}>`,
    });
    edits.push({ start: row.getEnd(), end: row.getEnd(), text: "</KitItem>" });
  }

  // Every part drawn inside a row is an item part, after the item's root.
  const rowParts = partsIn(row);
  const itemParts = [...new Set(["root", ...rowParts])];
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
    text: `parts: ${JSON.stringify(kept)},\n  items: { key: ${JSON.stringify(shape.key)}, parts: ${JSON.stringify(itemParts)} },\n  actions: { items: { root: ["press"] }, when: { root: { linked: true } } }`,
  });

  // The view reads each row's stamped id: type its props with this meta (rows of `items.key` carry `id`).
  const typed = view.parameters[0]?.type;
  if (!typed || typed.getText() !== "Props<typeof props, Meta>")
    fail("its view is not typed Props<typeof props, Meta>.");
  edits.push({ start: typed.getStart(), end: typed.getEnd(), text: "Props<typeof props, typeof meta>" });

  // props: the trial's own schema, with the line's words as defaults.
  edits.push(...defaultEdits(statement, shape.defaults, "the list"));

  // Each row is the kit's addressed item (its stamped id); the kit wires the press when the host links the row.
  let out = apply(source, edits);
  out = out.replace(/import \{([^}]*)\} from "((?:\.\.\/)+kit)";/u, (whole, names: string, from: string) =>
    names.includes("KitItem") ? whole : `import {${names.trimEnd()}, KitItem } from "${from}";`,
  );
  if (!/import \{[^}]*KitItem[^}]*\} from "(?:\.\.\/)+kit";/u.test(out)) fail("it does not import the kit.");
  if (!addsGoto) return { source: out, itemParts };
  out = out.replace(
    /import \{([^}]*)\} from "((?:\.\.\/)+catalog)";/u,
    (whole, names: string, from: string) =>
      /\bscreenId\b/u.test(names) ? whole : `import {${names.trimEnd()}, screenId } from "${from}";`,
  );
  if (!/import \{[^}]*screenId[^}]*\} from "(?:\.\.\/)+catalog";/u.test(out))
    fail("it does not import the catalog.");
  return { source: out, itemParts };
}
