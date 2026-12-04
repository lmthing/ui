import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { launchChrome } from "../../../scripts";
import { galleryConfig } from "../../../scripts/look";

let server: ViteDevServer, browser: Browser, page: Page;
const route = "/field-pickers";
const fixture = new URL("./fixture.tsx", import.meta.url).pathname;
const errors: string[] = [];
const section = (lang: string) => page.getByTestId(lang);
const input = (lang: string, id: string) => section(lang).getByTestId(`pickers/${id}/field`);
const toggle = (lang: string, id: string) =>
  section(lang)
    .getByTestId(`pickers/${id}/root`)
    .getByRole("button", { name: /^Choose/ });
const stored = (lang: string, id: string) =>
  page.evaluate(
    ([l, i]) => (globalThis as unknown as { readField(l: string, i: string): unknown }).readField(l!, i!),
    [lang, id],
  );
const focused = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label"));

beforeAll(async () => {
  server = await createServer({
    ...galleryConfig(0),
    plugins: [
      {
        name: "field-pickers-fixture",
        configureServer({ middlewares }) {
          middlewares.use(route, (_request, response) => {
            response.setHeader("Content-Type", "text/html");
            response.end(
              `<!doctype html><style>body{margin:0}</style><div id="root"></div><script type="module" src="/@fs${fixture}"></script>`,
            );
          });
        },
      },
    ],
  });
  await server.listen();
  browser = await launchChrome();
  page = await browser.newPage({ viewport: { width: 760, height: 1400 }, reducedMotion: "reduce" });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript("globalThis.process ??= { env: {} }; globalThis.__name = (fn) => fn");
  await page.goto(new URL(route, server.resolvedUrls!.local[0]).href);
  try {
    await input("en-US", "date").waitFor({ timeout: 12000 });
  } catch (error) {
    throw new Error(`Fixture did not mount: ${errors.join("; ")}`, { cause: error });
  }
}, 60000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

it("opens a month grid from a tap on the date box and writes the picked day", async () => {
  expect(await input("en-US", "date").inputValue()).toBe("Dec 5, 2026");
  expect(await toggle("en-US", "date").getAttribute("aria-expanded")).toBe("false");
  await input("en-US", "date").click();
  expect(await toggle("en-US", "date").getAttribute("aria-expanded")).toBe("true");
  const en = section("en-US");
  expect(await en.getByText("December 2026", { exact: true }).count()).toBe(1);
  const chosen = en.getByRole("button", { name: "Saturday, December 5, 2026" });
  expect(await chosen.getAttribute("aria-pressed")).toBe("true");
  await en.getByRole("button", { name: "Monday, December 7, 2026" }).click();
  expect(await stored("en-US", "date")).toBe("2026-12-07");
  expect(await input("en-US", "date").inputValue()).toBe("Dec 7, 2026");
  expect(await toggle("en-US", "date").getAttribute("aria-expanded")).toBe("false");
  expect(await focused()).toBe("Choose date");
});

it("moves through days and months by keyboard and closes on Escape without writing", async () => {
  await toggle("en-US", "date").focus();
  await page.keyboard.press("Enter");
  expect(await focused()).toBe("Monday, December 7, 2026");
  await page.keyboard.press("ArrowRight");
  expect(await focused()).toBe("Tuesday, December 8, 2026");
  await page.keyboard.press("ArrowDown");
  expect(await focused()).toBe("Tuesday, December 15, 2026");
  await page.keyboard.press("PageDown");
  expect(await focused()).toBe("Friday, January 15, 2027");
  expect(await section("en-US").getByText("January 2027", { exact: true }).count()).toBe(1);
  await page.keyboard.press("Home");
  expect(await focused()).toBe("Sunday, January 10, 2027");
  await page.keyboard.press("Escape");
  expect(await toggle("en-US", "date").getAttribute("aria-expanded")).toBe("false");
  expect(await focused()).toBe("Choose date");
  expect(await stored("en-US", "date")).toBe("2026-12-07");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  expect(await stored("en-US", "date")).toBe("2026-12-06");
  await input("en-US", "date").focus();
  await page.keyboard.press("Alt+ArrowDown");
  expect(await focused()).toBe("Sunday, December 6, 2026");
  await page.keyboard.press("Escape");
});

it("picks a time of day with hours, day period and five-minute steps", async () => {
  await toggle("en-US", "time").click();
  const picker = section("en-US").getByTestId("pickers/time/root");
  await picker.getByRole("group", { name: "Hour" }).getByRole("button", { name: "6", exact: true }).click();
  await picker.getByRole("button", { name: "PM", exact: true }).click();
  await picker.getByRole("button", { name: "45", exact: true }).click();
  expect(await stored("en-US", "time")).toBeUndefined();
  await picker.getByRole("button", { name: "Done" }).click();
  expect(await stored("en-US", "time")).toBe("18:45");
  expect(await input("en-US", "time").inputValue()).toBe("6:45 PM");
});

it("reads a typed time the way people say it", async () => {
  await input("en-US", "blank").fill("9:30 pm");
  expect(await stored("en-US", "blank")).toBe("21:30");
  await input("en-US", "blank").blur();
  expect(await input("en-US", "blank").inputValue()).toBe("9:30 PM");
});

it("offers date then time for an instant and keeps its offset", async () => {
  await toggle("en-US", "instant").click();
  const picker = section("en-US").getByTestId("pickers/instant/root");
  expect(await toggle("en-US", "instant").getAttribute("aria-label")).toBe("Choose date and time");
  expect(await picker.getByText("November 2026", { exact: true }).count()).toBe(1);
  await picker.getByRole("button", { name: "Next month" }).click();
  await picker.getByRole("button", { name: "Tuesday, December 1, 2026" }).click();
  expect(await stored("en-US", "instant")).toBeUndefined();
  expect(await picker.getByRole("button", { name: "Change date, Tuesday, December 1, 2026" }).count()).toBe(
    1,
  );
  await picker.getByRole("group", { name: "Hour" }).getByRole("button", { name: "3", exact: true }).click();
  await picker.getByRole("button", { name: "PM", exact: true }).click();
  await picker.getByRole("button", { name: "30", exact: true }).click();
  await picker.getByRole("button", { name: "Done" }).click();
  expect(await stored("en-US", "instant")).toBe("2026-12-01T15:30Z");
  expect(await input("en-US", "instant").inputValue()).toBe("Dec 1, 2026, 3:30 PM UTC");
});

it("follows the screen language for week start and the 24-hour clock", async () => {
  await toggle("fr-FR", "date").click();
  const fr = section("fr-FR").getByTestId("pickers/date/root");
  expect(await fr.getByText("décembre 2026", { exact: true }).count()).toBe(1);
  const firstDay = await fr.getByRole("button", { name: /^mardi 1 décembre 2026/ }).boundingBox();
  const secondWeek = await fr.getByRole("button", { name: /^lundi 7 décembre 2026/ }).boundingBox();
  // December 2026 starts on a Tuesday; Monday the 7th opens the second row in the first column.
  expect(secondWeek!.x).toBeLessThan(firstDay!.x);
  await page.keyboard.press("Escape");
  await toggle("fr-FR", "time").click();
  const time = section("fr-FR").getByTestId("pickers/time/root");
  expect(await time.getByRole("group", { name: "Hour" }).getByRole("button").count()).toBe(24);
  expect(await time.getByRole("group", { name: "Morning or afternoon" }).count()).toBe(0);
  await time.getByRole("button", { name: "17", exact: true }).click();
  await time.getByRole("button", { name: "Done" }).click();
  expect(await stored("fr-FR", "time")).toBe("17:00");
  expect(await input("fr-FR", "time").inputValue()).toBe("17:00");
});

it("fits a 320px phone without sideways overflow", async () => {
  await toggle("en-US", "time").click();
  const root = section("en-US");
  const width = (await root.boundingBox())!.width;
  expect(width).toBeLessThanOrEqual(320);
  const overflow = await root.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  for (const button of await root.getByRole("button").all()) {
    const box = (await button.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
  }
  expect(errors).toEqual([]);
});
