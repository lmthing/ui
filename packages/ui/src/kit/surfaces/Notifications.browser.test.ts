import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { galleryConfig, launchChrome } from "../../../scripts/look";
import { size } from "../../catalog";

let browser: Browser, server: ViteDevServer;

beforeAll(async () => {
  server = await createServer(galleryConfig(0));
  await server.listen();
  browser = await launchChrome();
});

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

it("opens the addressed delivery, keeps focus in place and derives the badge from unread rows", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(`${server.resolvedUrls!.local[0]}?c=Notifications`, {
      waitUntil: "domcontentloaded",
      timeout: 75_000,
    });
    const push = page.getByRole("region", { name: "Push notification" }).getByRole("button");
    const inbox = page.getByRole("region", { name: "Notifications", exact: true });
    const orchid = inbox.getByRole("button", { name: /^Orchid care updated/ });
    await orchid.waitFor({ timeout: 15_000 }).catch((error: unknown) => {
      throw new Error([String(error), ...errors].join("\n"));
    });
    expect(await inbox.getByRole("listitem").count()).toBe(3);
    expect(await page.getByRole("tab", { name: "Notifications, 2" }).isVisible()).toBe(true);
    expect((await orchid.boundingBox())!.height).toBeGreaterThanOrEqual(size.control.md);
    await orchid.press("Enter");
    expect(await page.getByRole("status").textContent()).toBe("Opened: Orchid care updated");
    expect(await orchid.evaluate((el) => document.activeElement === el)).toBe(true);
    expect(await inbox.getByText("Unread", { exact: true }).count()).toBe(1);
    expect(await page.getByRole("tab", { name: "Notifications, 1" }).isVisible()).toBe(true);
    await orchid.press("Space");
    expect(await page.getByRole("tab", { name: "Notifications, 1" }).isVisible()).toBe(true);
    await push.click();
    expect(await page.getByRole("status").textContent()).toBe("Opened: Water the fern tomorrow");
    expect(await page.getByRole("tab", { name: "Notifications", exact: true }).isVisible()).toBe(true);
    expect(await inbox.getByText("Unread", { exact: true }).count()).toBe(0);

    for (const [name, note] of [
      ["Email mock", "No email is sent."],
      ["SMS mock", "No text message is sent."],
    ] as const) {
      const sheet = page.getByRole("region", { name, exact: true });
      expect(await sheet.getByText(note, { exact: true }).isVisible()).toBe(true);
      expect(await sheet.locator("a, button, input, [tabindex], [role=alert]").count()).toBe(0);
    }
  } finally {
    await page.close();
  }
}, 120_000);
