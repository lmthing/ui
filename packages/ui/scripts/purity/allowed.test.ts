import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { trialKitName } from "../../src/catalog";
import {
  allowedAttributes,
  allowedModules,
  bannedAttributes,
  kitHook,
  kitState,
  sinkAttributes,
} from "./allowed";

const src = fileURLToPath(new URL("../../src/", import.meta.url));

function sources(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

const kitFiles = sources(join(src, "kit")).map((file) => ({ file, text: readFileSync(file, "utf8") }));
const catalogFiles = sources(join(src, "catalog")).map((file) => ({
  file,
  text: readFileSync(file, "utf8"),
}));

function declared(files: { text: string }[], name: string) {
  return files.find(({ text }) =>
    new RegExp(`export (?:function|const|let) (?:\\{[^}]*\\b)?${name}\\b`).test(text),
  );
}

describe("allowed list", () => {
  const kitNames = Object.keys(allowedModules.kit);
  // The check never allows what the host does not give a part (T4: four kit hooks passed here and failed on the phone).
  it.each([...kitNames, kitHook.name, kitState.name])("%s is in the host's trial kit scope", (name) =>
    expect(trialKitName.test(name)).toBe(true),
  );
  it.each(kitNames)("%s is declared in the kit", (name) => expect(declared(kitFiles, name)).toBeDefined());

  const tags = Object.entries(allowedModules.kit).filter(([, use]) => use === "tag");
  it.each(tags.map(([name]) => name))("%s is a plain function with no own properties", (name) => {
    expect(kitFiles.some(({ text }) => new RegExp(`export function ${name}\\b`).test(text))).toBe(true);
    // A JSX element exposes its tag as `.type`; extra properties on the function would be reachable from a part.
    expect(kitFiles.filter(({ text }) => new RegExp(`\\b${name}\\.\\w+\\s*=`).test(text))).toEqual([]);
  });

  const catalogNames = Object.keys(allowedModules.catalog);
  it.each(catalogNames)("%s is declared in the catalog", (name) =>
    expect(declared(catalogFiles, name)).toBeDefined(),
  );

  /** Lookups read by hand: `days[index]` takes `index` from a filter callback over a fixed word list. */
  const reviewed: Record<string, string> = { streakLine: "days[index]" };
  // Shallow audit: an allowed helper that looked up `table[arg]` with a part's string could hand back Object.
  const helpers = Object.entries(allowedModules.catalog).filter(([, use]) => use === "call");
  it.each(helpers.map(([name]) => name))("%s does no computed lookup in its own body", (name) => {
    const found = catalogFiles.find(({ text }) => new RegExp(`export function ${name}\\b`).test(text));
    if (!found) return;
    const ast = ts.createSourceFile(found.file, found.text, ts.ScriptTarget.Latest, true);
    const fn = ast.statements.find((node) => ts.isFunctionDeclaration(node) && node.name?.text === name);
    const lookups: string[] = [];
    const arithmetic = (key: ts.Expression): boolean =>
      ts.isNumericLiteral(key) ||
      ts.isStringLiteral(key) ||
      (ts.isConditionalExpression(key) && arithmetic(key.whenTrue) && arithmetic(key.whenFalse)) ||
      (ts.isBinaryExpression(key) && key.operatorToken.kind !== ts.SyntaxKind.PlusToken);
    const visit = (node: ts.Node) => {
      if (ts.isElementAccessExpression(node) && !arithmetic(node.argumentExpression))
        lookups.push(node.getText(ast));
      ts.forEachChild(node, visit);
    };
    if (fn) visit(fn);
    expect(lookups.filter((text) => reviewed[name] !== text)).toEqual([]);
  });

  it("lists every attribute once, with no handler or ref names", () => {
    expect(new Set(allowedAttributes).size).toBe(allowedAttributes.length);
    expect(allowedAttributes.filter((name) => /^on[A-Z]|ref$|Ref$/i.test(name))).toEqual([]);
    expect(sinkAttributes.filter((name) => bannedAttributes.includes(name))).toEqual([]);
  });
});
