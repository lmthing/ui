import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import type { Browser, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { flowBlueprints, flowSlots, type FlowBlueprint } from "@lmthing/ui/catalog";
import { galleryConfig, launchChrome } from "../scripts/look";

let server: ViteDevServer;
let browser: Browser;
let page: Page;
const errors: string[] = [];
const base = () => server.resolvedUrls!.local[0]!;
const phone = () => page.locator("[data-flow-phone]");
const act = (name: string) =>
  (name.startsWith("Switch to")
    ? page.getByRole("button", { name, exact: true })
    : phone().getByText(name, { exact: true })
  ).click();
const at = (id: string) => page.locator(`[data-flow-phone="${id}"]`).waitFor();
const back = () => phone().getByRole("button", { name: "Back", exact: true });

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
  await page.getByRole("link", { name: "Flow blueprints", exact: true }).click({ timeout: 40_000 });
  await page.getByRole("heading", { name: "Flow blueprints" }).waitFor();
  expect(await page.locator('a[href^="?flows="]').count()).toBe(flowBlueprints.list.length);
  await page.getByRole("link", { name: /Check in and wait/ }).click();
  await at("check_in");
  await page.getByRole("link", { name: "All flow blueprints" }).click();
  await page.getByRole("link", { name: /Request and approve/ }).click();
  await at("draft");
}, 60_000);

test.each([
  [
    "request_approve",
    ["Send request", "Switch to approver sample", "Equipment loan", "Approve request", "Approve request"],
    "approved",
    "RQ-412",
  ],
  [
    "request_approve",
    ["Send request", "Switch to approver sample", "Equipment loan", "Decline request", "Send decision"],
    "rejected",
    "RQ-412",
  ],
  [
    "report_issue",
    [
      "Continue",
      "Send report",
      "Switch to resolver sample",
      "Loose cabinet hinge",
      "Start work",
      "Resolve and notify",
    ],
    "resolved",
    "IS-480",
  ],
  ["book_slot", ["Review time", "Confirm booking", "Cancel booking", "Release time"], "cancelled", "BK-204"],
  [
    "recurring_reminders",
    [
      "Use this repeat",
      "Continue",
      "Review schedule",
      "Save schedule",
      "View schedule",
      "Preview due reminder",
      "Mark done",
    ],
    "completed",
    "Tue, 15 Dec at 09:00 GMT",
  ],
] as const)("plays %s through kit controls (%j) to %s", async (id, actions, end, proof) => {
  await open(id);
  for (const action of actions) await act(action);
  await at(end);
  await phone().getByText(proof, { exact: true }).waitFor();
  expect(await back().count()).toBe(0);
  await page.getByRole("button", { name: "Start over" }).click();
  expect(await phone().getAttribute("data-flow-phone")).not.toBe(end);
});

test.each(["no-preference", "reduce"] as const)(
  "returns focus to an invalid draft (%s)",
  async (reducedMotion) => {
    await page.emulateMedia({ reducedMotion });
    await open("recurring_reminders");
    const layout = page.getByLabel("Collection layout");
    await phone().getByRole("radio", { name: "Every 3 days", exact: true }).click();
    await layout.selectOption({ label: "Choice" });
    await phone()
      .getByRole("radio", { name: /Every 3 days/, checked: true })
      .waitFor();
    await act("Custom interval");
    const interval = phone().getByTestId("custom_interval/collection/field");
    await interval.fill("0");
    await act("Continue");
    await at("state_error");
    await phone().getByText("Enter a whole number from 1 to 365 days.").waitFor();
    await act("Return to setup");
    expect(await interval.inputValue()).toBe("0");
    await expect.poll(() => interval.evaluate((field) => document.activeElement === field)).toBe(true);
    await phone().getByText("Enter a whole number from 1 to 365 days.").waitFor();
    await interval.fill("5");
    expect(await phone().getByText("Enter a whole number from 1 to 365 days.").count()).toBe(0);
    await act("Continue");
    const date = phone().getByTestId("first_date/collection/field");
    await date.fill("2026-12-0");
    await act("Continue");
    await at("state_error");
    await act("Return to setup");
    expect(await date.inputValue()).toBe("2026-12-0");
    await date.fill("2026-12-10");
    await act("Continue");
    await phone().getByTestId("alert_time/collection/field").fill("10:30");
    await act("Review schedule");
    await phone().getByText("Every 5 days from the first due date").waitFor();
    await phone().getByText("Thu, 10 Dec at 10:30 GMT").waitFor();
    await back().click();
    expect(await phone().getByTestId("alert_time/collection/field").inputValue()).toBe("10:30");
  },
);

test.each([
  ["Snooze 2 hours", "snoozed", "Tue, 8 Dec at 11:00 GMT"],
  ["Skip this one", "skipped", "Tue, 15 Dec at 09:00 GMT"],
])("handles %s without marking the occurrence complete", async (action, final, expected) => {
  await open("recurring_reminders");
  await page.getByLabel("Sample path").selectOption("occurrence_controls");
  for (const label of [
    "Use this repeat",
    "Continue",
    "Review schedule",
    "Save schedule",
    "View schedule",
    "Preview due reminder",
  ])
    await act(label);
  await at("due_with_controls");
  await phone().getByText("Tue, 8 Dec 09:00 GMT · Every 7 days").waitFor();
  const body = (await phone().locator("[data-kit-screen-body]").boundingBox())!;
  const skip = (await phone().getByTestId("due_with_controls/related/r2/root").boundingBox())!;
  const primary = (await phone().getByRole("button", { name: "Mark done", exact: true }).boundingBox())!;
  expect(skip.y + skip.height).toBeLessThanOrEqual(Math.min(body.y + body.height, primary.y));
  await act(action);
  await at(final);
  await phone().getByText(expected, { exact: false }).waitFor();
  expect(await phone().getByText("Occurrence completed").count()).toBe(0);
});

test("reanchors the next date to a late completion", async () => {
  await open("recurring_reminders");
  await page.getByLabel("Sample path").selectOption("completion_based");
  for (const label of ["Use this repeat", "Continue", "Review schedule"]) await act(label);
  await at("completion_rule");
  await phone()
    .getByText(/Finishing late moves the next due date/)
    .waitFor();
  for (const label of [
    "Review schedule",
    "Save schedule",
    "View schedule",
    "Preview due reminder",
    "Mark done",
  ])
    await act(label);
  await at("completed");
  await phone().getByText("Wed, 16 Dec at 09:00 GMT").waitFor();
  await phone().getByText("Completed occurrence: Tue, 8 Dec at 09:00 GMT.").waitFor();
});

test("Start over interrupts a receipt cue and focuses fresh setup", async () => {
  await open("recurring_reminders");
  for (const label of ["Use this repeat", "Continue", "Review schedule"]) await act(label);
  await page.evaluate(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector("[data-record-arrival]")) return;
      const restart = Array.from(document.querySelectorAll<HTMLElement>("button")).find(
        (node) => node.textContent?.trim() === "Start over",
      );
      if (!restart) return;
      observer.disconnect();
      document.body.dataset.interruptedArrival = "yes";
      restart.click();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  await act("Save schedule");
  await at("repeat");
  expect(await page.locator("body").getAttribute("data-interrupted-arrival")).toBe("yes");
  await expect.poll(() => page.locator(":focus").getAttribute("data-flow-frame")).toBe("repeat");
  expect(await phone().getByText("RM-107").count()).toBe(0);
  expect(await page.locator("[data-record-arrival]").count()).toBe(0);
});

test("does not promise an alert after device permission is refused", async () => {
  await open("recurring_reminders");
  await page.getByLabel("Sample path").selectOption("alerts_off");
  for (const label of ["Use this repeat", "Continue", "Review schedule", "Save schedule"]) await act(label);
  await at("state_refusal");
  await phone().getByText("Off", { exact: true }).waitFor();
  await phone()
    .getByText(/Your schedule is saved in the app/)
    .waitFor();
  expect(await phone().getByText("First alert scheduled").count()).toBe(0);
});

test("dismisses an alert without creating a completion or changing the cadence", async () => {
  await open("recurring_reminders");
  await page.getByLabel("Sample path").selectOption("alert_only");
  for (const label of [
    "Use this repeat",
    "Continue",
    "Review schedule",
    "Save schedule",
    "View schedule",
    "Preview due reminder",
  ])
    await act(label);
  await at("due_alert");
  expect(await phone().getByText("Mark done", { exact: true }).count()).toBe(0);
  await act("Dismiss reminder");
  await at("alert_dismissed");
  await phone().getByText("Tue, 15 Dec at 09:00 GMT").waitFor();
  await phone().getByText("Reminder dismissed. The schedule is unchanged.").waitFor();
});

test("preserves the picked time through a host request and confirmation", async () => {
  await open("book_slot");
  await page.getByLabel("Sample path").selectOption("request_confirm");
  await act("15 · 11:30");
  await act("Review time");
  await at("request_review");
  await phone().getByText("Tue, 15 Dec at 11:30", { exact: true }).waitFor();
  await act("Request booking");
  await at("awaiting_host");
  await phone().getByText("BK-204", { exact: true }).waitFor();
  await phone()
    .getByText(/Tue, 15 Dec at 11:30 GMT/)
    .waitFor();
  await act("Switch to host sample");
  await act("Accept booking");
  await at("confirmed");
  await phone().getByText("Tue, 15 Dec at 11:30 GMT · 30 min", { exact: true }).waitFor();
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
  expect(await layout.inputValue()).toBe("1");
  await phone().getByRole("button", { name: "December 2026 10", exact: true }).click();
  await phone().getByText("Consultation · 10 Dec · 14:30 GMT", { exact: true }).waitFor();
  await layout.selectOption({ label: "Chips" });
  await phone().getByRole("radio", { checked: true, name: "10 · 14:30" }).waitFor();
  await layout.selectOption({ label: "List" });
  await phone().getByText("Selected", { exact: true }).waitFor();
  await layout.selectOption({ label: "Calendar" });
  await phone().getByText("Consultation · 10 Dec · 14:30 GMT", { exact: true }).waitFor();
  await phone().getByRole("button", { name: "Review time", exact: true }).press("Enter");
  await at("review");
  await phone().getByText("Thu, 10 Dec at 14:30", { exact: true }).waitFor();
  await back().press("Enter");
  await at("availability");
  expect(await layout.inputValue()).toBe("1");
  await expect
    .poll(() => page.locator(":focus").getAttribute("data-testid"))
    .toBe("availability/actions/root");
});

test("recovers the same report after one failed send", async () => {
  await open("report_issue");
  await page.getByLabel("Sample path").selectOption("retry_send");
  await act("Continue");
  await act("Send report");
  await at("state_error");
  await phone().getByText("IS-480", { exact: true }).waitFor();
  await act("Review saved draft");
  await at("submit");
  await phone().getByText("Kitchen · cabinet 3", { exact: true }).waitFor();
  await expect.poll(() => page.locator(":focus").getAttribute("data-testid")).toBe("submit/actions/root");
  await act("Send report");
  await at("reported");
});

test("a taken time stays unbooked and unavailable on retry", async () => {
  await open("book_slot");
  await page.getByLabel("Sample path").selectOption("slot_loss");
  await act("Review time");
  await act("Confirm booking");
  await at("state_error");
  await phone().getByText("Tue, 8 Dec at 10:00", { exact: true }).waitFor();
  await act("Choose another time");
  await at("availability");
  expect(await phone().getByText("8 · 10:00", { exact: true }).count()).toBe(0);
  await act("15 · 11:30");
  await act("Review time");
  await act("Confirm booking");
  await at("confirmed");
  await phone()
    .getByText(/Tue, 15 Dec at 11:30 GMT/)
    .waitFor();
});

test("a host can decline without creating a reservation", async () => {
  await open("book_slot");
  await page.getByLabel("Sample path").selectOption("request_confirm");
  for (const action of ["Review time", "Request booking", "Switch to host sample", "Decline booking"])
    await act(action);
  await at("declined");
  await phone().getByText("BK-204", { exact: true }).waitFor();
  expect(await back().count()).toBe(0);
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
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
  await phone().getByText("Tue, 15 Dec at 11:30", { exact: true }).waitFor();
  await act("Confirm change");
  await at("rescheduled");
});

test.each(flowBlueprints.list)(
  "inspects every $id step, state, and layout",
  async (blueprint: FlowBlueprint) => {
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
        : blueprint.steps[id]!;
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
  },
);

test("an empty reschedule date returns to the same booking and picker", async () => {
  await open("book_slot");
  await act("Review time");
  await act("Confirm booking");
  await act("Reschedule");
  await page.getByLabel("Collection layout").selectOption({ label: "Calendar" });
  await phone().getByRole("button", { name: "December 2026 9", exact: true }).click();
  await act("Review change");
  await at("state_empty");
  await act("Choose another date");
  await at("change_time");
  expect(await page.getByLabel("Collection layout").inputValue()).toBe("1");
  await phone()
    .getByText(/original booking stays active: Tue, 8 Dec at 10:00 GMT/)
    .waitFor();
  await expect
    .poll(() => page.locator(":focus").getAttribute("data-testid"))
    .toBe("change_time/actions/root");
});

test("Back restores the external role switch without reopening the submitted request", async () => {
  await open("request_approve");
  await act("Send request");
  await at("pending");
  expect(await back().count()).toBe(0);
  const roleSwitch = page.getByRole("button", { name: "Switch to approver sample" });
  await roleSwitch.press("Enter");
  await at("inbox");
  await back().press("Enter");
  await at("pending");
  await expect.poll(() => roleSwitch.evaluate((node) => node === document.activeElement)).toBe(true);
});

async function admitVisitor() {
  await act("Check in");
  await at("arrival_pending");
  await phone().getByText("You don't have a place in line yet.", { exact: true }).waitFor();
  await act("Switch to reception sample");
  await act("Q-024");
  await act("Confirm arrival");
}

test("admits and calls one queue ticket, then settles only after service", async () => {
  await open("check_in_queue");
  await admitVisitor();
  await at("waiting");
  await phone().getByText("Estimated wait", { exact: true }).waitFor();
  await page.getByLabel("Summary layout").selectOption({ label: "Note" });
  await phone().getByText("About 12 min until your turn.", { exact: true }).waitFor();
  await phone().getByText("Wait in the main lobby.", { exact: true }).waitFor();
  await act("Switch to attendant sample");
  await page.getByLabel("Collection layout").selectOption({ label: "Card" });
  await act("Q-024");
  await act("Call visitor");
  await at("called");
  await phone().getByText("Go to Room 3.", { exact: true }).waitFor();
  await phone().getByText("Q-024", { exact: true }).waitFor();
  expect(await phone().getByText("Your visit is complete").count()).toBe(0);
  await act("Switch to attendant sample");
  await act("Mark complete");
  await at("completed");
  await phone().getByText("Your visit is complete", { exact: true }).waitFor();
  await phone().getByText("Q-024", { exact: true }).waitFor();
  expect(await back().count()).toBe(0);
});

test("joins directly without presenting a staff confirmation", async () => {
  await open("check_in_queue");
  await page.getByLabel("Sample path").selectOption("self_check_in");
  await act("Check in");
  await act("Join queue");
  await at("waiting");
  await phone().getByText("Q-024", { exact: true }).waitFor();
  expect(await page.getByRole("button", { name: "Switch to reception sample" }).count()).toBe(0);
});

test("keeps a ticket if a move is cancelled and shows its new wait only after moving back", async () => {
  await open("check_in_queue");
  await page.getByLabel("Sample path").selectOption("defer_turn");
  await admitVisitor();
  await act("Need more time");
  await act("Keep my place");
  await at("waiting_with_defer");
  await expect
    .poll(() => page.locator(":focus").getAttribute("data-testid"))
    .toBe("waiting_with_defer/actions/root");
  await act("Need more time");
  await act("Move back");
  await at("deferred");
  await page.getByLabel("Summary layout").selectOption({ label: "Note" });
  await phone().getByText("About 18 min until your turn.", { exact: true }).waitFor();
  await phone().getByText("Q-024", { exact: true }).waitFor();
});

test("recovers from an uncertain arrival without losing the queue reference", async () => {
  await open("check_in_queue");
  await page.getByLabel("Sample path").selectOption("retry_arrival");
  await act("Check in");
  await at("state_error");
  await phone().getByText("Q-024", { exact: true }).waitFor();
  await act("Review check-in");
  await at("check_in");
  await act("Check in");
  await at("arrival_pending");
  await phone().getByText("Q-024", { exact: true }).waitFor();
});
