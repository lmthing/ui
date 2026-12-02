import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "vitest";
import type { Browser, Page } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { galleryConfig, launchChrome } from "../scripts/look";

let server: ViteDevServer;
let browser: Browser;
let page: Page;
const errors: string[] = [];
const phone = () => page.locator("[data-flow-phone]");
const at = (id: string) => page.locator(`[data-flow-phone="${id}"]`).waitFor();
const act = (name: string) =>
  (name.startsWith("Switch to")
    ? page.getByRole("button", { name, exact: true })
    : phone().getByText(name, { exact: true })
  ).click();
const capture = async (name: string) => {
  if (process.env.FLOW_EVIDENCE)
    await phone().screenshot({ path: `${process.env.FLOW_EVIDENCE}/${name}-390.png` });
};

beforeAll(async () => {
  server = await createServer(galleryConfig(0));
  await server.listen();
  browser = await launchChrome();
}, 90_000);
beforeEach(async () => {
  errors.length = 0;
  page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8_000);
  page.on("pageerror", (error) => errors.push(error.message));
});
afterEach(async () => {
  await page.close();
  expect(errors).toEqual([]);
});
afterAll(async () => {
  await browser?.close();
  await server?.close();
});

async function open(id: string, option: string) {
  await page.goto(`${server.resolvedUrls!.local[0]}?flows=${id}`);
  await phone().waitFor();
  await page.getByLabel("Sample path").selectOption(option);
  expect(await phone().evaluate((node) => node.getBoundingClientRect().width)).toBe(390);
}

test.each(["clean", "damaged"])(
  "plays custody-only to the verified %s return, without review",
  async (condition) => {
    await open("borrow_return", "custody_only");
    for (const label of [
      "Cordless drill",
      "Reserve item",
      "Switch to lender sample",
      "Mark ready",
      "Switch to lender sample",
      "Record hand-out",
      "Switch to lender sample",
      "Inspect return",
    ])
      await act(label);
    if (condition === "damaged") {
      await act("Record damage");
      await phone().getByRole("textbox", { name: "Observed damage" }).fill("Chuck will not tighten");
      await act("Check in and hold");
      await at("damage_held");
      await phone().getByText("Check-in recorded. Condition review pending.").waitFor();
      expect(await page.getByRole("button", { name: "Switch to lender sample" }).count()).toBe(0);
      await capture("borrow_return-custody_only");
    } else {
      await act("Log clean return");
      await at("returned");
    }
    await phone().getByText("LN-284", { exact: true }).waitFor();
    expect(await phone().getByText("Keep out for repair", { exact: true }).count()).toBe(0);
  },
);

test("views an existing schedule and receives the same reminder without changing it", async () => {
  await open("recurring_reminders", "view_only");
  await at("schedule");
  await phone().getByText("Current due", { exact: true }).waitFor();
  const due = "Tue, 8 Dec at 09:00 GMT";
  await phone().getByText(due, { exact: true }).waitFor();
  expect(await phone().getByRole("button").count()).toBe(0);
  expect(await phone().getByRole("textbox").count()).toBe(0);
  await capture("recurring_reminders-schedule");
  await act("Switch to schedule owner sample");
  await at("reminder_received");
  await phone().getByText(due, { exact: true }).waitFor();
  await phone().getByText("This alert was received. Nothing was completed or rescheduled.").waitFor();
  expect(await phone().getByRole("button").count()).toBe(0);
  await capture("recurring_reminders-reminder_received");
  for (const state of ["empty", "waiting", "error", "refusal", "success"]) {
    await page.getByLabel("Inspect a screen").selectOption("state_" + state);
    await at("state_" + state);
    expect(await phone().getByRole("button").count()).toBe(0);
    expect(
      await phone()
        .getByText(/Set a schedule|Schedule saved|Schedule not saved/)
        .count(),
    ).toBe(0);
  }
  await page.getByRole("button", { name: "Start over" }).click();
  await at("schedule");
});

async function log(option: string) {
  await open("log_entry", option);
  await act("Log an entry");
  if (option === "update_subject_quick") await act("Log now");
  else {
    await phone().getByRole("textbox", { name: "Note (optional)" }).fill("Soil dry");
    await act("Continue");
  }
  await at("subject_fact");
}
const instant = "2026-11-29T18:45:00+02:00";
const displayTime = "29 Nov 2026, 18:45 UTC+02:00";
const originalTime = "26 Nov 2026, 08:40 UTC";

test.each(["update_subject", "update_subject_quick"])(
  "collects and confirms an explicit subject timestamp for %s",
  async (option) => {
    await log(option);
    const field = phone().getByRole("textbox", { name: "Last watered", exact: true });
    await field.fill("2026-02-30T09:20:00Z");
    await act("Save entry and time");
    await at("state_error");
    await act("Return to time");
    expect(await field.inputValue()).toBe("2026-02-30T09:20:00Z");
    await field.fill(instant);
    await phone().getByText("30 Nov 2026 · 09:20 GMT", { exact: true }).waitFor();
    if (option === "update_subject") await capture("log_entry-subject_fact");
    await act("Save entry and time");
    await at("saving");
    await act("Check save");
    await at("saved");
    expect(await phone().getByText("Entry and time saved", { exact: true }).count()).toBe(0);
    await act("Update Last watered");
    await at("saving");
    await phone()
      .getByText("The entry is saved. The plant's last-watered time has not been updated yet.")
      .waitFor();
    await phone().getByText(originalTime, { exact: true }).waitFor();
    await act("Check update");
    await at("subject_updated");
    await phone().getByText(displayTime, { exact: true }).waitFor();
    if (option === "update_subject") await capture("log_entry-subject_updated");
    await act("View history");
    await at("updated_history");
    await phone().getByText(displayTime, { exact: true }).waitFor();
    expect(await phone().getByText("Watered", { exact: true }).count()).toBe(2);
  },
);

test.each(["update_subject_retry", "update_subject_refused"])(
  "retains the accepted entry and unchanged subject during %s",
  async (option) => {
    await log(option);
    await phone().getByRole("textbox", { name: "Last watered", exact: true }).fill(instant);
    for (const label of ["Save entry and time", "Check save", "Update Last watered", "Check update"])
      await act(label);
    await at(option === "update_subject_retry" ? "state_error" : "state_refusal");
    await phone().getByText(displayTime, { exact: true }).waitFor();
    await phone().getByText(originalTime, { exact: true }).waitFor();
    await phone().getByText("Soil dry", { exact: true }).waitFor();
    if (option === "update_subject_retry") {
      for (const label of ["Check update", "Check update", "View history"]) await act(label);
      await at("updated_history");
    } else {
      await act("View saved entry");
      await at("read_only_history");
    }
    expect(await phone().getByText("Watered", { exact: true }).count()).toBe(2);
  },
);

test("correcting a past log does not request or rewrite the subject timestamp", async () => {
  await open("log_entry", "update_subject");
  await act("Edit last entry");
  await phone().getByRole("textbox", { name: "Note (optional)" }).fill("Corrected note");
  for (const label of ["Save correction", "Check save", "View history"]) await act(label);
  await at("updated_history");
  await phone().getByText("Corrected note", { exact: true }).waitFor();
  expect(await phone().getByText("Watered", { exact: true }).count()).toBe(1);
  expect(await phone().getByText("Last watered", { exact: true }).count()).toBe(0);
});
