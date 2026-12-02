import { afterAll, beforeAll, expect, test } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import type { Browser, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { galleryConfig, launchChrome } from "../scripts/look";

const moduleId = "virtual:list-images";
const route = "/list-images-test";
const directory = fileURLToPath(new URL("../shots/ListImages/", import.meta.url));
const renderPath = fileURLToPath(new URL("./render.tsx", import.meta.url));
const fixture = `
  import { createElement as h } from "react";
  import { createRoot } from "react-dom/client";
  import { TamaguiProvider } from "tamagui";
  import { components } from "@lmthing/ui/catalog";
  import { PhoneScreen, renderers } from "@lmthing/ui/kit";
  import { config } from ${JSON.stringify(renderPath)};
  const root = createRoot(document.getElementById("root"));
  const theme = { preset: "calm", mode: "light", accent: "moss" };
  const screen = { id: "home", components: [{ c: "List", id: "plants", rows: [
    { title: "Bird’s nest fern", meta: "Bathroom shelf", goto: "fern",
      photo: { kind: "plant", subject: "potted bird’s nest fern" } },
    { title: "Spotted aloe", photo: "lib:aloe" },
  ] }] };
  let library = "/art-styles/natural_photo-aloe.jpg";
  let source;
  const render = () => root.render(h(TamaguiProvider, { config, defaultTheme: "kit_calm_light_moss" },
    h(PhoneScreen, { screen, theme, defs: components, renderers, interactive: true,
      resolvePhoto: ref => ref === "lib:aloe" ? library : undefined,
      resolveImage: (address, slot) => {
        if (address !== "home/plants/r1/icon" || slot.subject !== "potted bird’s nest fern")
          throw new Error("Wrong row image address or subject");
        return source;
      },
      onLink: destination => { document.body.dataset.destination = destination; },
    })));
  window.addEventListener("image-source", event => { source = event.detail; render(); });
  window.addEventListener("library-source", event => { library = event.detail; render(); });
  render();
`;
let server: ViteDevServer;
let browser: Browser;

beforeAll(async () => {
  server = await createServer({
    ...galleryConfig(0),
    plugins: [
      {
        name: "list-images-test",
        resolveId: (id) => (id === moduleId ? id : undefined),
        load: (id) => (id === moduleId ? fixture : undefined),
        configureServer({ middlewares }) {
          middlewares.use(route, (_request, response) => {
            response.setHeader("Content-Type", "text/html");
            response.end(
              `<!doctype html><div id="root" style="width:390px;height:844px"></div><script type="module" src="/@id/${moduleId}"></script>`,
            );
          });
        },
      },
    ],
  });
  await server.listen();
  browser = await launchChrome();
  if (process.env.LIST_IMAGE_EVIDENCE === "1") await mkdir(directory, { recursive: true });
}, 90_000);
afterAll(async () => {
  await browser?.close();
  await server?.close();
});

async function capture(page: Page, name: string) {
  if (process.env.LIST_IMAGE_EVIDENCE === "1") await page.screenshot({ path: directory + name + ".png" });
}

async function source(page: Page, value: string | null) {
  await page.evaluate((detail) => window.dispatchEvent(new CustomEvent("image-source", { detail })), value);
}

test.each(["no-preference", "reduce"] as const)(
  "generated leads settle without moving rows and remain usable with %s motion",
  async (reducedMotion) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.setDefaultTimeout(10_000);
    try {
      await page.addInitScript("globalThis.process ??= { env: {} }; globalThis.__name = (fn) => fn");
      await page.goto(new URL(route, server.resolvedUrls!.local[0]).href);
      const lead = page.getByTestId("home/plants/r1/icon");
      const row = page.getByTestId("home/plants/r1/root");
      await page.getByRole("img", { name: "potted bird’s nest fern", exact: true }).waitFor();
      const rectangle = await row.boundingBox();
      const tint = await lead.evaluate((node) => getComputedStyle(node).backgroundColor);
      expect(await lead.locator("img").count()).toBe(0);
      expect(await lead.locator("svg").count()).toBe(0);
      await page.waitForFunction(() => {
        const image = document.querySelector('[data-testid="home/plants/r2/icon"] img') as HTMLImageElement;
        return image?.complete && image.naturalWidth > 0;
      });
      await capture(page, "pending-" + reducedMotion);
      await row.focus();
      await page.evaluate(() => {
        const start = performance.now();
        const samples: { ms: number; opacity: number; transform: string; width: number; height: number }[] =
          [];
        const sample = () => {
          const frame = document.querySelector('[data-testid="home/plants/r1/icon"]')!;
          const layer = frame.querySelector("[data-kit-photo-layer]");
          const box = frame.getBoundingClientRect();
          const style = layer && getComputedStyle(layer);
          samples.push({
            ms: performance.now() - start,
            opacity: style ? Number(style.opacity) : 0,
            transform: style?.transform ?? "none",
            width: box.width,
            height: box.height,
          });
          document.body.dataset.imageSamples = JSON.stringify(samples);
          if (performance.now() - start < 600) requestAnimationFrame(sample);
          else document.body.dataset.imageSampled = "true";
        };
        requestAnimationFrame(sample);
      });
      await source(page, "/art-styles/natural_photo-fern.jpg");
      if (reducedMotion === "no-preference") {
        await page.waitForFunction(
          () => {
            const layer = document.querySelector(
              '[data-testid="home/plants/r1/icon"] [data-kit-photo-layer]',
            );
            const opacity = layer && Number(getComputedStyle(layer).opacity);
            return opacity && opacity > 0 && opacity < 1;
          },
          undefined,
          { polling: "raf" },
        );
        await capture(page, "transition-" + reducedMotion);
      }
      await page.waitForFunction(() => {
        const frame = document.querySelector('[data-testid="home/plants/r1/icon"]');
        const image = frame?.querySelector("img");
        const layer = frame?.querySelector("[data-kit-photo-layer]");
        return image?.complete && image.naturalWidth > 0 && layer && getComputedStyle(layer).opacity === "1";
      });
      expect(await row.boundingBox()).toEqual(rectangle);
      expect(await row.evaluate((node) => document.activeElement === node)).toBe(true);
      await capture(page, "ready-" + reducedMotion);
      await page.waitForFunction(() => document.body.dataset.imageSampled === "true");
      const samples = await page.evaluate(
        () =>
          JSON.parse(document.body.dataset.imageSamples!) as {
            ms: number;
            opacity: number;
            transform: string;
            width: number;
            height: number;
          }[],
      );
      expect(samples.some(({ opacity }) => opacity > 0 && opacity < 1)).toBe(
        reducedMotion === "no-preference",
      );
      expect(
        samples.every(
          ({ transform, width, height }) => transform === "none" && width === 44 && height === 44,
        ),
      ).toBe(true);
      if (process.env.LIST_IMAGE_EVIDENCE === "1")
        await writeFile(
          directory + "motion-" + reducedMotion + ".json",
          JSON.stringify(samples, null, 2) + "\n",
        );
      await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.body.dataset.destination === "fern");
      await source(page, null);
      await lead.locator("[data-kit-photo-layer]").waitFor({ state: "detached" });
      expect(await lead.locator("img").count()).toBe(0);
      await page.route("**/failed-image.jpg", (request) => request.abort());
      const failed = page.waitForEvent("requestfailed", (request) =>
        request.url().endsWith("/failed-image.jpg"),
      );
      await source(page, "/failed-image.jpg");
      await failed;
      await lead.locator("[data-kit-photo-layer]").waitFor({ state: "detached" });
      expect(await row.boundingBox()).toEqual(rectangle);
      expect(await lead.locator("svg").count()).toBe(1);
      expect(await lead.evaluate((node) => getComputedStyle(node).backgroundColor)).toBe(tint);
      await capture(page, "failed-" + reducedMotion);
      await source(page, null);
      await lead.locator("svg").waitFor({ state: "detached" });
      await source(page, "/art-styles/natural_photo-fern.jpg?recovered");
      await expect
        .poll(() =>
          lead
            .locator("img")
            .evaluateAll((nodes) =>
              nodes.some(
                (node) => (node as HTMLImageElement).complete && (node as HTMLImageElement).naturalWidth > 0,
              ),
            ),
        )
        .toBe(true);
      expect(await lead.locator("svg").count()).toBe(0);
      const libraryFailed = page.waitForEvent("requestfailed", (request) =>
        request.url().endsWith("/failed-image.jpg"),
      );
      await page.evaluate(() =>
        window.dispatchEvent(new CustomEvent("library-source", { detail: "/failed-image.jpg" })),
      );
      await libraryFailed;
      const libraryLead = page.getByTestId("home/plants/r2/icon");
      await libraryLead.locator('[data-kit-photo-initial="SA"]').waitFor();
      expect(await libraryLead.locator("svg").count()).toBe(0);
      expect(errors).toEqual([]);
    } finally {
      await page.close();
    }
  },
  60_000,
);

test("gallery resolves the generated-photo List using existing generated assets", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  let release = () => {};
  try {
    await page.addInitScript("globalThis.__name = (fn) => fn");
    await page.goto(server.resolvedUrls!.local[0] + "?c=List&w=390&preset=calm&mode=light");
    const cell = page.locator("[data-look-frame]").filter({ hasText: "Swiss cheese plant" });
    await cell.waitFor();
    await cell.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => {
      const images = Array.from(
        document.querySelectorAll('img[src*="/art-styles/natural_photo-"]'),
      ) as HTMLImageElement[];
      return images.length === 3 && images.every((image) => image.complete && image.naturalWidth > 0);
    });
    expect(await cell.locator("[data-kit-photo-layer]").count()).toBe(3);
    expect((await cell.boundingBox())!.width).toBe(390);
    const chevrons = await cell.locator('[data-testid$="/trail"]').evaluateAll((nodes) =>
      nodes.map((node) => {
        const { x, width } = node.getBoundingClientRect();
        return { x, width };
      }),
    );
    expect(chevrons).toHaveLength(3);
    expect(chevrons[0]).toEqual(chevrons[1]);
    expect(chevrons[1]).toEqual(chevrons[2]);
    if (process.env.LIST_IMAGE_EVIDENCE === "1")
      await cell.screenshot({ path: directory + "gallery-generated.png" });
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route("**/natural_photo-fern.jpg", async (request) => {
      await gate;
      await request.abort();
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    const fern = cell.getByRole("img", { name: "potted bird’s nest fern", exact: true });
    await fern.waitFor();
    await cell.scrollIntoViewIfNeeded();
    expect(await fern.locator("svg").count()).toBe(0);
    if (process.env.LIST_IMAGE_EVIDENCE === "1")
      await cell.screenshot({ path: directory + "gallery-pending.png" });
    release();
    await fern.locator("svg").waitFor();
    if (process.env.LIST_IMAGE_EVIDENCE === "1")
      await cell.screenshot({ path: directory + "gallery-failed.png" });
  } finally {
    release();
    await page.close();
  }
}, 60_000);
