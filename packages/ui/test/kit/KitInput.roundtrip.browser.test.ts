import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { galleryConfig, launchChrome } from "../../scripts/look";

let server: ViteDevServer;
let browser: Browser;
const route = "/kit-input-roundtrip";
const fixture = new URL("./KitInput.roundtrip.page.tsx", import.meta.url).pathname;

beforeAll(async () => {
  server = await createServer({
    ...galleryConfig(0),
    plugins: [
      {
        name: "kit-input-roundtrip",
        configureServer({ middlewares }) {
          middlewares.use(route, (_request, response) => {
            response.setHeader("Content-Type", "text/html");
            response.end(
              `<!doctype html><div id="root"></div><script type="module" src="/@fs${fixture}"></script>`,
            );
          });
        },
      },
    ],
  });
  await server.listen();
  browser = await launchChrome();
});

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

it("keeps typed spaces when the host redraws the field from each projected keystroke", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.addInitScript("globalThis.process ??= { env: {} }; globalThis.__name = (fn) => fn");
    await page.goto(new URL(route, server.resolvedUrls!.local[0]).href);
    await page.waitForFunction(() => Boolean(window.__lmthingUI));
    const notes = page.getByRole("textbox", { name: "Notes" });
    await notes.click();
    const typed = "Use red lead";
    for (let index = 0; index < typed.length; index++) {
      await page.keyboard.type(typed[index]!);
      // Let the host accept the keystroke and redraw before the next key.
      await page.waitForFunction((count) => window.__typed.length > count, index);
      await page.evaluate(() => new Promise(requestAnimationFrame));
    }
    expect(await notes.inputValue()).toBe("Use red lead");
    expect(await page.evaluate(() => window.__typed.at(-1))).toBe("Use red lead");
  } finally {
    await page.close();
  }
});
