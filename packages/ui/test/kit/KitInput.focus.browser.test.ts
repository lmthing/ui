import { mkdir } from "node:fs/promises";
import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser, Locator, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { component, presets } from "../../src/catalog";
import { galleryConfig, launchChrome } from "../../scripts/look";

let server: ViteDevServer;
let browser: Browser;
const route = "/kit-input-focus";
const fixture = new URL("./KitInput.focus.page.tsx", import.meta.url).pathname;
const shots = new URL("../../shots/Field-focus/", import.meta.url);

beforeAll(async () => {
  server = await createServer({
    ...galleryConfig(0),
    plugins: [
      {
        name: "kit-input-focus",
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
  await mkdir(shots.pathname, { recursive: true });
});

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

async function open(page: Page, mode: string, preset = "calm", readonly = false) {
  await page.addInitScript("globalThis.process ??= { env: {} }; globalThis.__name = (fn) => fn");
  await page.goto(
    new URL(
      `${route}?mode=${mode}&preset=${preset}${readonly ? "&readonly" : ""}`,
      server.resolvedUrls!.local[0],
    ).href,
  );
  if (!readonly) await page.waitForFunction(() => Boolean(window.__lmthingUI));
  await page.getByRole("textbox", { name: "Plant name" }).waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page.getByRole("textbox", { name: "Plant name" });
}

function drawing(field: Locator) {
  return field.evaluate((input) => {
    let frame = input.parentElement!;
    while (getComputedStyle(frame).display === "contents") frame = frame.parentElement!;
    const css = getComputedStyle(frame);
    const text = getComputedStyle(input);
    const rect = (element: Element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    };
    return {
      input: rect(input),
      frame: rect(frame),
      padding: [text.paddingLeft, text.paddingRight, css.paddingLeft, css.paddingRight],
      innerOutline: text.outlineStyle,
      innerWidth: text.outlineWidth,
      outline: css.outlineStyle,
      width: css.outlineWidth,
      offset: css.outlineOffset,
      color: css.outlineColor,
      border: css.borderColor,
    };
  });
}

it.each(["light", "dark"])("captures a single calm %s focus ring without moving text", async (mode) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    const field = await open(page, mode);
    const idle = await drawing(field);
    await page.screenshot({ path: new URL(`390-${mode}-idle.png`, shots).pathname });
    await page.keyboard.press("Tab");
    expect(await field.evaluate((node) => node === document.activeElement)).toBe(true);
    const focused = await drawing(field);
    await page.screenshot({ path: new URL(`390-${mode}-focused.png`, shots).pathname });
    expect(focused.innerOutline).toBe("none");
    expect(focused.outline).toBe("solid");
    expect(focused.width).toBe(`${component.base.strongBorder}px`);
    expect(focused.offset).toBe(`${component.base.strongBorder}px`);
    expect(focused.border).toBe(idle.border);
    expect(focused.input).toEqual(idle.input);
    expect(focused.frame).toEqual(idle.frame);
    expect(focused.padding).toEqual(idle.padding);
    await field.fill("Basil");
    expect(await field.inputValue()).toBe("Basil");
    await field.press("Tab");
    expect((await drawing(field)).outline).toBe("none");
    await page.keyboard.press("Shift+Tab");
    expect((await drawing(field)).width).toBe(focused.width);
  } finally {
    await page.close();
  }
});

it.each(presets)(
  "keeps one ring and stable geometry in $id, both modes and motion preferences",
  async ({ id }) => {
    for (const mode of ["light", "dark"]) {
      for (const reducedMotion of ["no-preference", "reduce"] as const) {
        const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion });
        try {
          const field = await open(page, mode, id);
          const idle = await drawing(field);
          await field.click();
          const focus = await drawing(field);
          expect(focus.innerOutline).toBe("none");
          expect(focus.width).toBe("2px");
          expect(focus.offset).toBe("2px");
          expect(focus.border).toBe(idle.border);
          expect(focus.input).toEqual(idle.input);
          expect(focus.frame).toEqual(idle.frame);
          expect(focus.padding).toEqual(idle.padding);
          await field.press("Tab");
          expect((await drawing(field)).outline).toBe("none");
        } finally {
          await page.close();
        }
      }
    }
  },
  60000,
);

it("keeps keyboard focus visible on a read-only field", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    const field = await open(page, "light", "calm", true);
    expect(await field.getAttribute("readonly")).not.toBeNull();
    await page.keyboard.press("Tab");
    expect((await drawing(field)).width).toBe("2px");
  } finally {
    await page.close();
  }
});
