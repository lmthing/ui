import { mkdir } from "node:fs/promises";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { galleryConfig, launchChrome } from "../../../../scripts/look";

let server: ViteDevServer;
let browser: Browser;
const fixture = new URL("./input-focus.fixture.tsx", import.meta.url).pathname;
const shots = new URL("../../../../shots/input-focus/", import.meta.url).pathname;

beforeAll(async () => {
  const config = galleryConfig(0);
  server = await createServer({
    ...config,
    plugins: [
      ...(config.plugins ?? []),
      {
        name: "screen-input-focus",
        configureServer({ middlewares }) {
          middlewares.use("/input-focus", (_request, response) => {
            response.setHeader("Content-Type", "text/html");
            response.end(
              `<!doctype html><body style="margin:0"><div id="root"></div><script type="module" src="/@fs${fixture}"></script></body>`,
            );
          });
        },
      },
    ],
  });
  await server.listen();
  browser = await launchChrome();
  await mkdir(shots, { recursive: true });
}, 60000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

it.each(["layout", "programmatic"])(
  "keeps a controlled input focused through %s scrolling",
  async (scroll) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.addInitScript("globalThis.process ??= { env: {} }; globalThis.__name = (fn) => fn;");
      await page.goto(`${server.resolvedUrls!.local[0]}input-focus?scroll=${scroll}`);
      const field = page.getByRole("textbox", { name: "Note", exact: true });
      const body = page.locator("[data-kit-screen-body]");
      await field.waitFor({ timeout: 15000 }).catch(async (error: unknown) => {
        await page.screenshot({ path: `${shots}/${scroll}-load-error.png` });
        throw new Error(`${errors.join("\n")}\n${await page.locator("body").innerText()}\n${String(error)}`);
      });
      await body.evaluate((node) => {
        node.scrollTop = node.scrollHeight;
      });
      // Finish initial scrolling before focusing; no action below refocuses the field.
      await page.waitForTimeout(300);
      await field.focus();
      await expect.poll(() => field.evaluate((node) => document.activeElement === node)).toBe(true);
      const original = (await field.elementHandle())!;
      await body.evaluate((node) => {
        node.setAttribute("data-scroll-count", "0");
        node.addEventListener("scroll", () => {
          node.setAttribute("data-scroll-count", String(Number(node.getAttribute("data-scroll-count")) + 1));
        });
      });
      const initialHeight = await body.evaluate((node) => node.scrollHeight);
      await page.screenshot({ path: `${shots}/${scroll}-before.png` });
      const observations = [];
      for (const key of "None") {
        const previousScroll = await body.getAttribute("data-scroll-count");
        await page.keyboard.press(key);
        if (scroll === "programmatic")
          await body.evaluate((node) => {
            node.scrollTop -= 12;
          });
        if (observations.length === 0 || scroll === "programmatic") {
          await expect.poll(() => body.getAttribute("data-scroll-count")).not.toBe(previousScroll);
        }
        // Allow RN Web's throttled scroll callback and the controlled render to finish.
        await page.waitForTimeout(100);
        observations.push({
          value: await field.inputValue(),
          hostValue: await page.getByTestId("value").textContent(),
          focused: await original.evaluate((node) => node.isConnected && document.activeElement === node),
          height: await body.evaluate((node) => node.scrollHeight),
        });
      }
      await page.screenshot({ path: `${shots}/${scroll}-after.png` });
      expect(observations.map(({ value, hostValue, focused }) => ({ value, hostValue, focused }))).toEqual(
        ["N", "No", "Non", "None"].map((value) => ({ value, hostValue: value, focused: true })),
      );
      if (scroll === "layout") {
        let previousHeight = initialHeight;
        for (const { height } of observations) {
          expect(height).toBeGreaterThan(previousHeight);
          previousHeight = height;
        }
      }
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  },
);
