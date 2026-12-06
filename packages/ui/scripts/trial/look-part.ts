import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser } from "playwright-core";
import { createServer } from "vite";
import { builtPartSchema, presets, type BuiltPart } from "../../src/catalog";
import { bundleChecks, galleryConfig, launchChrome } from "../look";
import type { LookIssue } from "../look/checks";

/** The theme axes the slow lane draws a part across (the look tool's presets and modes, plus density). */
export const lookAxes = {
  width: 390,
  modes: ["light", "dark"],
  densities: ["comfortable", "compact"],
  readyMs: 60_000,
  gutter: 120,
  viewportHeight: 900,
} as const;

/** Issue kinds that make a part unreadable in a theme: the look checks' contrast family, and a frame that threw. */
export const blockingKinds = ["contrast", "graphic", "faint", "threw", "console"] as const;

export type LookSheet = { mode: string; density: string; shot: string; issues: LookIssue[] };
export type LookReport = { ok: boolean; frames: number; blocking: LookIssue[]; sheets: LookSheet[] };

async function sheet(
  browser: Browser,
  base: string,
  built: BuiltPart,
  axes: { mode: string; density: string },
  out: string,
  checks: string,
): Promise<LookSheet & { frames: number }> {
  const ids = presets.map(({ id }) => id);
  const page = await browser.newPage({
    viewport: {
      width: lookAxes.width * ids.length + lookAxes.gutter * 2,
      height: lookAxes.viewportHeight,
    },
  });
  const issues: LookIssue[] = [];
  page.on(
    "console",
    (message) =>
      message.type() === "error" &&
      issues.push({ kind: "console", frame: "page", part: "-", detail: message.text() }),
  );
  page.on("pageerror", (error) =>
    issues.push({ kind: "console", frame: "page", part: "-", detail: error.message }),
  );
  try {
    await page.addInitScript(
      `globalThis.__trialPart = ${JSON.stringify(built)}; globalThis.__name = (fn) => fn;`,
    );
    const query = new URLSearchParams({
      trial: "1",
      w: String(lookAxes.width),
      mode: axes.mode,
      density: axes.density,
    });
    for (const id of ids) query.append("preset", id);
    await page.goto(`${base}?${query}`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-trial-ready]", { timeout: lookAxes.readyMs });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const shot = join(out, `${axes.mode}-${axes.density}.png`);
    await page.locator("[data-trial-ready]").screenshot({ path: shot });
    const thrown = await page.evaluate(() =>
      Array.from(document.querySelectorAll("[data-trial-error]")).map((node) => ({
        kind: "threw",
        frame: node.getAttribute("data-trial-error") ?? "",
        part: "-",
        detail: node.textContent ?? "",
      })),
    );
    await page.addScriptTag({ content: checks });
    const found = await page.evaluate(() =>
      (window as unknown as { lookChecks: { find(): LookIssue[] } }).lookChecks.find(),
    );
    const frames = await page.locator("[data-look-frame]").count();
    return { ...axes, shot, issues: [...issues, ...thrown, ...found], frames };
  } finally {
    await page.close();
  }
}

/**
 * The slow lane's theme check (trial parts plan, T4): draw a built part's examples in the gallery's `?trial=1`
 * page across every preset, both modes and both densities, and run the look tool's own browser checks on each
 * frame. A part passes when no frame threw and no check found unreadable text or graphics.
 */
export async function lookPart(built: BuiltPart, out: string): Promise<LookReport> {
  await mkdir(out, { recursive: true });
  const checks = await bundleChecks();
  const server = await createServer(galleryConfig(0));
  await server.listen();
  const base = server.resolvedUrls?.local[0];
  const sheets: LookSheet[] = [];
  let frames = 0;
  try {
    if (!base) throw new Error("The gallery did not start.");
    const browser = await launchChrome();
    try {
      for (const mode of lookAxes.modes)
        for (const density of lookAxes.densities) {
          const { frames: drawn, ...done } = await sheet(
            browser,
            base,
            built,
            { mode, density },
            out,
            checks,
          );
          frames += drawn;
          sheets.push(done);
        }
    } finally {
      await browser.close();
    }
  } finally {
    await server.close();
  }
  const blocking = sheets.flatMap(({ issues }) =>
    issues.filter(({ kind }) => (blockingKinds as readonly string[]).includes(kind)),
  );
  const report = { ok: blocking.length === 0 && frames > 0, frames, blocking, sheets };
  await writeFile(join(out, "look.json"), `${JSON.stringify(report, null, 2)}\n`);
  return report;
}

async function main(args: string[]) {
  const [file, ...rest] = args;
  const out = rest.includes("--out") ? rest[rest.indexOf("--out") + 1] : undefined;
  if (!file || !out) throw new Error("Usage: pnpm trial:look <built-part.json> --out <dir>");
  const built = builtPartSchema.parse(JSON.parse(await readFile(resolve(file), "utf8")));
  const report = await lookPart(built, resolve(out));
  console.log(`${report.ok ? "PASS" : "FAIL"} ${report.frames} frames, ${report.blocking.length} blocking`);
  for (const issue of report.blocking.slice(0, 40))
    console.log(`  ${issue.kind} ${issue.frame} ${issue.part}: ${issue.detail}`);
  console.log(join(resolve(out), "look.json"));
  return report.ok;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2)).then(
    (ok) => process.exit(ok ? 0 : 1),
    (error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exit(2);
    },
  );
