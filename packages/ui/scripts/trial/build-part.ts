import { mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL, URL } from "node:url";
import { build } from "esbuild";
import { z } from "zod";
import { builtPartSchema, partHash, sha256Hex, trialMetaSchema, type BuiltPart } from "../../src/catalog";
import { parsePrompt } from "../build/entries";
import { dataSource, jsxRuntime, viewSource } from "./part-source";
import { checkPurity, type PurityResult } from "./purity-hook";

const pkg = fileURLToPath(new URL("../../", import.meta.url));
const cache = join(pkg, "node_modules/.cache/trial");

/** Bundle the view to CommonJS that requires only the kit and the JSX runtime from its host. */
async function viewModule(file: string, source: string, view: string) {
  const split = viewSource(file, source, view);
  const scope = new Set([...Object.keys(split.imports), jsxRuntime]);
  const out = await build({
    stdin: { contents: split.source, loader: "tsx", resolveDir: dirname(file), sourcefile: basename(file) },
    // The bundle's file comment is relative to this: the same part builds the same bytes anywhere.
    absWorkingDir: dirname(file),
    bundle: true,
    write: false,
    format: "cjs",
    platform: "browser",
    target: "es2020",
    jsx: "automatic",
    legalComments: "none",
    logLevel: "silent",
    plugins: [
      {
        name: "trial-scope",
        setup(b) {
          b.onResolve({ filter: /.*/ }, ({ path, kind }) =>
            kind === "entry-point"
              ? undefined
              : scope.has(path)
                ? { path, external: true }
                : { errors: [{ text: `"${path}" is outside the trial scope` }] },
          );
        },
      },
    ],
  });
  return { module: out.outputFiles[0]!.text, imports: split.imports };
}

/** Read `meta`, `props` and `examples` without loading the kit: the data alone, run in Node. */
async function partData(file: string, source: string) {
  const catalog = join(pkg, "src/catalog/index.ts");
  const { source: data } = dataSource(file, source, { "../catalog": catalog, zod: "zod" });
  await mkdir(cache, { recursive: true });
  // Named by content: a module loader never hands back an earlier build's data.
  const path = join(
    cache,
    `${basename(file, ".tsx")}.${sha256Hex(new TextEncoder().encode(data)).slice(0, 16)}.data.ts`,
  );
  await writeFile(path, data);
  const loaded = (await import(pathToFileURL(path).href)) as Record<string, unknown>;
  if (!(loaded.props instanceof z.ZodObject)) throw new Error(`${file}: props must be a Zod object`);
  return { meta: loaded.meta as Record<string, unknown>, props: loaded.props, examples: loaded.examples };
}

/**
 * Build one trial part (`src/trial/<Id>.tsx` with `<Id>.prompt.md` beside it) to the data the
 * harness stores and the module the web app loads, addressed by `partHash`.
 */
export async function buildPart(
  file: string,
  part: string,
  options: { unchecked?: boolean; purity?: (file: string, source: string) => Promise<PurityResult> } = {},
): Promise<BuiltPart> {
  const source = await readFile(file, "utf8");
  const purity = await (options.purity ?? checkPurity)(file, source);
  if (purity.checked && purity.findings.length)
    throw new Error(
      `${file} is not pure:\n${purity.findings.map((f) => `  line ${f.line} ${f.rule}: ${f.reason}`).join("\n")}`,
    );
  if (!purity.checked && !options.unchecked)
    throw new Error("The purity check (T2) is not installed; refusing to build without it.");
  const prompt = await readFile(file.replace(/\.tsx$/u, ".prompt.md"), "utf8");
  const text = parsePrompt(file, prompt);
  const data = await partData(file, source);
  const meta = trialMetaSchema.parse({ ...data.meta, ...text });
  if (basename(file, ".tsx") !== meta.id) throw new Error(`${file}: the file is named after meta.id`);
  const props = z.toJSONSchema(data.props, { io: "input", target: "draft-2020-12" }) as unknown as Record<
    string,
    z.core.util.JSONType
  >;
  const rebuilt = z.fromJSONSchema(props);
  const examples = z.array(z.record(z.string(), z.json())).parse(data.examples);
  for (const example of examples)
    if (!data.props.safeParse(example).success || !rebuilt.safeParse(example).success)
      throw new Error(`${file}: every example must pass the props and their JSON Schema`);
  const { module } = await viewModule(file, source, meta.id);
  const content = { part, meta, props, examples, prompt, module };
  return builtPartSchema.parse({ ...content, hash: partHash(content) });
}

async function main(args: string[]) {
  const [file, ...rest] = args;
  const flag = (name: string) => rest[rest.indexOf(name) + 1];
  const out = rest.includes("--out") ? flag("--out") : undefined;
  const part = rest.includes("--part") ? flag("--part") : undefined;
  if (!file || !out || !part)
    throw new Error("Usage: pnpm trial:build <src/trial/Id.tsx> --part <part-id> --out <dir> [--unchecked]");
  const built = await buildPart(resolve(file), part, { unchecked: rest.includes("--unchecked") });
  await mkdir(resolve(out), { recursive: true });
  const target = join(resolve(out), `${built.part}.json`);
  await writeFile(target, `${JSON.stringify(built, null, 2)}\n`);
  console.log(`${target}\n${built.hash} (${built.module.length} module chars)`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
