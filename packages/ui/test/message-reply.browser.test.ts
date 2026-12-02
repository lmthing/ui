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
const directory = fileURLToPath(new URL("../shots/message_reply/", import.meta.url));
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
  await page.goto(`${server.resolvedUrls!.local[0]}?flows=message_reply`);
  await at("inbox");
  if (option) await page.getByLabel("Sample path").selectOption(option);
}

async function settleAnimations() {
  await page.waitForFunction(
    () =>
      !document.querySelector("[data-flow-phone] [data-record-arrival]") &&
      !document.querySelector("[data-flow-phone] path[stroke-dashoffset]"),
  );
  await page.evaluate(async () => {
    await Promise.all(document.getAnimations().map((animation) => animation.finished));
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

async function shot(name: string) {
  if (!evidence) return;
  await settleAnimations();
  await phone().screenshot({ path: `${directory}${name}.png` });
}

test("plays inbox, reply composer validation, responder handoff, and resolution", async () => {
  await open();
  await act("Noor Patel");
  await at("thread");
  const sendButton = phone().getByRole("button", { name: "Send", exact: true });
  expect(await sendButton.isDisabled()).toBe(true);
  const replyBox = phone().getByRole("textbox");
  await replyBox.fill("   ");
  expect(await sendButton.isDisabled()).toBe(true);
  await replyBox.fill("Great, we will arrive around 13:15.");
  expect(await sendButton.isDisabled()).toBe(false);
  await sendButton.click();
  await phone().getByText("Great, we will arrive around 13:15.", { exact: true }).waitFor();
  await phone().getByText("Delivered", { exact: true }).waitFor();
  await shot("played-thread");

  await act("Switch to responder sample");
  await at("triage");
  await act("Open thread");
  await at("respond");
  await phone().getByText("Great, we will arrive around 13:15.", { exact: true }).waitFor();
  await page.getByLabel("actions layout", { exact: false }).selectOption({ label: "Actions" });
  await act("Send & resolve");
  await at("resolved");
  await phone().getByTestId("resolved/highlight/receipt").getByText("MSG-304", { exact: true }).waitFor();
  await shot("played-resolved");
});

test("retains unsent draft on failed send and handles offline queue and archived refusal", async () => {
  await open("send_error");
  await act("Noor Patel");
  await at("thread");
  const replyBox = phone().getByRole("textbox");
  await replyBox.fill("Need the luggage locker code.");
  await phone().getByRole("button", { name: "Send", exact: true }).click();
  await at("state_error");
  await phone().getByText("Need the luggage locker code.", { exact: true }).waitFor();
  await shot("played-error");
  await act("Retry send");
  await at("thread");
  expect(await phone().getByRole("textbox").inputValue()).toBe("Need the luggage locker code.");
  expect(
    await phone()
      .locator('[data-testid^="thread/collection/"]')
      .getByText("Need the luggage locker code.", { exact: true })
      .count(),
  ).toBe(0);
  await phone().getByRole("button", { name: "Send", exact: true }).click();
  await phone().getByText("Need the luggage locker code.", { exact: true }).waitFor();

  await open("offline_queue");
  await act("Noor Patel");
  await phone().getByRole("textbox").fill("Arriving in ten minutes.");
  await phone().getByRole("button", { name: "Send", exact: true }).click();
  await at("state_waiting");
  await phone().getByText("Pending · offline", { exact: true }).waitFor();
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);

  await open("archived_refusal");
  await act("Noor Patel");
  await at("state_refusal");
  expect(await phone().getByRole("textbox").count()).toBe(0);
  await phone()
    .getByText(/closed and locked against replies/i)
    .waitFor();
  await shot("played-refusal");
  await act("Start a new conversation");
  await at("new_message");
});

test("plays threaded replies, queue wait, quick replies, snooze, and CSAT rating", async () => {
  await open("threaded_replies");
  await act("Noor Patel");
  await page.getByLabel("actions layout", { exact: false }).selectOption({ label: "Actions" });
  await act("Reply in thread");
  await at("sub_thread");
  await act("Send to channel");
  await phone().getByRole("textbox").fill("I will meet you by Locker B.");
  await phone().getByRole("button", { name: "Send", exact: true }).click();
  await at("thread_reply_posted");
  await phone().getByText("Also sent to channel", { exact: true }).waitFor();
  await act("Back to thread");
  await at("thread");

  await open("support_queue_sla");
  await act("Noor Patel");
  await page.getByLabel("actions layout", { exact: false }).selectOption({ label: "Actions" });
  await act("Check queue wait");
  await at("queue_wait");
  await phone().getByText("3 in line", { exact: true }).waitFor();
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);

  await open("responder_accelerators");
  await act("Noor Patel");
  await act("Switch to responder sample");
  await act("Open thread");
  await at("quick_reply_respond");
  await phone()
    .getByText(/Auto-translated from Spanish/)
    .waitFor();
  await page.getByLabel("actions layout", { exact: false }).selectOption({ label: "Actions" });
  await act("Snooze");
  await at("snoozed");
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
  await act("Reopen thread");
  await at("quick_reply_respond");
  await page.getByLabel("actions layout", { exact: false }).selectOption({ label: "Actions" });
  await act("Send & resolve");
  await at("resolved");

  await open("post_close_rating");
  await act("Noor Patel");
  await act("Switch to responder sample");
  await act("Open thread");
  await page.getByLabel("actions layout", { exact: false }).selectOption({ label: "Actions" });
  await act("Send & resolve");
  await at("resolved");
  await act("Switch to participant sample");
  await at("rate_conversation");
  await act("Reply to reopen");
  await at("thread");
  await page.goBack().catch(() => {});

  await open("post_close_rating");
  await act("Noor Patel");
  await act("Switch to responder sample");
  await act("Open thread");
  await page.getByLabel("actions layout", { exact: false }).selectOption({ label: "Actions" });
  await act("Send & resolve");
  await act("Switch to participant sample");
  await at("rate_conversation");
  await phone().getByRole("radio").nth(4).click();
  await act("Submit rating");
  await at("rating_saved");
  await phone()
    .getByTestId("rating_saved/highlight/receipt")
    .getByText("CSAT-304", { exact: true })
    .waitFor();
});

test("renders every step, state, and layout alternative at calm light 390", async () => {
  await open();
  const blueprint = flowBlueprints.get("message_reply")!;
  const screens = [
    ...Object.entries(blueprint.steps),
    ...Object.entries(blueprint.states).map(([id, screen]) => [`state_${id}`, screen] as const),
  ];
  for (const [id, screen] of screens) {
    await page.getByLabel("Inspect a screen").selectOption(id);
    await at(id);
    expect(await phone().evaluate((node) => node.getBoundingClientRect().width)).toBe(390);
    await shot(id);
    if (evidence) {
      const scrolled = await phone().evaluate((root) => {
        const nodes = Array.from(root.querySelectorAll<HTMLElement>("*")).filter(
          (node) =>
            /auto|scroll/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight,
        );
        for (const node of nodes) node.scrollTop = node.scrollHeight;
        return nodes.length > 0;
      });
      if (scrolled) {
        await shot(`${id}-bottom`);
        await phone().evaluate((root) => {
          for (const node of Array.from(root.querySelectorAll<HTMLElement>("*")))
            if (/auto|scroll/.test(getComputedStyle(node).overflowY)) node.scrollTop = 0;
        });
      }
    }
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
