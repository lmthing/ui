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
  await page.goto(base(), { waitUntil: "commit" });
  await page.getByRole("link", { name: "Flow blueprints", exact: true }).click({ timeout: 40_000 });
  await page.getByRole("heading", { name: "Flow blueprints" }).waitFor();
  expect(await page.locator('a[href^="?flows="]').count()).toBe(flowBlueprints.list.length);
  await page.getByRole("link", { name: /Check in and wait/ }).click();
  await at("check_in");
  await page.getByRole("link", { name: "All flow blueprints" }).click();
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
    "order_track",
    [
      "Harbor Roasters",
      "Switch to fulfillment sample",
      "OR-518 · Maya Lin",
      "Mark dispatched",
      "Switch to fulfillment sample",
      "Confirm delivery",
    ],
    "delivered",
    "OR-518",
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
  [
    "invite_accept",
    [
      "Invite people",
      "Continue",
      "Review invite",
      "Send invite",
      "Switch to invitee sample",
      "Continue to join",
      "Verify code",
      "Join workspace",
    ],
    "joined",
    "IN-318",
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
      const last = id === "damage_held" ? "context/text" : "facts/r1/value";
      const content = (await phone().getByTestId(`${id}/${last}`).boundingBox())!;
      const control = (await nextRole.boundingBox())!;
      expect(control.y - (content.y + content.height)).toBeLessThanOrEqual(72);
      await page.keyboard.press("Tab");
      expect(
        await nextRole.evaluate((el) => el === document.activeElement),
        await page.locator(":focus").evaluate((el) => el.outerHTML),
      ).toBe(true);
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

test("shares an edited recap after retry and lets the reader reopen it without acknowledging", async () => {
  await open("send_update");
  await page.getByLabel("Sample path").selectOption("retry_send");
  await act("Continue");
  const draft = phone().getByRole("textbox", { name: "Walker note (optional)" });
  await draft.fill("Clover drank at the park.");
  await act("Review update");
  await at("review");
  await back().press("Enter");
  await at("draft");
  expect(await draft.inputValue()).toBe("Clover drank at the park.");
  await expect.poll(() => page.locator(":focus").getAttribute("data-testid")).toBe("draft/actions/root");
  expect(await page.getByRole("button", { name: "Switch to reader sample" }).count()).toBe(0);
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
  await act("Review update");
  await phone().getByText("Clover drank at the park.", { exact: true }).waitFor();
  await act("Share with Jules");
  await at("state_error");
  await phone().getByText("Clover drank at the park.", { exact: true }).waitFor();
  expect(await page.getByRole("button", { name: "Switch to reader sample" }).count()).toBe(0);
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
  await act("Review draft");
  await at("review");
  await act("Share with Jules");
  await at("shared");
  await phone().getByText("W-204", { exact: true }).waitFor();
  await phone().getByText("Available to Jules", { exact: true }).waitFor();
  expect(await phone().getByText("Received", { exact: true }).count()).toBe(0);
  expect(await back().count()).toBe(0);
  await act("Switch to reader sample");
  await page.getByLabel("Collection layout").selectOption({ label: "Card" });
  await act("Midday walk recap");
  await at("read");
  await phone().getByText("W-204", { exact: true }).waitFor();
  await phone().getByText("Clover drank at the park.", { exact: true }).waitFor();
  expect(await phone().getByRole("button").count()).toBe(1);
  await back().press("Enter");
  await at("inbox");
  expect(await page.getByLabel("Collection layout").inputValue()).toBe("1");
  await act("Midday walk recap");
  await at("read");
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
});

test("the digest does not share until completion and needs no send button", async () => {
  await open("send_update");
  await page.getByLabel("Sample path").selectOption("completion_digest");
  await act("Continue");
  await at("digest_wait");
  await phone().getByText("Clover · Midday walk · 1 Dec · 12:30", { exact: true }).waitFor();
  await phone()
    .getByText(/Jules opted in.*only eligible entries/)
    .waitFor();
  expect(await page.getByRole("button", { name: "Switch to reader sample" }).count()).toBe(0);
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
  await act("Record completion");
  await at("shared");
  await act("Switch to reader sample");
  await act("Midday walk recap");
  await at("read");
  await phone().getByText("One walk completed, with a water break afterward.", { exact: true }).waitFor();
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
        expect(
          await select.locator("option").evaluateAll((options) =>
            options.map((option) => ({
              label: option.textContent,
              disabled: (option as HTMLOptionElement).disabled,
            })),
          ),
        ).toEqual(alternatives.map(({ component }) => ({ label: component, disabled: false })));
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
  const directions = phone().getByText("Main lobby · We'll show where to go.", { exact: true });
  await directions.waitFor();
  await page.getByLabel("Summary layout").selectOption({ label: "Note" });
  await phone().getByText("About 12 min until your turn.", { exact: true }).waitFor();
  await directions.waitFor();
  await act("Switch to attendant sample");
  await page.getByLabel("Collection layout").selectOption({ label: "Card" });
  await act("Q-024");
  await act("Call visitor");
  await at("called");
  await phone().getByText("Go to Room 3.", { exact: true }).waitFor();
  await phone().getByText("Q-024", { exact: true }).waitFor();
  expect(await phone().getByText("No further action is needed.").count()).toBe(0);
  await act("Switch to attendant sample");
  await act("Mark complete");
  await at("completed");
  await phone().getByText("Walk-in visit · Q-024", { exact: true }).waitFor();
  await phone().getByText("No further action is needed.", { exact: true }).waitFor();
  expect(await back().count()).toBe(0);
});

test("joins directly without presenting a staff confirmation", async () => {
  await open("check_in_queue");
  await page.getByLabel("Sample path").selectOption("self_check_in");
  await act("Check in");
  await act("Join queue");
  await at("waiting");
  await phone().getByText("Q-024", { exact: true }).waitFor();
  expect(await phone().getByTestId("waiting/facts/sender").textContent()).toBe("Visitor");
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
  await phone().getByText("Main lobby · We'll show where to go.", { exact: true }).waitFor();
  await phone().getByText("Q-024", { exact: true }).waitFor();
});

test("recovers from an uncertain arrival without losing the queue reference", async () => {
  await open("check_in_queue");
  await page.getByLabel("Sample path").selectOption("retry_arrival");
  await act("Check in");
  await at("state_error");
  await phone().getByText("Q-024", { exact: true }).waitFor();
  expect(await phone().getByText("Check in again", { exact: true }).count()).toBe(0);
  await act("Review check-in");
  await at("check_in_status");
  await phone().getByText("Not recorded", { exact: true }).waitFor();
  await phone().getByText("Q-024", { exact: true }).waitFor();
  await act("Check in again");
  await at("arrival_pending");
  await phone().getByText("Q-024", { exact: true }).waitFor();
});

test("filters and edits a plant without losing the prior scope or row focus", async () => {
  await open("manage_collection");
  await act("Filter");
  await phone().getByRole("radio", { name: "Kitchen", exact: true }).click();
  await page.getByLabel("Collection layout").selectOption({ label: "Choice" });
  await phone()
    .getByRole("radio", { name: /Kitchen/, checked: true })
    .waitFor();
  await act("Show results");
  await at("browse");
  await phone().getByText("Kitchen · 2 plants", { exact: true }).waitFor();
  expect(await phone().getByText("String of hearts", { exact: true }).count()).toBe(0);
  const row = phone().getByRole("link", { name: /Sweet basil/ });
  await row.press("Enter");
  await at("detail");
  await back().press("Enter");
  await expect.poll(() => row.evaluate((node) => node === document.activeElement)).toBe(true);
  await act("Sweet basil");
  await act("Edit plant");
  const name = phone().getByRole("textbox", { name: "Plant name" });
  await expect.poll(() => name.inputValue()).toBe("Sweet basil");
  await name.fill("Lemon basil");
  await act("Save changes");
  await at("saving");
  await phone()
    .getByText(/Lemon basil hasn’t been saved yet/)
    .waitFor();
  await back().press("Enter");
  await expect.poll(() => name.inputValue()).toBe("Lemon basil");
  await back().press("Enter");
  await at("detail");
  await phone().getByText("Sweet basil", { exact: true }).waitFor();
  await act("Edit plant");
  await expect.poll(() => name.inputValue()).toBe("Sweet basil");
  await name.fill("Lemon basil");
  await act("Save changes");
  await act("Check save");
  await at("saved");
  await phone().getByText("Lemon basil", { exact: true }).waitFor();
  await act("Back to collection");
  await phone().getByText("Kitchen · 2 plants", { exact: true }).waitFor();
  await act("Lemon basil");
  await phone().getByText("PL-2", { exact: true }).waitFor();
});

test("recovers from zero results and a rejected draft, then settles a new plant", async () => {
  await open("manage_collection");
  await act("Filter");
  await act("Hallway");
  await act("Show results");
  await at("state_empty");
  await phone().getByText("No plants in Hallway", { exact: true }).waitFor();
  await act("Change filter");
  await phone().getByRole("radio", { name: "Hallway", checked: true }).waitFor();
  await act("All rooms");
  await act("Show results");
  await at("browse");
  await act("Add plant");
  await act("Save plant");
  await at("state_error");
  await phone().getByText("Enter a plant name before saving.", { exact: true }).waitFor();
  await phone().getByRole("button", { name: "Return to draft", exact: true }).press("Enter");
  await at("add");
  const name = phone().getByRole("textbox", { name: "Plant name" });
  await expect.poll(() => name.evaluate((node) => node === document.activeElement)).toBe(true);
  await name.fill("Jade plant");
  await act("Save plant");
  await at("saving");
  await act("Check save");
  await at("saved");
  await phone().getByText("Jade plant", { exact: true }).waitFor();
  await act("Back to collection");
  await phone().getByText("All rooms · 4 plants", { exact: true }).waitFor();
  await act("Add plant");
  await expect.poll(() => name.inputValue()).toBe("");
});

test("links an existing source once and leaves its source details unchanged", async () => {
  await open("manage_collection");
  await page.getByLabel("Sample path").selectOption("link_existing");
  await act("Add plant");
  await act("Moth orchid");
  await at("link_existing");
  await act("Add to my plants");
  await act("Check save");
  await at("saved");
  await act("Back to collection");
  await act("Add plant");
  await act("Moth orchid");
  await phone().getByText("Bright, filtered light", { exact: true }).waitFor();
  await act("Add to my plants");
  await at("state_refusal");
  await phone()
    .getByText("This plant is already in your collection. Nothing was added.", { exact: true })
    .waitFor();
  await act("Back to results");
  await at("pick_existing");
  await back().press("Enter");
  await phone().getByText("All rooms · 4 plants", { exact: true }).waitFor();
});

test("supports courier contact, stale feed recovery, and cancellation reason in order_track", async () => {
  await open("order_track");
  await page.getByLabel("Sample path").selectOption("courier_contact");
  for (const label of [
    "Harbor Roasters",
    "Switch to fulfillment sample",
    "OR-518 · Maya Lin",
    "Mark dispatched",
  ])
    await act(label);
  await at("live_tracking_contact");
  await act("Message courier");
  await at("contact_courier");
  const noteInput = phone().getByRole("textbox", { name: "Note for courier" });
  await noteInput.fill("");
  await act("Send message");
  await at("state_error");
  await phone().getByText("Enter a message for your courier.").waitFor();
  await act("Edit message");
  await at("contact_courier");
  await noteInput.fill("Leave by side gate");
  await act("Send message");
  await at("live_tracking_contact");
  await phone().getByText("Sent to Nadia Patel: Leave by side gate").waitFor();

  await page.getByLabel("Sample path").selectOption("stale_feed");
  for (const label of [
    "Harbor Roasters",
    "Switch to fulfillment sample",
    "OR-518 · Maya Lin",
    "Mark dispatched",
  ])
    await act(label);
  await at("state_error");
  await phone().getByText("Out for delivery", { exact: true }).waitFor();
  await act("Refresh status");
  await at("live_tracking");
  await phone().getByText("Nadia Patel · On the way", { exact: true }).waitFor();

  await page.getByLabel("Sample path").selectOption("merchant_cancel");
  for (const label of [
    "Harbor Roasters",
    "Switch to fulfillment sample",
    "OR-518 · Maya Lin",
    "Cannot fulfill",
    "Cancel order",
  ])
    await act(label);
  await at("state_refusal");
  await phone()
    .getByText(/Order cancelled: Sourdough loaf sold out/)
    .waitFor();
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
});

test("imports tracking numbers and saves post-delivery tip selection in order_track", async () => {
  await open("order_track");
  await page.getByLabel("Sample path").selectOption("multi_order_hub");
  await act("Add tracking number");
  await at("add_tracking");
  await phone().getByRole("textbox", { name: "Tracking number" }).fill("ZX901234");
  await act("Track parcel");
  await at("live_tracking");
  await phone().getByText("ZX901234 · Blue e-bike", { exact: true }).waitFor();

  await page.getByLabel("Sample path").selectOption("post_delivery_tip");
  for (const label of [
    "Harbor Roasters",
    "Switch to fulfillment sample",
    "OR-518 · Maya Lin",
    "Mark dispatched",
    "Switch to fulfillment sample",
    "Confirm delivery",
  ])
    await act(label);
  await at("delivered_tip");
  await act("Rate and tip");
  await at("rate_and_tip");
  await phone().getByRole("radio", { name: "25% ($6.00)", exact: true }).click();
  await act("Submit rating");
  await at("rating_saved");
  await phone().getByText("Tip saved: 25% ($6.00) for Nadia Patel.", { exact: true }).waitFor();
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

test("supports explicit accept or decline without granting access on decline", async () => {
  await open("invite_accept");
  await page.getByLabel("Sample path").selectOption("explicit_accept_decline");
  for (const action of [
    "Invite people",
    "Continue",
    "Review invite",
    "Send invite",
    "Switch to invitee sample",
  ])
    await act(action);
  await at("preview_decision");
  await act("Decline");
  await at("declined");
  await phone()
    .getByText(/No workspace access was granted/)
    .waitFor();
  expect(await back().count()).toBe(0);
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
});

test("holds external invitees for admin approval before joining", async () => {
  await open("invite_accept");
  await page.getByLabel("Sample path").selectOption("admin_approval");
  for (const action of [
    "Invite people",
    "Continue",
    "Review invite",
    "Send invite",
    "Switch to invitee sample",
    "Continue to join",
    "Verify code",
  ])
    await act(action);
  await at("awaiting_approval");
  await act("Switch to inviter sample");
  await at("admin_review");
  await act("Approve access");
  await at("joined");
  await phone().getByText("IN-318", { exact: true }).waitFor();
});

test("carries guest scope choice and verified-domain warning to invitee landing", async () => {
  await open("invite_accept");
  await page.getByLabel("Sample path").selectOption("resource_scoped_guest");
  for (const action of ["Invite people", "Continue", "Review invite"]) await act(action);
  await at("choose_scope");
  await phone()
    .getByText(/Verified @northside\.org addresses upgrade from Guest to Member/)
    .waitFor();
  await phone().getByText("Design system project", { exact: true }).click();
  await act("Review invite");
  await at("review_invite");
  await phone().getByText("Guest", { exact: true }).waitFor();
  await phone().getByText("Design system project", { exact: true }).waitFor();
  await act("Send invite");
  await act("Switch to invitee sample");
  await at("invite_landing");
  await phone().getByText("Design system project", { exact: true }).waitFor();
});

test("recovers from wrong-account mismatch and invalid verification code", async () => {
  await open("invite_accept");
  await page.getByLabel("Sample path").selectOption("wrong_account");
  for (const action of [
    "Invite people",
    "Continue",
    "Review invite",
    "Send invite",
    "Switch to invitee sample",
    "Continue to join",
  ])
    await act(action);
  await at("state_error");
  await phone().getByText("Wrong account", { exact: true }).waitFor();
  await phone()
    .getByText(/nadia\.personal@mail\.example/)
    .waitFor();
  await act("Switch account");
  await at("invite_landing");
  await act("Continue to join");
  await at("verify_identity");

  await page.getByLabel("Sample path").selectOption("invalid_code");
  for (const action of [
    "Invite people",
    "Continue",
    "Review invite",
    "Send invite",
    "Switch to invitee sample",
    "Continue to join",
    "Verify code",
  ])
    await act(action);
  await at("state_error");
  await phone().getByText("Code not verified", { exact: true }).waitFor();
  await act("Re-enter code");
  await at("verify_identity");
  const codeField = phone().getByRole("textbox", { name: "Verification code" });
  await expect.poll(() => codeField.evaluate((node) => node === document.activeElement)).toBe(true);
  await codeField.fill("482913");
  await act("Verify code");
  await at("quick_setup");
});

test("revoking a pending invite ends in refusal without access", async () => {
  await open("invite_accept");
  await act("Alex Rivera");
  await at("manage_pending");
  await act("Revoke invite");
  await at("state_refusal");
  await phone()
    .getByText(/Invitation revoked/)
    .waitFor();
  expect(await back().count()).toBe(0);
  expect(await phone().locator("[data-record-arrival]").count()).toBe(0);
});

test("switches result layouts and preserves query context on Back in find_and_filter", async () => {
  await open("find_and_filter");
  await at("discover");
  await act("Search & filter");
  await at("refine");
  await act("Show 4 results");
  await at("results");
  const layout = page.getByLabel("Collection layout");
  await layout.selectOption({ label: "WorkQueueRow" });
  await phone().getByText("EQ-209", { exact: true }).waitFor();
  await layout.selectOption({ label: "MapList" });
  await phone().getByText("North bay · Available", { exact: true }).waitFor();
  await layout.selectOption({ label: "ProductGrid" });
  await phone().getByText("Bench planer", { exact: true }).waitFor();
  await layout.selectOption({ label: "List" });
  await act("Orbital sander");
  await at("item_detail");
  await back().click();
  await at("results");
  await phone().getByText("4 matching tools", { exact: true }).waitFor();
  await phone().getByText("North bay", { exact: true }).waitFor();
});

test("plays find_and_filter options and validates saved view names", async () => {
  await open("find_and_filter");
  const path = page.getByLabel("Sample path");
  await path.selectOption("filter_sheet");
  await act("Search & filter");
  await at("filter_sheet");
  await act("Show 4 results");
  await at("results");

  await path.selectOption("structured_filters");
  await act("Search & filter");
  await at("rule_builder");
  await act("Apply filters");
  await at("results");

  await path.selectOption("saved_views");
  await act("Search & filter");
  await act("Show 4 results");
  await at("results");
  await act("Switch to curator sample");
  await at("save_view");
  const viewName = phone().getByRole("textbox", { name: "View name" });
  await viewName.fill("");
  await act("Save view");
  await at("state_error");
  await phone().getByText("Enter a view name before saving.").waitFor();
  await act("Retry");
  await at("save_view");
  const tooLong = "A".repeat(41);
  await viewName.fill(tooLong);
  await act("Save view");
  await at("state_error");
  await phone().getByText("Use 40 characters or fewer.").waitFor();
  await act("Retry");
  await at("save_view");
  expect(await viewName.inputValue()).toBe(tooLong);
  await viewName.fill("North bay drills");
  await act("Save view");
  await at("view_saved");
  await phone().getByText("VW-118", { exact: true }).waitFor();
  await phone().getByText("North bay drills · Shared with team", { exact: true }).waitFor();
  expect(await phone().locator("[data-record-arrival]").count()).toBeGreaterThan(0);
  expect(await back().count()).toBe(0);
});

test("recovers cleanly from empty results, query errors, and scope refusals in find_and_filter", async () => {
  await open("find_and_filter");
  const path = page.getByLabel("Sample path");
  await path.selectOption("empty_results");
  await act("Search & filter");
  await act("Show 4 results");
  await at("state_empty");
  await phone().getByText("No matches for drill · North bay.").waitFor();
  await act("Clear all filters");
  await at("discover");

  await path.selectOption("query_error");
  await act("Search & filter");
  await act("Show 4 results");
  await at("state_error");
  await phone().getByText("drill · North bay", { exact: true }).waitFor();
  await act("Retry");
  await at("refine");
  await act("Show 4 results");
  await at("results");

  await path.selectOption("scope_refused");
  await act("Search & filter");
  await act("Show 4 results");
  await act("Switch to curator sample");
  await at("save_view");
  await act("Save view");
  await at("state_refusal");
  await phone()
    .getByText("Only workspace admins can pin team-wide views. Switch scope to save a personal view.")
    .waitFor();
  await act("Switch scope");
  await at("save_view");
});
