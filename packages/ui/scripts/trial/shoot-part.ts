import { createServer } from "vite";
import type { BuiltPart } from "../../src/catalog";
import { galleryConfig, launchChrome } from "../look";

/** The render's own bounds: one page, one wait for the frames to draw. */
const shootLimits = { width: 390, viewportHeight: 900, readyMs: 60_000, columns: 2, gutter: 120 } as const;

/**
 * Draw one built trial part in the gallery's `?trial=1` page (the phone's loader, every example, calm light
 * and dark) and save one full-page screenshot. Returns what went wrong: a module that does not load, a frame
 * that throws or draws nothing, console errors. An empty list is a pass.
 */
export async function shootPart(built: BuiltPart, shot: string): Promise<string[]> {
  const server = await createServer(galleryConfig(0));
  await server.listen();
  const base = server.resolvedUrls?.local[0];
  if (!base) {
    await server.close();
    return ["The gallery did not start."];
  }
  const browser = await launchChrome();
  const problems: string[] = [];
  try {
    const page = await browser.newPage({
      viewport: {
        width: shootLimits.width * shootLimits.columns + shootLimits.gutter * 2,
        height: shootLimits.viewportHeight,
      },
    });
    await page.addInitScript(`globalThis.__trialPart = ${JSON.stringify(built)};`);
    page.on(
      "console",
      (message) => message.type() === "error" && problems.push(`console: ${message.text()}`),
    );
    page.on("pageerror", (error) => problems.push(`page error: ${error.message}`));
    await page.goto(`${base}?trial=1&w=${shootLimits.width}`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-trial-ready]", { timeout: shootLimits.readyMs });
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    const frames = await page.evaluate(() => ({
      errors: Array.from(document.querySelectorAll("[data-trial-error]")).map(
        (node) => `${node.getAttribute("data-trial-error")}: ${node.textContent ?? ""}`,
      ),
      empty: Array.from(document.querySelectorAll("[data-trial-drawn]"))
        .filter((node) => node.getBoundingClientRect().height < 1)
        .map((node) => node.getAttribute("data-trial-drawn") ?? ""),
      drawn: document.querySelectorAll("[data-trial-drawn]").length,
    }));
    problems.push(...frames.errors.map((error) => `threw while drawing ${error}`));
    problems.push(...frames.empty.map((frame) => `drew nothing in ${frame}`));
    if (!frames.errors.length && !frames.drawn) problems.push("no example was drawn");
    await page.locator("[data-trial-ready]").screenshot({ path: shot });
  } finally {
    await browser.close();
    await server.close();
  }
  return problems;
}
