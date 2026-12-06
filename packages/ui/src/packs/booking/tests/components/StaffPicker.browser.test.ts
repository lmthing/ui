import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { packModels } from "@lmthing/ui/catalog";
import { launchChrome } from "../../../../../scripts";
import { galleryConfig } from "../../../../../scripts/look";

let server: ViteDevServer;
let browser: Browser;

beforeAll(async () => {
  server = await createServer(galleryConfig(0));
  await server.listen();
  browser = await launchChrome();
});

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

it.each([320, 390])("keeps each StaffPicker label inside the card at %i px", async (width) => {
  const page = await browser.newPage({ viewport: { width: width + 64, height: 720 } });
  const use = packModels.booking.uses.findIndex(({ component }) => component === "StaffPicker");
  try {
    await page.goto(
      new URL(`?model=booking&mode=light&w=${width}&uses=${use}`, server.resolvedUrls!.local[0]).href,
    );
    const frame = page.locator('[data-look-frame="StaffPicker_client_light"]');
    const labels = frame.locator(
      '[data-testid$="/anyone_name"], [data-testid$="/name"], [data-testid$="/role"]',
    );
    await labels.last().waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
    });
    expect(await frame.locator('[data-testid$="/name"]').count()).toBe(3);
    const card = (await frame.locator('[data-testid$="/root"]').first().boundingBox())!;
    for (const label of await labels.all()) {
      const box = (await label.boundingBox())!;
      expect(box.x, await label.innerText()).toBeGreaterThanOrEqual(card.x);
      expect(box.x + box.width, await label.innerText()).toBeLessThanOrEqual(card.x + card.width);
    }
  } finally {
    await page.close();
  }
});
