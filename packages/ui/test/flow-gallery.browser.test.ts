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
  await page.getByRole("link", { name: /Log an entry/ }).waitFor();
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
  [
    "borrow_return",
    [
      "Cordless drill",
      "Reserve item",
      "Switch to lender sample",
      "Mark ready",
      "Switch to lender sample",
      "Record hand-out",
      "Switch to lender sample",
      "Inspect return",
      "Log clean return",
    ],
    "returned",
    "LN-284",
  ],
  [
    "pay_receipt",
    [
      "Continue",
      "Pay $49.00",
      "View receipt",
      "Switch to payee sample",
      "Maya Lin",
      "Issue refund",
      "Issue refund",
    ],
    "refunded",
    "PAY-408",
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

async function pickUpLoan(option: string) {
  await open("borrow_return");
  await page.getByLabel("Sample path").selectOption(option);
  for (const action of ["Cordless drill", "Reserve item", "Switch to lender sample"]) await act(action);
  if (option !== "direct_handoff") {
    await act("Mark ready");
    await at("ready");
    await act("Switch to lender sample");
  }
  await phone().getByText("Charger · CH-24", { exact: true }).waitFor();
  await act("Record hand-out");
}

test("keeps the returned drill out of circulation through damage review", async () => {
  await pickUpLoan("direct_handoff");
  await at("on_loan");
  for (const action of ["Switch to lender sample", "Inspect return", "Record damage"]) await act(action);
  const observed = phone().getByRole("textbox", { name: "Observed damage" });
  await observed.fill("");
  await act("Check in and hold");
  await at("state_error");
  await phone().getByText("Describe the damage before checking in.").waitFor();
  await act("Review details");
  await observed.fill("Chuck will not tighten");
  const tooLong = "Chuck will not tighten after several tries";
  await observed.fill(tooLong);
  await act("Check in and hold");
  await at("state_error");
  await phone().getByText("Use 40 characters or fewer.").waitFor();
  await act("Review details");
  expect(await observed.inputValue()).toBe(tooLong);
  await observed.fill("Chuck will not tighten");
  await act("Check in and hold");
  await at("damage_held");
  await phone().getByText("Check-in recorded. Condition review pending.").waitFor();
  await act("Switch to lender sample");
  await at("review_damage");
  await phone().getByText("Chuck will not tighten", { exact: true }).waitFor();
  await act("Keep out for repair");
  await at("damage_reviewed");
  await phone().getByText("LN-284", { exact: true }).waitFor();
  await phone().getByText("Unavailable for new loans.", { exact: true }).waitFor();
});

test("does not accept a reported drop-off as lender receipt", async () => {
  await pickUpLoan("documented_drop_off");
  await act("Document drop-off");
  const location = phone().getByRole("textbox", { name: "Drop-off location" });
  await location.fill("Locker 7");
  const tooLong = "Beside the workbench by the left-hand entrance";
  await location.fill(tooLong);
  await act("Send drop-off details");
  await at("state_error");
  await phone().getByText("Drop-off not sent", { exact: true }).waitFor();
  await act("Review details");
  expect(await location.inputValue()).toBe(tooLong);
  await location.fill("Locker 7");
  await act("Send drop-off details");
  await at("drop_off_sent");
  await phone().getByText("Locker 7. Receipt not confirmed.", { exact: true }).waitFor();
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
  await act("Switch to lender sample");
  await at("check_in");
  await phone().getByText("Locker 7", { exact: true }).waitFor();
});

test("records a partial return without closing custody of the other units", async () => {
  await pickUpLoan("partial_return");
  await act("Switch to lender sample");
  await act("Record partial return");
  await at("partial_received");
  await phone().getByText("Charger · CH-24", { exact: true }).waitFor();
  await phone()
    .getByText(/Charger checked in. Drill and case still due/)
    .waitFor();
  await act("Switch to lender sample");
  await at("check_in");
  expect(await phone().getByText("Charger · CH-24").count()).toBe(0);
  await act("Inspect return");
  await act("Log clean return");
  await at("returned");
});

test("a failed check-in keeps the same loan and returns focus to the action", async () => {
  await pickUpLoan("return_save_error");
  for (const action of ["Switch to lender sample", "Inspect return", "Log clean return"]) await act(action);
  await at("state_error");
  await phone().getByText("LN-284", { exact: true }).waitFor();
  await act("Review details");
  await at("condition");
  await phone()
    .getByText(/Return not yet recorded/)
    .waitFor();
  expect(await phone().locator('[data-testid$="/phase"]').count()).toBe(0);
  await expect
    .poll(() => page.locator(":focus").getAttribute("data-testid"))
    .toBe("condition/actions/r1/root");
  await act("Log clean return");
  await at("returned");
});

test("a failed pickup safety check creates no active loan", async () => {
  await pickUpLoan("pickup_refused");
  await at("state_refusal");
  await phone()
    .getByText(/No loan was opened/)
    .waitFor();
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
});

test.each(["no-preference", "reduce"] as const)(
  "puts the next role after the received loan and held return with %s motion",
  async (reducedMotion) => {
    await page.emulateMedia({ reducedMotion });
    await pickUpLoan("direct_handoff");
    const nextRole = page.getByRole("button", { name: "Switch to lender sample", exact: true });
    for (const [id, next] of [
      ["on_loan", "check_in"],
      ["damage_held", "review_damage"],
    ]) {
      await at(id!);
      await expect.poll(() => page.locator(":focus").getAttribute("data-flow-frame")).toBe(id);
      const last = id === "damage_held" ? "context/text" : "summary/summary";
      const content = (await phone().getByTestId(`${id}/${last}`).boundingBox())!;
      const control = (await nextRole.boundingBox())!;
      expect(control.y - (content.y + content.height)).toBeLessThanOrEqual(72);
      await page.keyboard.press("Tab");
      expect(await nextRole.evaluate((el) => el === document.activeElement)).toBe(true);
      await page.keyboard.press("Enter");
      await at(next!);
      if (next === "check_in")
        for (const action of ["Inspect return", "Record damage", "Check in and hold"]) await act(action);
    }
  },
);

test("shows inactive navigation cues only while inspecting a loan", async () => {
  await open("borrow_return");
  const inspect = page.getByLabel("Inspect a screen");
  await phone().locator('[data-testid="browse/collection/r1/trail"]').waitFor();
  await inspect.selectOption("browse");
  expect(await phone().locator('[data-testid="browse/collection/r1/trail"]').count()).toBe(0);
  await page.getByLabel("Collection layout").selectOption({ label: "Card" });
  expect(
    await phone()
      .getByRole("button", { name: /Cordless drill/ })
      .count(),
  ).toBe(0);
  await inspect.selectOption("reserve");
  await phone().getByTestId("reserve/actions/text").waitFor();
  expect(await phone().getByRole("button", { name: "Reserve item" }).count()).toBe(0);
  await inspect.selectOption("");
  await act("Cordless drill");
  await at("reserve");
  await phone().getByRole("button", { name: "Reserve item" }).waitFor();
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
    const time = phone().getByTestId("alert_time/collection/field");
    await time.fill("10:30");
    await act("Review schedule");
    await phone().getByText("Every 5 days from the first due date").waitFor();
    await phone().getByText("Thu, 10 Dec at 10:30 GMT").waitFor();
    await back().click();
    expect(await time.inputValue()).toBe("10:30 AM");
    // The review accepts only a canonical time. Re-submit without editing the localized display.
    await act("Review schedule");
    await phone().getByText("Thu, 10 Dec at 10:30 GMT").waitFor();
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

test("logs a new occurrence and finds the same entry in both history layouts", async () => {
  await open("log_entry");
  expect(await phone().getByText("Watered", { exact: true }).count()).toBe(1);
  await act("Log an entry");
  await phone().getByRole("textbox", { name: "Note (optional)" }).fill("Soil had dried evenly");
  await act("Save entry");
  await at("saving");
  await phone().getByText("Saving watering for Kitchen fern. It isn't in history yet.").waitFor();
  await back().press("Enter");
  await at("draft");
  expect(await phone().getByRole("textbox", { name: "Note (optional)" }).inputValue()).toBe(
    "Soil had dried evenly",
  );
  await expect.poll(() => page.locator(":focus").getAttribute("data-testid")).toBe("draft/actions/root");
  await act("Save entry");
  await act("Check save");
  await at("saved");
  await phone().getByText("Logged watering", { exact: true }).waitFor();
  await phone().getByText("Kitchen fern · 30 Nov 2026 · 09:20", { exact: true }).waitFor();
  await act("View history");
  await at("updated_history");
  await phone().getByText("Soil had dried evenly", { exact: true }).waitFor();
  expect(await phone().getByText("Watered", { exact: true }).count()).toBe(2);
  await phone().getByText("30 Nov · 09:20", { exact: true }).waitFor();
  await page.getByLabel("Related layout").selectOption({ label: "Timeline" });
  await phone().getByText("30 Nov", { exact: true }).waitFor();
  await phone().getByText("09:20", { exact: true }).waitFor();
  expect(await phone().getByText("Watered", { exact: true }).count()).toBe(2);
});

test("can quick-log a known occurrence or correct a settled entry without adding another", async () => {
  await open("log_entry");
  const path = page.getByLabel("Sample path");
  await path.selectOption("quick_entry");
  await act("Log an entry");
  await at("quick_log");
  expect(await phone().getByRole("textbox").count()).toBe(0);
  for (const action of ["Log now", "Check save", "View history"]) await act(action);
  await at("updated_history");
  expect(await phone().getByText("Watered", { exact: true }).count()).toBe(2);
  await path.selectOption("correction");
  await act("Edit last entry");
  await at("correct_entry");
  const note = phone().getByRole("textbox", { name: "Note (optional)" });
  expect(await note.inputValue()).toBe("Soil dry at the surface");
  await note.fill("Dry below the surface");
  await act("Save correction");
  await at("saving_correction");
  await phone().getByText("Updating watering", { exact: true }).waitFor();
  await phone().getByText("The original entry stays unchanged until this correction is saved.").waitFor();
  await back().press("Enter");
  await at("correct_entry");
  await back().press("Enter");
  await at("history");
  await act("Log an entry");
  await at("draft");
  expect(await phone().getByRole("textbox", { name: "Note (optional)" }).inputValue()).toBe("");
  await back().press("Enter");
  await at("history");
  await act("Edit last entry");
  await at("correct_entry");
  expect(await note.inputValue()).toBe("Dry below the surface");
  await act("Save correction");
  await act("Check save");
  await at("corrected");
  await phone().getByText("Corrected watering", { exact: true }).waitFor();
  await phone().getByText("Kitchen fern · 26 Nov 2026 · 08:40", { exact: true }).waitFor();
  await act("View history");
  await at("updated_history");
  await phone().getByText("Dry below the surface", { exact: true }).waitFor();
  await phone().getByText("26 Nov · 08:40", { exact: true }).waitFor();
  expect(await phone().getByText("Watered", { exact: true }).count()).toBe(1);
});

test("blocks saving an invalid note rather than saving the last valid value", async () => {
  await open("log_entry");
  await act("Log an entry");
  const note = phone().getByRole("textbox", { name: "Note (optional)" });
  const save = phone().getByRole("button", { name: "Save entry", exact: true });
  await phone().getByText("Up to 40 characters.", { exact: true }).waitFor();
  await note.fill("Previous valid note");
  await note.fill("a".repeat(41));
  await save.waitFor({ state: "hidden" });
  await note.press("Enter");
  await at("draft");
  expect(await note.inputValue()).toBe("a".repeat(41));
  const validNote = "a".repeat(40);
  await note.fill(validNote);
  await save.click();
  await at("saving");
  await phone().getByText(validNote, { exact: true }).waitFor();
});

test("retains a failed draft for retry and does not add a refused entry", async () => {
  await open("log_entry");
  const path = page.getByLabel("Sample path");
  await path.selectOption("retry_save");
  await act("Log an entry");
  await phone().getByRole("textbox", { name: "Note (optional)" }).fill("Watered after repotting");
  await act("Save entry");
  await at("state_error");
  await phone().getByText("Watered after repotting", { exact: true }).waitFor();
  await act("Return to draft");
  await at("draft");
  await expect.poll(() => page.locator(":focus").getAttribute("data-testid")).toBe("draft/actions/root");
  expect(await phone().getByRole("textbox", { name: "Note (optional)" }).inputValue()).toBe(
    "Watered after repotting",
  );
  for (const action of ["Save entry", "Check save", "View history"]) await act(action);
  await at("updated_history");
  expect(await phone().getByText("Watered", { exact: true }).count()).toBe(2);
  await path.selectOption("write_refused");
  for (const action of ["Log an entry", "Save entry", "Check save"]) await act(action);
  await at("state_refusal");
  await phone().getByText("This plant is now read-only. Nothing was added to its history.").waitFor();
  await act("View unchanged history");
  await at("read_only_history");
  expect(await phone().getByText("30 Nov · 09:20", { exact: true }).count()).toBe(0);
  expect(await phone().getByText("Watered", { exact: true }).count()).toBe(1);
  expect(await phone().getByText("Log an entry", { exact: true }).count()).toBe(0);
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

test("supports preset and custom tipping with validation recovery on pay_receipt", async () => {
  await open("pay_receipt");
  await page.getByLabel("Sample path").selectOption("tipping");
  await act("Continue");
  await at("select_tip");
  await phone().getByRole("radio", { name: "15% ($6.75)", exact: true }).click();
  await page.getByLabel("Collection layout").selectOption({ label: "Choice" });
  await phone()
    .getByRole("radio", { name: /15% \(\$6\.75\)/, checked: true })
    .waitFor();
  await act("Custom tip");
  await at("custom_tip");
  const tipField = phone().getByTestId("custom_tip/collection/field");
  await tipField.fill("-5");
  await act("Apply tip");
  await at("state_error");
  await phone().getByText("Enter a tip from $0.00 to $99.99.").waitFor();
  await act("Check payment status");
  await at("custom_tip");
  expect(await tipField.inputValue()).toBe("-5");
  await expect.poll(() => tipField.evaluate((el) => document.activeElement === el)).toBe(true);
  await tipField.fill("10.00");
  await act("Apply tip");
  await at("review");
  await phone().getByText("$59.00", { exact: true }).waitFor();
  await act("Pay $59.00");
  await at("confirmed");
  await phone().getByText("$59.00 paid", { exact: true }).waitFor();
});

test("carries social memo, receipt delivery choice, and related views on pay_receipt", async () => {
  await open("pay_receipt");
  await page.getByLabel("Sample path").selectOption("social_memo");
  await act("Continue");
  await at("add_memo");
  const noteField = phone().getByTestId("add_memo/collection/field");
  await noteField.fill("Thanks for espresso!");
  await act("Review payment");
  await at("review");
  await phone().getByText("Thanks for espresso!", { exact: true }).waitFor();
  await act("Pay $49.00");
  await at("confirmed");
  await act("View receipt");
  await at("receipt_detail");
  await phone().getByText("Thanks for espresso!", { exact: true }).waitFor();

  await page.getByRole("button", { name: "Start over" }).click();
  await page.getByLabel("Sample path").selectOption("receipt_delivery");
  await act("Continue");
  await act("Pay $49.00");
  await at("confirmed");
  await act("View receipt");
  await at("delivery_choice");
  await phone().getByRole("radio", { name: /Text/ }).click();
  await act("Save delivery choice");
  await at("delivery_saved");
  await phone()
    .getByText(/Sent via text to/)
    .waitFor();
  await act("View receipt");
  await at("receipt_detail");
  const related = page.getByLabel("Related layout");
  await related.selectOption({ label: "FileList" });
  await phone().getByText("Receipt-PAY-408.pdf", { exact: true }).waitFor();
  await related.selectOption({ label: "Timeline" });
  await phone().getByText("Payment settled", { exact: true }).waitFor();
});

test("keeps pending settlement unsettled until payee marks paid, and separates timeout from refusal", async () => {
  await open("pay_receipt");
  await page.getByLabel("Sample path").selectOption("pending_settlement");
  await act("Continue");
  await act("Pay $49.00");
  await at("pending");
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
  await act("Switch to payee sample");
  await at("payee_detail");
  await act("Mark paid");
  await at("confirmed");
  await phone().getByText("$49.00 paid", { exact: true }).waitFor();

  await page.getByRole("button", { name: "Start over" }).click();
  await page.getByLabel("Sample path").selectOption("gateway_timeout");
  await act("Continue");
  await act("Pay $49.00");
  await at("state_error");
  await phone().getByText("PAY-408", { exact: true }).waitFor();
  await act("Check payment status");
  await at("review");
  await expect.poll(() => page.locator(":focus").getAttribute("data-testid")).toBe("review/actions/root");
  await act("Pay $49.00");
  await at("confirmed");

  await page.getByRole("button", { name: "Start over" }).click();
  await page.getByLabel("Sample path").selectOption("card_declined");
  await act("Continue");
  await act("Pay $49.00");
  await at("state_refusal");
  await phone()
    .getByText(/Card declined — no charge was made/)
    .waitFor();
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
});
