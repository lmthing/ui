import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL, URL } from "node:url";
import ts from "typescript";
import type { BuiltPart } from "../../src/catalog";
import { checkPart } from "../purity";
import { buildPart } from "./build-part";
import { shootPart } from "./shoot-part";

const pkg = fileURLToPath(new URL("../../", import.meta.url));

/** One stage of the fast lane's checks (trial parts plan, decision 1), in the order they run. */
export type CheckStage = "purity" | "types" | "build" | "render";
export type CheckFinding = { line?: number; rule?: string; text: string };
export type StageResult = { stage: CheckStage; ok: boolean; ms: number; findings: CheckFinding[] };
export type CheckReport = {
  ok: boolean;
  stages: StageResult[];
  built?: string;
  hash?: string;
  shot?: string;
};

/** A shown finding is one line; a type error's chain is joined. */
const findingChars = 400;

/** Strict TypeScript over the part alone (and what it imports), with the ui package's settings. */
export function typeFindings(file: string): CheckFinding[] {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    join(pkg, "tsconfig.json"),
    { noEmit: true, incremental: false },
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => undefined },
  );
  if (!parsed) return [{ text: "The ui tsconfig could not be read." }];
  const { tsBuildInfoFile: _info, ...options } = parsed.options;
  const program = ts.createProgram([file], options);
  const source = program.getSourceFile(file);
  if (!source) return [{ text: `${file} was not read.` }];
  return [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)].map((d) => ({
    ...(d.start !== undefined && { line: source.getLineAndCharacterOfPosition(d.start).line + 1 }),
    rule: `TS${d.code}`,
    text: ts.flattenDiagnosticMessageText(d.messageText, " ").slice(0, findingChars),
  }));
}

async function timed(stage: CheckStage, run: () => Promise<CheckFinding[]>): Promise<StageResult> {
  const started = performance.now();
  let findings: CheckFinding[];
  try {
    findings = await run();
  } catch (error) {
    findings = [
      { text: (error instanceof Error ? error.message : String(error)).slice(0, findingChars * 4) },
    ];
  }
  return { stage, ok: findings.length === 0, ms: Math.round(performance.now() - started), findings };
}

/**
 * The fast lane's checks on one written part: the looks-only check and the type check (both always run, so
 * one round reports everything they find), then the build and one render with a screenshot. A stage runs only
 * when every stage before it passed. Writes `<out>/check.json` and returns the report.
 */
export async function checkTrialPart(file: string, part: string, out: string): Promise<CheckReport> {
  await mkdir(out, { recursive: true });
  const source = await readFile(file, "utf8");
  const prompt = await readFile(file.replace(/\.tsx$/u, ".prompt.md"), "utf8").catch(() => undefined);
  const name = relative(pkg, file);
  const stages = [
    await timed("purity", async () =>
      checkPart({ file: name, source, prompt }).map(({ line, rule, reason }) => ({
        line,
        rule,
        text: reason,
      })),
    ),
    await timed("types", async () => typeFindings(file)),
  ];
  const report: CheckReport = { ok: false, stages };
  let built: BuiltPart | undefined;
  if (stages.every(({ ok }) => ok))
    stages.push(
      await timed("build", async () => {
        built = await buildPart(file, part);
        report.built = join(out, `${part}.json`);
        report.hash = built.hash;
        await writeFile(report.built, `${JSON.stringify(built, null, 2)}\n`);
        return [];
      }),
    );
  if (built && stages.every(({ ok }) => ok))
    stages.push(
      await timed("render", async () => {
        const shot = join(out, `${part}.png`);
        const problems = await shootPart(built!, shot);
        report.shot = shot;
        return problems.map((text) => ({ text: text.slice(0, findingChars) }));
      }),
    );
  report.ok = stages.length === 4 && stages.every(({ ok }) => ok);
  await writeFile(join(out, "check.json"), `${JSON.stringify(report, null, 2)}\n`);
  return report;
}

async function main(args: string[]) {
  const [file, ...rest] = args;
  const flag = (name: string) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
  const out = flag("--out");
  const part = flag("--part");
  if (!file || !out || !part)
    throw new Error("Usage: pnpm trial:check <src/trial/Id.tsx> --part <part-id> --out <dir>");
  const report = await checkTrialPart(resolve(file), part, resolve(out));
  for (const { stage, ok, ms, findings } of report.stages) {
    console.log(`${ok ? "PASS" : "FAIL"} ${stage} (${ms} ms)`);
    for (const finding of findings)
      console.log(
        `  ${finding.line ? `line ${finding.line} ` : ""}${finding.rule ? `[${finding.rule}] ` : ""}${finding.text}`,
      );
  }
  console.log(join(resolve(out), "check.json"));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).then(
    () => process.exit(0),
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exit(2);
    },
  );
