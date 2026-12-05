import { readFile } from "node:fs/promises";
import { checkPart } from "./check-part";

async function readOptional(path: string) {
  try {
    return await readFile(path, "utf8");
  } catch {
    return undefined;
  }
}

/** `tsx scripts/purity/cli.ts <Part.tsx>...`: prints one line per finding and exits 1 when any part fails. */
const files = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const json = process.argv.includes("--json");
if (!files.length) {
  console.error("usage: tsx scripts/purity/cli.ts [--json] <Part.tsx>...");
  process.exit(2);
}
const results = [];
for (const file of files) {
  const source = await readFile(file, "utf8");
  const prompt = await readOptional(file.replace(/\.tsx$/, ".prompt.md"));
  results.push({ file, findings: checkPart({ file, source, prompt }) });
}
if (json) console.log(JSON.stringify(results, null, 2));
else
  for (const { file, findings } of results) {
    if (!findings.length) console.log(`PASS ${file}`);
    for (const finding of findings)
      console.log(`FAIL ${finding.file}:${finding.line} [${finding.rule}] ${finding.reason}`);
  }
process.exitCode = results.some(({ findings }) => findings.length) ? 1 : 0;
