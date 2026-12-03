import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { galleryConfig, launchChrome } from "../../../scripts/look";
import { size } from "../../catalog";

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
}, 60000);
afterAll(async () => {
  await browser?.close();
  await server?.close();
});
const frame = () => page.locator("[data-look-frame]");
const menu = () => page.getByRole("button", { name: "Menu", exact: true });
const close = () => page.getByRole("button", { name: "Close", exact: true });
const dialog = () => page.getByRole("dialog");
async function visit(id = "closed") {
  await page.goto(`${server.resolvedUrls!.local[0]}?c=KitDrawer&w=390&preset=calm&mode=light&case=${id}`);
  await expect.poll(() => frame().count(), { message: errors.join("\n") }).toBe(1);
}
async function opened() {
  await menu().click();
  await expect.poll(() => dialog().count()).toBe(1);
  await expect
    .poll(() =>
      dialog().evaluate((node) =>
        Math.abs(node.getBoundingClientRect().x - node.parentElement!.getBoundingClientRect().x),
      ),
    )
    .toBeLessThan(1);
}
async function closed() {
  await expect.poll(() => dialog().count()).toBe(0);
  await expect.poll(() => menu().evaluate((node) => document.activeElement === node)).toBe(true);
}

it("opens from Menu, traps focus, registers rows, navigates and restores the trigger", async () => {
  await visit();
  await opened();
  expect(await page.getByRole("button", { name: "Messages", exact: true }).innerText()).toBe("Messages");
  expect(await page.getByRole("button", { name: "Schedule, 2", exact: true }).innerText()).toMatch(/2/);
  expect(await close().evaluate((node) => document.activeElement === node)).toBe(true);
  await close().press("Shift+Tab");
  const footer = page.getByRole("button", { name: "Settings", exact: true });
  expect(await footer.evaluate((node) => document.activeElement === node)).toBe(true);
  await footer.press("Tab");
  expect(await close().evaluate((node) => document.activeElement === node)).toBe(true);
  const today = page.getByRole("button", { name: "Today", exact: true });
  const bounds = await today.boundingBox();
  expect(bounds!.height).toBeGreaterThanOrEqual(size.control.md);
  await today.press("Enter");
  await closed();
  expect(await frame().getAttribute("data-shell-tap")).toBe("drawer_light_closed/shell/drawer/today");
  expect(await frame().getAttribute("data-shell-registered")).toBe("true");
  await opened();
  expect(await page.getByRole("button", { name: "Today", exact: true }).getAttribute("aria-current")).toBe(
    "page",
  );
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await closed();
  expect(await frame().getAttribute("data-shell-tap")).toBe("drawer_light_closed/shell/drawer/settings");
});

it("dismisses with Close, Escape, scrim and a leading swipe, not vertical scrolling or trailing swipes", async () => {
  await visit();
  for (const kind of ["close", "escape", "scrim", "swipe"]) {
    await opened();
    if (kind === "close") await close().click();
    if (kind === "escape") await close().press("Escape");
    if (kind === "scrim") {
      const box = await frame().boundingBox();
      await page.mouse.click(box!.x + box!.width - 20, box!.y + 200);
    }
    if (kind === "swipe") {
      const box = await dialog().boundingBox();
      await page.mouse.move(box!.x + 200, box!.y + 30);
      await page.mouse.down();
      await page.mouse.move(box!.x + 100, box!.y + 30, { steps: 5 });
      await page.mouse.up();
    }
    await closed();
  }
  await opened();
  const box = await dialog().boundingBox();
  for (const [dx, dy] of [
    [100, 0],
    [0, 100],
  ]) {
    await page.mouse.move(box!.x + 100, box!.y + 30);
    await page.mouse.down();
    await page.mouse.move(box!.x + 100 + dx!, box!.y + 30 + dy!, { steps: 5 });
    await page.mouse.up();
    expect(await dialog().count()).toBe(1);
  }
  await page.getByRole("button", { name: "Today", exact: true }).press("Enter");
  await closed();
  expect(await frame().getAttribute("data-shell-tap")).toBe("drawer_light_closed/shell/drawer/today");
  expect(errors).toEqual([]);
});

it("keeps all eight long labels scrollable and the footer reachable", async () => {
  await visit("long_labels");
  const last = page.getByRole("button", {
    name: "Saved ideas and seasonal growing recommendations",
    exact: true,
  });
  await last.scrollIntoViewIfNeeded();
  const row = await last.boundingBox();
  const panel = await dialog().boundingBox();
  expect(row!.x + row!.width).toBeLessThanOrEqual(panel!.x + panel!.width);
  await last.click();
  await closed();
  expect(await frame().getAttribute("data-shell-tap")).toBe("drawer_light_long_labels/shell/drawer/saved");
});

it("captures normal and reduced-motion entry, exit and interrupted reopening", async () => {
  for (const reduced of [false, true]) {
    await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" });
    await visit();
    await page.clock.install();
    await page.clock.pauseAt(new Date());
    const path = `shots/KitDrawer-motion/${reduced ? "reduced" : "normal"}`;
    await frame().screenshot({ path: `${path}-0-closed.png` });
    await menu().click();
    await page.clock.runFor(64);
    await frame().screenshot({ path: `${path}-1-enter-64ms.png` });
    const middle = await dialog().evaluate((node) => ({
      x: node.getBoundingClientRect().x - node.parentElement!.getBoundingClientRect().x,
      opacity: Number(getComputedStyle(node).opacity),
    }));
    if (reduced) {
      expect(middle.x).toBe(0);
      expect(middle.opacity).toBe(1);
      const scrimOpacity = await page
        .getByTestId("drawer_light_closed/shell/drawer_scrim")
        .evaluate((node) => Number(getComputedStyle(node).opacity));
      expect(scrimOpacity).toBeGreaterThan(0);
      expect(scrimOpacity).toBeLessThan(0.4);
    } else expect(middle.x).toBeLessThan(0);
    await page.clock.runFor(1200);
    await frame().screenshot({ path: `${path}-2-open.png` });
    await close().click();
    await page.clock.runFor(50);
    await frame().screenshot({ path: `${path}-3-exit-50ms.png` });
    expect(
      await page.locator('[data-drawer-state="exiting"] [data-testid]:not([data-testid=""])').count(),
    ).toBe(0);
    expect(await page.locator('[data-drawer-state="exiting"]').getAttribute("inert")).not.toBeNull();
    await menu().click();
    await page.clock.runFor(1200);
    expect(await dialog().count()).toBe(1);
    await close().click();
    await page.clock.runFor(1200);
    await frame().screenshot({ path: `${path}-4-return.png` });
    await closed();
    await menu().click();
    await page.clock.runFor(1200);
    await page.getByRole("button", { name: "Today", exact: true }).click();
    // No exit-clock advance: navigation feedback must already be committed.
    expect(await page.getByTestId("drawer_light_closed/shell/title").innerText()).toBe("Today");
    expect(await page.locator('[data-drawer-state="exiting"]').count()).toBe(1);
    await frame().screenshot({ path: `${path}-5-row-immediate.png` });
    await page.clock.runFor(50);
    await frame().screenshot({ path: `${path}-6-row-exit-50ms.png` });
    await page.clock.runFor(1200);
    await frame().screenshot({ path: `${path}-7-row-settled.png` });
    await menu().click();
    await page.clock.runFor(1200);
    expect(await page.getByRole("button", { name: "Today", exact: true }).getAttribute("aria-current")).toBe(
      "page",
    );
    await frame().screenshot({ path: `${path}-8-row-reopened.png` });
  }
  expect(errors).toEqual([]);
}, 60000);
