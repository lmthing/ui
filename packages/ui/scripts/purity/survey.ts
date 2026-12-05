import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath, URL } from "node:url";
import { checkPart, type PurityFinding } from "./check-part";

export type SurveyRow = { file: string; findings: PurityFinding[] };

async function readOptional(path: string) {
  return readFile(path, "utf8").catch(() => undefined);
}

/** Every catalog component file: core, then each pack's components. */
export async function componentFiles(root: string) {
  const core = join(root, "src/components");
  const files = (await readdir(core)).filter((name) => name.endsWith(".tsx")).map((name) => join(core, name));
  const packs = join(root, "src/packs");
  for (const pack of await readdir(packs, { withFileTypes: true })) {
    if (!pack.isDirectory()) continue;
    const folder = join(packs, pack.name, "components");
    const names = await readdir(folder).catch(() => []);
    files.push(...names.filter((name) => name.endsWith(".tsx")).map((name) => join(folder, name)));
  }
  return files.sort();
}

export async function survey(root: string): Promise<SurveyRow[]> {
  const rows: SurveyRow[] = [];
  for (const file of await componentFiles(root)) {
    const source = await readFile(file, "utf8");
    const prompt = await readOptional(file.replace(/\.tsx$/, ".prompt.md"));
    rows.push({ file: relative(root, file), findings: checkPart({ file, source, prompt }) });
  }
  return rows;
}

function summary(rows: SurveyRow[], label: string) {
  const passed = rows.filter((row) => !row.findings.length);
  const reasons = new Map<string, Set<string>>();
  for (const row of rows)
    for (const finding of row.findings) {
      const key = `[${finding.rule}] ${finding.reason}`;
      reasons.set(key, (reasons.get(key) ?? new Set()).add(row.file));
    }
  const lines = [`## ${label}: ${passed.length} of ${rows.length} pass`, ""];
  lines.push(...passed.map((row) => `- PASS ${row.file}`), "");
  lines.push("Reasons, by number of components that hit them:", "");
  const sorted = [...reasons].sort((a, b) => b[1].size - a[1].size);
  for (const [reason, files] of sorted) lines.push(`- ${files.size} × ${reason}`);
  return lines.join("\n");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const root = fileURLToPath(new URL("../../", import.meta.url));
  const rows = await survey(root);
  if (process.argv.includes("--json")) console.log(JSON.stringify(rows, null, 2));
  else {
    console.log(
      summary(
        rows.filter((row) => row.file.startsWith("src/components/")),
        "Core components",
      ),
    );
    console.log("");
    console.log(
      summary(
        rows.filter((row) => row.file.startsWith("src/packs/")),
        "Pack components",
      ),
    );
  }
}
