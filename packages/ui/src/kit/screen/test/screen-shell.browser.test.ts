import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { galleryConfig, launchChrome } from "../../../../scripts/look";
import { size } from "../../../catalog";

let server: ViteDevServer;
let browser: Browser;
let page: Page;
const errors: string[] = [];

beforeAll(async () => {
  server = await createServer(galleryConfig(0));
  await server.listen();
  browser = await launchChrome();
  page = await browser.newPage({ viewport: { width: 430, height: 800 } });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${server.resolvedUrls!.local[0]}?c=ScreenShell&w=390&preset=calm&mode=light`);
}, 60000);
afterAll(async () => {
  await browser?.close();
  await server?.close();
});

const prefix = "shell_calm_light_";
const frame = (id: string) => page.locator(`[data-look-frame="${prefix}${id}"]`);

it("registers and dispatches Back and two stable action slots by pointer and keyboard", async () => {
  const view = frame("page");
  await expect.poll(() => view.getByRole("heading", { name: "Watering schedule" }).count()).toBe(1);
  for (const [part, name] of [
    ["back", "Back"],
    ["action/0", "Change date"],
    ["action/1", "Add reminder"],
  ] as const) {
    const address = `${prefix}page/shell/${part}`;
    const button = view.getByRole("button", { name, exact: true });
    await expect.poll(() => button.getAttribute("data-testid")).toBe(address);
    const box = await button.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(size.control.md);
    expect(box?.height).toBeGreaterThanOrEqual(size.control.md);
    if (part === "action/1") await button.press("Enter");
    else await button.click();
    await expect.poll(() => view.getAttribute("data-shell-tap")).toBe(address);
    expect(await view.getAttribute("data-shell-registered")).toBe("true");
    if (part === "back") {
      const title = view.getByTestId(`${prefix}page/shell/title`);
      expect(await title.evaluate((node) => document.activeElement === node)).toBe(true);
    }
  }
  expect(await view.getByRole("tablist").count()).toBe(0);
  expect(errors).toEqual([]);
});

it("selects a place tab using its destination and sends sheet Close to the host", async () => {
  const place = frame("place");
  const today = place.getByRole("tab", { name: "Today", exact: true });
  const plants = place.getByRole("tab", { name: "Plants", exact: true });
  expect(await place.getByRole("button", { name: "Back" }).count()).toBe(0);
  expect(await plants.getAttribute("aria-selected")).toBe("true");
  expect(await plants.innerText()).toBe("Plants");
  await today.press("Space");
  expect(await today.getAttribute("aria-selected")).toBe("true");
  expect(await today.innerText()).toBe("Today");
  expect(await plants.getAttribute("aria-selected")).toBe("false");
  expect(await place.getAttribute("data-shell-tap")).toBe(`${prefix}place/shell/r1/root`);
  expect(await place.getAttribute("data-shell-registered")).toBe("true");
  const sheet = frame("sheet");
  expect(await sheet.getByRole("tablist").count()).toBe(0);
  await sheet.getByRole("button", { name: "Close", exact: true }).click();
  expect(await sheet.getAttribute("data-shell-tap")).toBe(`${prefix}sheet/shell/close`);
  expect(await sheet.getAttribute("data-shell-registered")).toBe("true");
  expect(errors).toEqual([]);
});

it("offers all three gallery cases in light and dark for both presets", async () => {
  await page.goto(`${server.resolvedUrls!.local[0]}?c=ScreenShell`);
  await expect.poll(() => page.locator("[data-look-frame]").count()).toBe(12);
  for (const preset of ["calm", "paper"])
    for (const mode of ["light", "dark"])
      for (const id of ["page", "place", "sheet"])
        expect(await page.locator(`[data-look-frame="shell_${preset}_${mode}_${id}"]`).count()).toBe(1);
  expect(errors).toEqual([]);
});
