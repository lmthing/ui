import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { checkScreen, components } from "@lmthing/ui/catalog";
import { signatureHomePairs } from "../../../apps/gallery/fixtures/signature-homes";
import { galleryConfig, launchChrome } from "../scripts/look";

let server: ViteDevServer;
let browser: Browser;

beforeAll(async () => {
  server = await createServer(galleryConfig(0));
  await server.listen();
  browser = await launchChrome();
}, 90000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

const requiredFacts = {
  focus: ["Water today", "Bathroom · Today", "Living room · Thursday", "Kitchen · Saturday", "Due today"],
  agenda: ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "Walks today"],
  collection: ["Available", "On loan", "Tools"],
  overview: ["09:10", "09:20", "09:30", "Arrived", "Expected"],
};

it.each(Object.keys(signatureHomePairs) as (keyof typeof signatureHomePairs)[])(
  "%s preserves facts, catalog budgets and mounted record actions in both layouts",
  async (priority) => {
    const { ordinary, signature, records } = signatureHomePairs[priority];
    for (const screen of [ordinary, signature, ...records])
      expect(checkScreen(screen, components)).toEqual([]);

    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.goto(`${server.resolvedUrls!.local[0]}?c=SignatureHomes`);
      for (const layout of ["ordinary", "signature"]) {
        const frame = page.locator(`[data-look-frame="${ordinary.id}_${layout}"]`);
        await frame.waitFor();
        expect((await frame.boundingBox())?.width).toBe(390);
        const text = await frame.innerText();
        for (const fact of requiredFacts[priority]) expect(text).toContain(fact);
        for (const [index, record] of records.entries()) {
          const address = `${ordinary.id}/collection/r${index + 1}`;
          const row = frame.getByTestId(`${address}/root`);
          await row.scrollIntoViewIfNeeded();
          expect(await row.isVisible()).toBe(true);
          if (priority === "overview") {
            expect(await frame.getByTestId(`${address}/badge`).isVisible()).toBe(true);
            expect(await frame.getByTestId(`${address}/trail`).isVisible()).toBe(true);
          }
          await row.press("Enter");
          await frame.locator(`[data-testid="${record.id}/facts/root"]`).waitFor();
          expect(await frame.getAttribute("data-current-screen")).toBe(record.id);
          await frame.getByTestId(`${record.id}/heading/back`).click();
          await row.waitFor();
        }
        if (priority === "focus") {
          const highlight = frame.getByTestId(`${ordinary.id}/highlight/root`);
          await highlight.click();
          await frame.getByTestId("fern/heading/back").click();
          await highlight.waitFor();
        }
      }
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  },
);
