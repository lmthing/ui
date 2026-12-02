import { afterAll, beforeAll, expect, test } from "vitest";
import { mkdir } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import type { Browser, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { bundleChecks, galleryConfig, launchChrome } from "../scripts/look";

let server: ViteDevServer;
let browser: Browser;
const directory = fileURLToPath(new URL("../shots/FlowSingletonLists/", import.meta.url));
beforeAll(async () => {
  server = await createServer(galleryConfig(0));
  await server.listen();
  browser = await launchChrome();
  if (process.env.FLOW_EVIDENCE === "1") await mkdir(directory, { recursive: true });
}, 90_000);
afterAll(async () => {
  await browser?.close();
  await server?.close();
});

async function capture(page: Page, name: string) {
  if (process.env.FLOW_EVIDENCE === "1")
    await page.locator("[data-flow-phone]").screenshot({ path: directory + name + ".png" });
}

test.each(["no-preference", "reduce"] as const)(
  "single-choice lists work with %s motion",
  async (reducedMotion) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion });
    page.setDefaultTimeout(8_000);
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const phone = page.locator("[data-flow-phone]");
    const act = (label: string) => phone.getByText(label, { exact: true }).click();
    try {
      for (const id of ["manage_collection", "recurring_reminders"]) {
        await page.goto(server.resolvedUrls!.local[0]! + "?flows=" + id);
        const filter = id === "manage_collection";
        const step = filter ? "filter" : "repeat";
        if (filter) await act("Filter");
        await page.getByLabel("Collection layout").selectOption({ label: "List" });
        expect((await phone.boundingBox())!.width).toBe(390);
        await capture(page, id + "-many-before-" + reducedMotion);
        const third = phone.getByTestId(`${step}/collection/r3/root`);
        await third.focus();
        await page.keyboard.press("Enter");
        await phone.getByTestId(`${step}/collection/r3/badge`).waitFor();
        expect(await phone.getByText("Selected", { exact: true }).count()).toBe(1);
        expect(await phone.getAttribute("data-flow-phone")).toBe(step);
        await capture(page, id + "-many-selected-" + reducedMotion);
        for (const layout of ["Choice", "Chips", "List"])
          await page.getByLabel("Collection layout").selectOption({ label: layout });
        await phone.getByTestId(`${step}/collection/r3/badge`).waitFor();
        await act(filter ? "Show results" : "Use this repeat");
        if (filter) {
          await phone.getByText("Office · 1 plant", { exact: true }).waitFor();
          await act("Filter");
          await page.getByLabel("Collection layout").selectOption({ label: "List" });
          await act("Hallway");
          await act("Show results");
          await phone.getByText("No plants in Hallway", { exact: true }).waitFor();
          await act("Change filter");
          await phone.getByRole("button", { name: "Back", exact: true }).click();
          await phone.getByText("Office · 1 plant", { exact: true }).waitFor();
        } else {
          await act("Continue");
          await act("Review schedule");
          await phone.getByText("Every 14 days from the first due date", { exact: true }).waitFor();
        }
        await page.getByLabel("Sample path").selectOption("one_item");
        expect(await page.getByLabel("Collection layout").inputValue()).toBe("2");
        expect(await page.getByRole("option", { name: "Chips", exact: true }).isDisabled()).toBe(true);
        expect(await page.getByRole("option", { name: "Choice", exact: true }).isDisabled()).toBe(true);
        expect(
          await phone.locator(`[data-testid^="${step}/collection/r"][data-testid$="/title"]`).count(),
        ).toBe(1);
        await capture(page, id + "-one-item-" + reducedMotion);
        if (filter) {
          await phone.getByRole("button", { name: "Back", exact: true }).click();
          await phone.getByText("All rooms · 3 plants", { exact: true }).waitFor();
          await act("Filter");
        }
        await phone.getByTestId(`${step}/collection/r1/root`).click();
        await phone.getByTestId(`${step}/collection/r1/root`).click();
        expect(await phone.getByText("Selected", { exact: true }).count()).toBe(1);
        await act(filter ? "Show results" : "Use this repeat");
        await page.locator(`[data-flow-phone="${filter ? "browse" : "first_date"}"]`).waitFor();
        if (filter) {
          await phone.getByText("Kitchen · 2 plants", { exact: true }).waitFor();
          await act("Filter");
        } else await phone.getByRole("button", { name: "Back", exact: true }).click();
        expect(await page.getByLabel("Collection layout").inputValue()).toBe("2");
        await phone.getByTestId(`${step}/collection/r1/badge`).waitFor();
      }
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  },
  90_000,
);

test("captures the changed look gallery cells with readable part marks", async () => {
  const page = await browser.newPage({ viewport: { width: 510, height: 900 } });
  const frames = [
    "manage_collection_filter_list",
    "manage_collection_one_item",
    "recurring_reminders_repeat_list",
    "recurring_reminders_one_item",
  ];
  try {
    await page.goto(server.resolvedUrls!.local[0]! + "?c=FlowBlueprints&w=390&preset=calm&mode=light");
    await page.locator("[data-look-frame]").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const id of frames) {
      const frame = page.locator(`[data-look-frame="${id}"]`);
      expect(await frame.count()).toBe(1);
      expect((await frame.boundingBox())!.width).toBe(390);
      if (process.env.FLOW_EVIDENCE === "1") await frame.screenshot({ path: directory + id + ".png" });
    }
    await page.addScriptTag({ content: await bundleChecks() });
    const issues = await page.evaluate(() => window.lookChecks.find());
    expect(issues.filter(({ frame }) => frames.includes(frame))).toEqual([]);
    await page.evaluate(() => window.lookChecks.drawMarks());
    if (process.env.FLOW_EVIDENCE === "1")
      for (const id of frames)
        await page.locator(`[data-look-frame="${id}"]`).screenshot({ path: directory + id + "-marks.png" });
  } finally {
    await page.close();
  }
}, 90_000);
