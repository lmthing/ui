import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import { mkdir } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import type { Browser, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { flowBlueprints, flowSlots } from "@lmthing/ui/catalog";
import { galleryConfig, launchChrome } from "../scripts/look";

let server: ViteDevServer;
let browser: Browser;
let page: Page;
const errors: string[] = [];
const evidence = process.env.FLOW_EVIDENCE === "1";
const directory = fileURLToPath(new URL("../shots/review_rate/", import.meta.url));
const phone = () => page.locator("[data-flow-phone]");
const at = (id: string) => page.locator(`[data-flow-phone="${id}"]`).waitFor();
const act = (name: string) =>
  (name.startsWith("Switch to")
    ? page.getByRole("button", { name, exact: true })
    : phone().getByText(name, { exact: true })
  ).click();

beforeAll(async () => {
  server = await createServer(galleryConfig(0));
  await server.listen();
  browser = await launchChrome();
  if (evidence) await mkdir(directory, { recursive: true });
}, 90_000);
beforeEach(async () => {
  errors.length = 0;
  page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8_000);
  page.on("pageerror", (error) => errors.push(error.message));
});
afterEach(async () => {
  await page?.close();
  expect(errors).toEqual([]);
});
afterAll(async () => {
  await browser?.close();
  await server?.close();
});

async function open(option = "") {
  await page.goto(`${server.resolvedUrls!.local[0]}?flows=review_rate`);
  await at("prompt");
  if (option) await page.getByLabel("Sample path").selectOption(option);
}

async function shot(name: string) {
  if (evidence) await phone().screenshot({ path: `${directory}${name}.png` });
}

test("plays reviewer rating, conditional tags, published receipt, and subject reply", async () => {
  await open();
  await act("Continue");
  await at("state_refusal");
  await phone().getByText("Select a 1 to 5 star rating before continuing.").waitFor();
  await act("Back to review");
  await at("prompt");
  await phone().getByTestId("prompt/highlight/l5").click();
  await shot("played-prompt");
  await act("Continue");
  await at("tags");
  await phone().getByText("What went well?", { exact: true }).waitFor();
  await phone().getByText("Spotless", { exact: true }).waitFor();
  await act("Great host");
  await act("Continue");
  await at("write");
  await phone()
    .getByRole("textbox", { name: "Share what helped or stood out..." })
    .fill("Warm welcome and spotless loft.");
  await act("Submit review");
  await at("published");
  await phone()
    .getByTestId("published/highlight/receipt")
    .getByText("RV-308 · 5 stars", { exact: true })
    .waitFor();
  await shot("played-published");
  await act("Switch to subject sample");
  await at("inbox");
  await phone().getByText("Warm welcome and spotless loft.", { exact: true }).waitFor();
  await act("Reply to review");
  await at("reply");
  await phone()
    .getByRole("textbox", { name: "Thank your guest or address feedback..." })
    .fill("Thank you for staying with us, Maya.");
  await act("Post reply");
  await at("reply_posted");
  await phone()
    .getByTestId("reply_posted/highlight/receipt")
    .getByText("RV-308 · Public reply", { exact: true })
    .waitFor();
  await act("Back to reviews");
  await at("inbox");
  await phone().getByText("Thank you for staying with us, Maya.", { exact: true }).waitFor();
});

test("branches to issue tags on low rating and supports double-blind, moderation, sub-ratings, and private note", async () => {
  await open("double_blind");
  await phone().getByTestId("prompt/highlight/l2").click();
  await act("Continue");
  await at("tags");
  await phone().getByText("What could be better?", { exact: true }).waitFor();
  await phone().getByText("Late check-in", { exact: true }).waitFor();
  await act("Continue");
  await at("write");
  await act("Submit review");
  await at("blind_hold");
  await phone().getByText("Sealed until Sam Patel submits or 14 days pass.", { exact: true }).waitFor();
  expect(await phone().locator("[data-record-arrival]").count()).toBeGreaterThan(0);

  await open("moderation_queue");
  await phone().getByTestId("prompt/highlight/l4").click();
  await act("Continue");
  await act("Continue");
  await act("Submit review");
  await at("moderation_hold");
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);

  await open("subcategory_ratings");
  await phone().getByTestId("prompt/highlight/l5").click();
  await act("Continue");
  await at("sub_ratings");
  await phone().getByText("Cleanliness", { exact: true }).waitFor();
  await act("Next");
  await at("tags");

  await open("private_note");
  await phone().getByTestId("prompt/highlight/l5").click();
  await act("Continue");
  await act("Continue");
  await act("Submit review");
  await at("private_note");
  await phone()
    .getByRole("textbox", { name: "Constructive feedback for your host..." })
    .fill("Reading lamp bulb flickers.");
  await act("Submit review");
  await at("published");
  await act("Switch to subject sample");
  await act("Reply to review");
  await at("reply");
  await phone().getByText("Private note (host only): Reading lamp bulb flickers.", { exact: true }).waitFor();
});

test("retains drafted text across upload error, respects window-closed refusal, and validates custom tip", async () => {
  await open("upload_error");
  await phone().getByTestId("prompt/highlight/l5").click();
  await act("Continue");
  await act("Continue");
  await at("write");
  const box = phone().getByRole("textbox", { name: "Share what helped or stood out..." });
  await box.fill("Draft kept after upload issue.");
  await act("Submit review");
  await at("state_error");
  await phone()
    .getByText("Photo upload failed. Your stars and drafted text are preserved.", { exact: true })
    .waitFor();
  await act("Return to draft");
  await at("write");
  expect(await box.inputValue()).toBe("Draft kept after upload issue.");
  await act("Submit review");
  await at("published");

  await open("window_expired");
  await phone().getByTestId("prompt/highlight/l5").click();
  await act("Continue");
  await act("Continue");
  await act("Submit review");
  await at("state_refusal");
  await phone()
    .getByText(/14-day review window for this stay has closed/)
    .waitFor();

  await open("post_service_tip");
  await phone().getByTestId("prompt/highlight/l5").click();
  await act("Continue");
  await act("Continue");
  await at("add_tip");
  await act("Custom tip");
  await at("custom_tip");
  await act("Submit rating");
  await at("state_error");
  await phone().getByText("Enter a tip between $1 and $200.", { exact: true }).waitFor();
  await act("Return to draft");
  await at("custom_tip");
  await phone().getByTestId("custom_tip/collection/field").fill("12");
  await act("Submit rating");
  await at("write");
  await act("Submit review");
  await at("published");
  await phone().getByText("RV-308 · 5 stars · Tip $12.00", { exact: true }).waitFor();
});

test("Back restores focus without submitting early and renders every step, state, and alternative at 390px", async () => {
  await open();
  await phone().getByTestId("prompt/highlight/l5").click();
  const next = phone().getByRole("button", { name: "Continue", exact: true });
  await next.focus();
  await page.keyboard.press("Enter");
  await at("tags");
  await phone().getByRole("button", { name: "Back", exact: true }).click();
  await at("prompt");
  await expect.poll(() => page.locator(":focus").getAttribute("data-testid")).toBe("prompt/actions/root");

  const blueprint = flowBlueprints.get("review_rate")!;
  const screens = [
    ...Object.entries(blueprint.steps),
    ...Object.entries(blueprint.states).map(([id, screen]) => [`state_${id}`, screen] as const),
  ];
  for (const [id, screen] of screens) {
    await page.getByLabel("Inspect a screen").selectOption(id);
    await at(id);
    expect(await phone().evaluate((node) => node.getBoundingClientRect().width)).toBe(390);
    await shot(id);
    for (const slot of flowSlots) {
      const alternatives = screen.slots[slot] ?? [];
      if (alternatives.length < 2) continue;
      for (const { component } of alternatives.slice(1)) {
        await page.getByLabel(`${slot} layout`, { exact: false }).selectOption({ label: component });
        await shot(`${id}-${slot}-${component}`);
      }
    }
  }
});
