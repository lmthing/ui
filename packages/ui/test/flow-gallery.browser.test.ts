import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import type { Browser, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { flowBlueprints, flowSlots } from "@lmthing/ui/catalog";
import { galleryConfig, launchChrome } from "../scripts/look";

let server: ViteDevServer;
let browser: Browser;
let page: Page;
const errors: string[] = [];
const base = () => server.resolvedUrls!.local[0]!;
const phone = () => page.locator("[data-flow-phone]");
const act = (name: string) => phone().getByText(name, { exact: true }).click();
const at = (id: string) => page.locator(`[data-flow-phone="${id}"]`).waitFor();

beforeAll(async () => {
  server = await createServer(galleryConfig(0));
  await server.listen();
  browser = await launchChrome();
}, 90_000);
beforeEach(async () => {
  errors.length = 0;
  page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8_000);
  page.on("pageerror", (error) => errors.push(error.stack ?? error.message));
});
afterEach(async () => {
  await page?.close();
  expect(errors).toEqual([]);
});
afterAll(async () => {
  await browser?.close();
  await server?.close();
});

async function open(id: string) {
  await page.goto(`${base()}?flows=${id}`);
  await phone().waitFor();
  expect(await phone().evaluate((node) => node.getBoundingClientRect().width)).toBe(390);
}

test("opens the blueprint menu from the default gallery", async () => {
  await page.goto(base());
  await page.getByRole("link", { name: "Flow blueprints", exact: true }).click();
  await page.getByRole("heading", { name: "Flow blueprints" }).waitFor();
  expect(await page.locator('a[href^="?flows="]').count()).toBe(3);
  await page.getByRole("link", { name: /Request and approve/ }).click();
  await at("draft");
}, 60_000);

test.each([
  [
    "request_approve",
    ["Send request", "Open approval inbox", "Equipment loan", "Approve request", "Approve request"],
    "approved",
    "RQ-412",
  ],
  [
    "request_approve",
    ["Send request", "Open approval inbox", "Equipment loan", "Decline request", "Send decision"],
    "rejected",
    "RQ-412",
  ],
  [
    "report_issue",
    [
      "Continue",
      "Send report",
      "Open resolver queue",
      "Loose cabinet hinge",
      "Start work",
      "Resolve and notify",
    ],
    "resolved",
    "IS-480",
  ],
  ["book_slot", ["Review time", "Confirm booking", "Cancel booking", "Release time"], "cancelled", "BK-204"],
] as const)("plays %s through kit controls (%j) to %s", async (id, actions, end, proof) => {
  await open(id);
  for (const action of actions) await act(action);
  await at(end);
  await phone().getByText(proof, { exact: true }).waitFor();
  await page.getByRole("button", { name: "Start over" }).click();
  expect(await phone().getAttribute("data-flow-phone")).not.toBe(end);
});

test("preserves the picked time through a host request and confirmation", async () => {
  await open("book_slot");
  await page.getByLabel("Sample path").selectOption("request_confirm");
  await act("11:30");
  await act("Review time");
  await at("request_review");
  await phone().getByText("Tue, 8 Dec at 11:30", { exact: true }).waitFor();
  await act("Request booking");
  await at("awaiting_host");
  await phone().getByText("BK-204", { exact: true }).waitFor();
  await act("Open host review");
  await act("Accept booking");
  await at("confirmed");
  await phone().getByText("Tue, 8 Dec at 11:30 GMT · 30 min", { exact: true }).waitFor();
});

test("handles no calendar availability, and returns to a valid time", async () => {
  await open("book_slot");
  const layout = page.getByLabel("Collection layout");
  await layout.selectOption({ label: "Calendar" });
  await phone().getByRole("button", { name: "December 2026 9", exact: true }).click();
  await act("Review time");
  await at("state_empty");
  await phone().getByText("No times are open on 9 Dec.", { exact: true }).waitFor();
  await act("Choose another date");
  await at("availability");
  await layout.selectOption({ label: "Calendar" });
  await phone().getByRole("button", { name: "December 2026 10", exact: true }).click();
  await act("Review time");
  await at("review");
  await phone().getByText("Thu, 10 Dec at 14:30", { exact: true }).waitFor();
});

test("reschedules from the list without overwriting the original booking until review", async () => {
  await open("book_slot");
  await act("Review time");
  await act("Confirm booking");
  await act("Reschedule");
  await page.getByLabel("Collection layout").selectOption({ label: "List" });
  await act("11:30");
  await phone().getByText("Selected", { exact: true }).waitFor();
  await act("Review change");
  await at("review_change");
  await phone().getByText("Tue, 8 Dec at 10:00", { exact: true }).waitFor();
  await phone().getByText("Thu, 10 Dec at 11:30", { exact: true }).waitFor();
  await act("Confirm change");
  await at("rescheduled");
});

test.each(flowBlueprints.list)("inspects every $id step, state, and layout", async (blueprint) => {
  await open(blueprint.id);
  const inspect = page.getByLabel("Inspect a screen");
  const expected = [
    ...Object.keys(blueprint.steps),
    ...Object.keys(blueprint.states).map((id) => `state_${id}`),
  ];
  expect(
    await inspect
      .locator("optgroup option")
      .evaluateAll((options) => options.map((x) => (x as HTMLOptionElement).value)),
  ).toEqual(expected);
  for (const id of expected) {
    await inspect.selectOption(id);
    await at(id);
    const screen = id.startsWith("state_")
      ? blueprint.states[id.slice(6) as keyof typeof blueprint.states]
      : (blueprint.steps as Record<string, (typeof blueprint.steps)[keyof typeof blueprint.steps]>)[id]!;
    expect(await phone().locator("[data-testid]").count()).toBeGreaterThan(0);
    for (const slot of flowSlots) {
      const alternatives = screen.slots[slot] ?? [];
      if (alternatives.length < 2) continue;
      const select = page.getByLabel(`${slot} layout`, { exact: false });
      for (const { component } of alternatives) await select.selectOption({ label: component });
    }
  }
  await inspect.selectOption("");
  await at(expected[0]!);
});
