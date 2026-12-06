import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL, URL } from "node:url";
import ts from "typescript";
import {
  allowedAttributes,
  allowedGlobals,
  allowedModules,
  allowedNew,
  forbiddenMembers,
  kitHook,
  mutatingMethods,
  type Use,
} from "../purity";

const pkg = fileURLToPath(new URL("../../", import.meta.url));
const here = fileURLToPath(new URL("./", import.meta.url));
/** Where the guide is kept: read by the coding model's prompt (harness, trial parts T3). */
export const writerGuideFile = join(pkg, "src/trial/writer-guide.md");

const code = (names: readonly string[]) => names.map((name) => `\`${name}\``).join(", ");

function useText(name: string, use: Use) {
  if (use === "call") return `\`${name}(...)\``;
  if (use === "tag") return `\`<${name}>\``;
  if (use === "value") return `\`${name}\``;
  const members = use.members.map((member) => `${name}.${member}`);
  return code(use.call ? [`${name}(...)`, ...members] : members);
}

/** The allowed modules as the part imports them: zod, `../catalog`, `../kit`. */
function importsText() {
  const lines = [
    `- \`zod\`: ${useText("z", allowedModules.zod.z)}.`,
    `- \`../catalog\`: ${Object.entries(allowedModules.catalog)
      .map(([name, use]) => useText(name, use))
      .join(", ")}; types \`Meta\` and \`Props\` (\`import { type Meta, type Props }\`).`,
    `- \`../kit\`: the tags below, \`useKit\` and \`useKitState\`.`,
    '- `react`: types only (`import type { ReactNode } from "react"`). The JSX runtime is implicit.',
  ];
  return lines.join("\n");
}

function globalsText() {
  return Object.entries(allowedGlobals)
    .map(([name, use]) => `- ${useText(name, use)}`)
    .join("\n");
}

const flags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;
const expandFlags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias;
/** A union of this many string literals is long enough to print once by name. */
const longUnion = 20;

/**
 * Each allowed kit tag with the allowed attributes its props declare, read from the kit's own
 * types, so the guide follows the kit. Aliases are listed once below the tags.
 */
function tagsText() {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    join(pkg, "tsconfig.json"),
    {},
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined },
  );
  if (!parsed) throw new Error("The ui tsconfig could not be read.");
  const entry = join(pkg, "src/entry/kit.ts");
  const program = ts.createProgram([entry], parsed.options);
  const checker = program.getTypeChecker();
  const file = program.getSourceFile(entry);
  const module = file && checker.getSymbolAtLocation(file);
  if (!file || !module)
    throw new Error("Generate the entries first: tsx scripts/build/build-entries.ts --cached");
  const exported = new Map(checker.getExportsOfModule(module).map((symbol) => [symbol.name, symbol]));
  const allowed = new Set(allowedAttributes);
  const aliases = new Map<string, string>();
  const named = new Map<string, string>();
  const typeText = (type: ts.Type): string => {
    const literals = type.isUnion() ? type.types.filter((t) => t.isStringLiteral()) : [];
    if (literals.length >= longUnion) {
      const values = literals.map((t) => (t as ts.StringLiteralType).value);
      const key = values.join("|");
      if (!named.has(key)) named.set(key, values.length > 100 ? "IconName" : `Names${named.size + 1}`);
      const name = named.get(key)!;
      aliases.set(name, values.map((value) => JSON.stringify(value)).join(" | "));
      const rest = type.isUnion() ? type.types.filter((t) => !t.isStringLiteral()) : [];
      return [name, ...rest.map((t) => checker.typeToString(t, undefined, flags))].join(" | ");
    }
    const alias = type.aliasSymbol;
    if (alias && !["ReactNode", "ReactElement"].includes(alias.name) && !aliases.has(alias.name)) {
      aliases.set(alias.name, "");
      aliases.set(alias.name, checker.typeToString(type, undefined, expandFlags));
    }
    return checker.typeToString(type, undefined, flags);
  };
  const tags = Object.entries(allowedModules.kit).flatMap(([name, use]) => {
    if (use !== "tag") return [];
    const symbol = exported.get(name);
    const parameter =
      symbol && checker.getTypeOfSymbolAtLocation(symbol, file).getCallSignatures()[0]?.getParameters()[0];
    if (!parameter) return [`- \`<${name}>\`: no attributes.`];
    const props = checker
      .getTypeOfSymbolAtLocation(parameter, file)
      .getProperties()
      .filter(({ name: attribute }) => allowed.has(attribute));
    const takesFunction = props.some(
      (prop) =>
        !(prop.flags & ts.SymbolFlags.Optional) &&
        checker.getTypeOfSymbolAtLocation(prop, file).getCallSignatures().length > 0,
    );
    if (takesFunction) return [];
    const attributes = props.map((prop) => {
      const optional = prop.flags & ts.SymbolFlags.Optional ? "?" : "";
      return `${prop.name}${optional}: ${typeText(checker.getTypeOfSymbolAtLocation(prop, file))}`;
    });
    return [`- \`<${name}>\` ${attributes.join("; ")}`];
  });
  const types = [...aliases]
    .filter(([, text]) => text)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([name, text]) => `- \`${name}\` = ${text}`);
  return { tags: tags.join("\n"), types: types.join("\n") };
}

/** The guide the coding model reads (trial parts T3): the allowed list, the kit's tags, one sample part. */
export function writerGuide(): string {
  const template = readFileSync(join(here, "writer-guide.template.md"), "utf8");
  const { tags, types } = tagsText();
  const values: Record<string, string> = {
    imports: importsText(),
    kitHook: code(kitHook.fields.map((field) => `${kitHook.name}().${field}`)),
    globals: globalsText(),
    news: code(allowedNew),
    tags,
    types,
    forbidden: code(forbiddenMembers),
    mutating: code(mutatingMethods),
    sample: readFileSync(join(here, "sample/Milestone.tsx.txt"), "utf8").trimEnd(),
    samplePrompt: readFileSync(join(here, "sample/Milestone.prompt.md"), "utf8").trimEnd(),
  };
  return template.replace(/\{\{(\w+)\}\}/gu, (_, key: string) => {
    const value = values[key];
    if (value === undefined) throw new Error(`writer-guide.template.md names an unknown value {{${key}}}`);
    return value;
  });
}

/** `pnpm trial:guide` writes the guide; `--check` fails when the kept guide is out of date. */
function main(args: string[]) {
  const guide = writerGuide();
  if (args.includes("--check")) {
    const kept = readFileSync(writerGuideFile, "utf8");
    if (kept !== guide) {
      console.error(`${writerGuideFile} is out of date: run pnpm trial:guide`);
      process.exit(1);
    }
    console.log(`${writerGuideFile} is current`);
    return;
  }
  writeFileSync(writerGuideFile, guide);
  console.log(`${writerGuideFile} (${guide.length} chars)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
