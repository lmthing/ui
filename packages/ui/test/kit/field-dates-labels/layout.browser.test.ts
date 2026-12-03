import { afterAll, beforeAll, expect, it } from "vitest";
import type { Browser, Locator, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { fileURLToPath, URL as FileURL } from "node:url";
import { mkdir } from "node:fs/promises";
import { launchChrome } from "../../../scripts";
import { galleryConfig } from "../../../scripts/look";

let server: ViteDevServer, browser: Browser, page: Page;
const route = "/field-dates-labels";
const fixture = new URL("./fixture.tsx", import.meta.url).pathname;
const part = (address: string) => page.getByTestId(address);
const errors: string[] = [];

beforeAll(async () => {
  server = await createServer({
    ...galleryConfig(0),
    plugins: [
      {
        name: "field-dates-labels-fixture",
        configureServer({ middlewares }) {
          middlewares.use(route, (_request, response) => {
            response.setHeader("Content-Type", "text/html");
            response.end(
              `<!doctype html><style>body{margin:0}section{background:#fff}.locale,[data-testid=buttons],[data-testid=status]{display:grid;gap:16px}.locale{padding-bottom:24px}</style><div id="root"></div><script type="module" src="/@fs${fixture}"></script>`,
            );
          });
        },
      },
    ],
  });
  await server.listen();
  browser = await launchChrome();
  page = await browser.newPage({ viewport: { width: 390, height: 820 }, reducedMotion: "reduce" });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript("globalThis.process ??= { env: {} }; globalThis.__name = (fn) => fn");
  await page.goto(new URL(route, server.resolvedUrls!.local[0]).href);
  try {
    await part("status/wide/r1/badge").waitFor({ timeout: 12000 });
  } catch (error) {
    throw new Error(`Gallery did not mount: ${errors.join("; ")}`, { cause: error });
  }
  await page.evaluate(() => document.fonts.ready);
}, 60000);

afterAll(async () => {
  await browser?.close();
  await server?.close();
});

it("captures the 390px gallery fixtures", async () => {
  const stage = process.env.U14_CAPTURE;
  if (stage !== "before" && stage !== "after") return;
  const dir = new FileURL("../../../../../docs/evidence/u14/", import.meta.url);
  for (const name of ["dates", "buttons", "status"]) {
    await part(name).screenshot({ path: fileURLToPath(new FileURL(`${name}-${stage}.png`, dir)) });
  }
}, 30000);

const geometry = (label: Locator, clip?: string) =>
  label.evaluate((element, clip) => {
    const style = getComputedStyle(element);
    const range = document.createRange();
    range.selectNodeContents(element);
    const rects = Array.from(range.getClientRects());
    const bounds = (clip ? element.closest(clip)! : element).getBoundingClientRect();
    return {
      lines: new Set(rects.map(({ top }) => top)).size,
      fontSize: parseFloat(style.fontSize),
      align: style.textAlign,
      fits: rects.every(
        (rect) =>
          rect.left >= bounds.left - 1 &&
          rect.right <= bounds.right + 1 &&
          rect.top >= bounds.top - 1 &&
          rect.bottom <= bounds.bottom + 1,
      ),
    };
  }, clip);

it("shows the exact date, time and timestamp in each screen language", async () => {
  for (const [lang, values] of [
    ["en-US", ["Dec 5, 2026", "9:00 AM", "Nov 30, 2026, 9:00 AM UTC", "Nov 30, 2026, 9:00 AM UTC-05:00"]],
    ["fr-FR", ["5 déc. 2026", "09:00", "30 nov. 2026, 09:00 UTC", "30 nov. 2026, 09:00 UTC-05:00"]],
  ] as const) {
    for (const [index, value] of values.entries()) {
      expect(await part(`dates/${lang.slice(0, 2)}_${index}/field`).inputValue()).toBe(value);
    }
  }
});

it("edits the wall time without rewriting the stored offset", async () => {
  const field = part("dates/fr_3/field");
  const read = part("fr-FR-stored");
  await read.locator("button").dispatchEvent("click");
  expect(await read.getAttribute("data-read")).toContain("2026-11-30T09:00:00-05:00");
  await field.focus();
  expect(await field.inputValue()).toBe("30 nov. 2026, 09:00 UTC-05:00");
  await field.fill("2026-12-01T15:30");
  await field.blur();
  expect(await field.inputValue()).toBe("1 déc. 2026, 15:30 UTC-05:00");
  await read.locator("button").dispatchEvent("click");
  expect(await read.getAttribute("data-read")).toContain("2026-12-01T15:30-05:00");
});

it("keeps the repaired button and sheet copy whole, centered and at most two lines", async () => {
  const label = "Confirm arrival and update queue";
  const button = part("actions/button/root_label");
  const sheet = part("actions/sheet/action_label");
  for (const text of [button, sheet]) {
    expect(await text.textContent()).toBe(label);
    expect(await geometry(text)).toMatchObject({ lines: 2, align: "center", fits: true });
  }
  expect((await part("actions/button/root").boundingBox())!.height).toBeGreaterThan(44);
  await page.getByRole("button", { name: label, exact: true }).first().click();
  expect(await page.locator("body").getAttribute("data-followed")).toBe("true");
  const single = await geometry(part("actions/single/root_label"));
  expect(single).toMatchObject({ fits: true });
  expect(single.lines).toBeLessThanOrEqual(2);
  expect(single.fontSize).toBeLessThan((await geometry(button)).fontSize);
});

it("gives titles priority and keeps complete status words", async () => {
  const badge = (width: string) => part(`status/${width}/r1/badge`);
  const title = (width: string) => part(`status/${width}/r1/title`);
  for (const width of ["wide", "narrow"]) {
    const pill = badge(width);
    const words = "Arrival confirmed · queue updated";
    expect((await pill.textContent())?.replaceAll("\u00a0", " ")).toBe(words);
    const text = await geometry(pill.getByText(words, { exact: true }), '[data-testid$="/badge"]');
    expect(text.fits).toBe(true);
    expect(text.lines).toBeLessThanOrEqual(2);
  }
  const wideTitle = (await part("status/wide/r2/title").boundingBox())!;
  const wideBadge = (await part("status/wide/r2/badge").boundingBox())!;
  expect(wideBadge.x).toBeGreaterThan(wideTitle.x);
  const narrowTitle = (await title("narrow").boundingBox())!;
  const narrowBadge = (await badge("narrow").boundingBox())!;
  expect(narrowBadge.y).toBeGreaterThanOrEqual(narrowTitle.y + narrowTitle.height);
  for (const width of ["wide", "narrow"]) {
    const [first, second] = await Promise.all([
      part(`status/${width}/r1/trail`).boundingBox(),
      part(`status/${width}/r2/trail`).boundingBox(),
    ]);
    expect(first!.x).toBeCloseTo(second!.x);
  }
  expect(errors).toEqual([]);
});

it("grows a two-line field without losing its label, value or editing target", async () => {
  const label = part("labels/capacity/label");
  const input = part("labels/capacity/field");
  expect(await label.textContent()).toBe("Maximum number of preorders accepted for each pickup slot");
  expect(await geometry(label)).toMatchObject({ lines: 2, fits: true });
  const long = (await part("labels/capacity/root").boundingBox())!;
  const short = (await part("labels/short/root").boundingBox())!;
  expect(long.height).toBeGreaterThan(short.height);
  const box = (await input.boundingBox())!;
  const caption = (await label.boundingBox())!;
  expect(caption.width).toBeCloseTo(long.width);
  expect(box.y).toBeGreaterThanOrEqual(caption.y + caption.height);
  await input.fill("30");
  await input.blur();
  expect(await input.inputValue()).toBe("30");
});

it("keeps the customer's Ready status and wrapped choice titles whole", async () => {
  const status = part("labels/ready/badge");
  expect(await status.textContent()).toBe("Ready for pickup");
  expect(await geometry(status.getByText("Ready for pickup"), '[data-testid$="/badge"]')).toMatchObject({
    fits: true,
    lines: 1,
  });
  const title = part("labels/choice/r1/title");
  expect(await title.textContent()).toBe("Maximum weekly walk duration");
  expect(await geometry(title)).toMatchObject({ fits: true, lines: 2 });
  const choice = part("labels/choice/r2/root");
  await choice.click();
  expect(await choice.getAttribute("aria-checked")).toBe("true");
  expect(await part("labels/choice/r1/root").getAttribute("aria-checked")).toBe("false");
  expect(errors).toEqual([]);
});

it("captures the full-label phone regression", async () => {
  if (process.env.U33_CAPTURE !== "1") return;
  const directory = fileURLToPath(new FileURL("../../../shots/LabelsWrap/", import.meta.url));
  await mkdir(directory, { recursive: true });
  await part("labels").screenshot({ path: `${directory}/phone.png` });
  await part("label-limits").screenshot({ path: `${directory}/limits.png` });
});

it("aligns complete statuses when only one record has a disclosure", async () => {
  const first = (await part("labels/records/r1/badge").boundingBox())!;
  const second = (await part("labels/records/r2/badge").boundingBox())!;
  expect(first.x + first.width).toBeCloseTo(second.x + second.width);
  expect(await part("labels/records/r2/trail").count()).toBe(0);
  for (const row of ["r1", "r2"]) {
    const badge = part(`labels/records/${row}/badge`);
    expect(await geometry(badge.locator("span").last(), '[data-testid$="/badge"]')).toMatchObject({
      fits: true,
    });
    expect((await badge.textContent())?.replaceAll("\u00a0", " ")).not.toContain("…");
  }
});

it("retains every character at the label and badge schema limits", async () => {
  const label = part("limits/field/label");
  expect(await label.textContent()).toBe("W".repeat(60));
  expect(await geometry(label)).toMatchObject({ fits: true });
  const badge = part("limits/card/badge");
  expect(await badge.textContent()).toBe("W".repeat(40));
  expect(await geometry(badge.locator("span").last(), '[data-testid$="/badge"]')).toMatchObject({
    fits: true,
  });
  const screen = (await part("label-limits").boundingBox())!;
  for (const node of [label, badge]) {
    const rect = (await node.boundingBox())!;
    expect(rect.x + rect.width).toBeLessThanOrEqual(screen.x + screen.width);
  }
});

it("fills each available line before wrapping field and choice labels", async () => {
  for (const address of ["labels/capacity/label", "labels/choice/r1/title"]) {
    const result = await part(address).evaluate((element) => {
      const text = element.firstChild!;
      const style = getComputedStyle(element);
      const canvas = document.createElement("canvas").getContext("2d")!;
      canvas.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const lines: { top: number; words: string[] }[] = [];
      for (const word of element.textContent!.matchAll(/\S+/g)) {
        const range = document.createRange();
        range.setStart(text, word.index);
        range.setEnd(text, word.index + word[0].length);
        const top = range.getBoundingClientRect().top;
        if (lines.at(-1)?.top !== top) lines.push({ top, words: [] });
        lines.at(-1)!.words.push(word[0]);
      }
      const width = element.getBoundingClientRect().width;
      return {
        wrap: style.textWrap,
        lines: lines.map(({ words }) => words.join(" ")),
        nextWordFits: lines
          .slice(0, -1)
          .map(
            ({ words }, index) =>
              canvas.measureText([...words, lines[index + 1]!.words[0]].join(" ")).width <= width,
          ),
      };
    });
    expect(result.wrap).toBe("wrap");
    expect(result.nextWordFits).not.toContain(true);
    if (process.env.U33_CAPTURE === "1") console.log(address, JSON.stringify(result));
  }
});
