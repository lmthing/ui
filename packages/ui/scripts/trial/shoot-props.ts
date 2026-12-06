import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { builtPartSchema } from "../../src/catalog";
import { shootPart } from "./shoot-part";

/**
 * Draw a built part with the props a placed line really gets (trial parts T4): the harness projects the
 * line from the app's records and hands them in, so the judge sees what the person will see, in calm light
 * and dark. Writes the screenshot and `<png>.json` with what went wrong (empty when it drew).
 */
export async function shootProps(builtFile: string, propsFile: string, shot: string) {
  const built = builtPartSchema.parse(JSON.parse(await readFile(builtFile, "utf8")));
  const props = JSON.parse(await readFile(propsFile, "utf8")) as Record<string, unknown>;
  const problems = await shootPart({ ...built, examples: [props as never] }, shot);
  await writeFile(`${shot}.json`, `${JSON.stringify({ problems }, null, 2)}\n`);
  return problems;
}

async function main(args: string[]) {
  const [file, ...rest] = args;
  const flag = (name: string) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
  const props = flag("--props");
  const out = flag("--out");
  if (!file || !props || !out)
    throw new Error("Usage: pnpm trial:shoot <built.json> --props <props.json> --out <shot.png>");
  const problems = await shootProps(resolve(file), resolve(props), resolve(out));
  for (const problem of problems) console.log(problem);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).then(
    () => process.exit(0),
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exit(2);
    },
  );
