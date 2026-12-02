import { afterAll, beforeAll, expect, test } from "vitest";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath, URL } from "node:url";
import type { Browser } from "playwright-core";
import { createServer, type ViteDevServer } from "vite";
import { galleryConfig, launchChrome } from "../scripts/look";

let server: ViteDevServer;
let browser: Browser;
const frames = [
  "request_approve_pending",
  "request_approve_state_waiting",
  "book_slot_awaiting_host",
  "book_slot_confirmed",
  "book_slot_cancelled_keyvalue",
  "book_slot_state_waiting",
  "report_issue_reported",
  "report_issue_state_waiting",
  "manage_collection_saving",
  "manage_collection_state_waiting",
  "recurring_reminders_completion_rule",
  "recurring_reminders_due_with_controls",
  "recurring_reminders_state_error",
  "borrow_return_reserved",
  "borrow_return_ready",
  "borrow_return_on_loan",
  "borrow_return_on_loan_drop_off",
  "borrow_return_drop_off_sent",
  "borrow_return_partial_received",
  "borrow_return_condition",
  "borrow_return_damage_held",
  "borrow_return_state_waiting",
  "order_track_order_placed",
  "order_track_live_tracking",
  "order_track_live_tracking_contact",
  "invite_accept_invite_sent",
  "invite_accept_awaiting_approval",
  "invite_accept_state_waiting",
  "log_entry_history",
  "log_entry_updated_history",
  "log_entry_read_only_history",
  "check_in_queue_arrival_pending",
  "check_in_queue_waiting_keyvalue",
  "check_in_queue_called_keyvalue",
  "check_in_queue_waiting_with_defer_keyvalue",
  "check_in_queue_deferred_keyvalue",
  "check_in_queue_state_waiting_keyvalue",
  "send_update_digest_wait",
  "send_update_state_waiting",
  "pay_receipt_charge",
  "pay_receipt_pending",
  "pay_receipt_delivery_saved",
  "pay_receipt_receipt_shared",
  "pay_receipt_dispute_sent",
  "pay_receipt_receipt_resent",
  "pay_receipt_state_waiting",
  "assign_work_order_dispatched",
  "assign_work_order_transferred",
  "assign_work_order_accepted",
  "assign_work_order_received",
  "assign_work_order_state_waiting",
  "assign_work_order_assign_list",
  "assign_work_order_reassign_list",
];
beforeAll(async () => {
  server = await createServer(galleryConfig(0));
  await server.listen();
  browser = await launchChrome();
}, 90_000);
afterAll(async () => {
  await browser?.close();
  await server?.close();
});

test("renders the changed blueprint carriers in the calm light 390 look gallery", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  try {
    await page.goto(server.resolvedUrls!.local[0]! + "?c=FlowBlueprints&w=390&preset=calm&mode=light");
    await page.locator("[data-look-frame]").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    const directory = fileURLToPath(new URL("../shots/FlowBaseAlternatives/", import.meta.url));
    if (process.env.FLOW_EVIDENCE === "1") await mkdir(directory, { recursive: true });
    for (const id of frames) {
      const frame = page.locator('[data-look-frame="' + id + '"]');
      expect(await frame.count(), id).toBe(1);
      expect((await frame.boundingBox())!.width).toBe(390);
      if (process.env.FLOW_EVIDENCE === "1") await frame.screenshot({ path: directory + id + ".png" });
    }
    if (process.env.FLOW_EVIDENCE === "1") await writeFile(directory + "frames.json", JSON.stringify(frames));
    expect(errors).toEqual([]);
  } finally {
    await page.close();
  }
}, 90_000);

test("dispatches the pressed technician row and opens a history record", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  try {
    await page.goto(server.resolvedUrls!.local[0]! + "?flows=assign_work_order");
    const phone = page.locator("[data-flow-phone]");
    await phone.getByText("New work order", { exact: true }).click();
    await phone.getByText("Choose technician", { exact: true }).click();
    await page.getByLabel("Collection layout").selectOption({ label: "List" });
    await phone.getByText("Sam Rivera", { exact: true }).click();
    await page.locator('[data-flow-phone="assign"]').waitFor();
    await phone.getByTestId("assign/collection/r2/badge").getByText("Selected", { exact: true }).waitFor();
    await phone.getByText("Assign & dispatch", { exact: true }).click();
    await page.locator('[data-flow-phone="dispatched"]').waitFor();
    await phone.getByText("Sam Rivera", { exact: true }).waitFor();
    await page.goto(server.resolvedUrls!.local[0]! + "?flows=log_entry");
    await phone.getByText("Watered details", { exact: true }).click();
    await page.locator('[data-flow-phone="last_entry"]').waitFor();
    await phone.getByText("26 Nov 2026 · 08:40 GMT", { exact: true }).waitFor();
  } finally {
    await page.close();
  }
});

test("history drilldowns never expose refused or pending edits", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8_000);
  const phone = () => page.locator("[data-flow-phone]");
  const act = (label: string) => phone().getByText(label, { exact: true }).click();
  try {
    await page.goto(server.resolvedUrls!.local[0]! + "?flows=log_entry");
    await page.getByLabel("Sample path").selectOption("write_refused");
    await act("Log an entry");
    await phone().getByRole("textbox", { name: "Note (optional)" }).fill("Unaccepted note");
    for (const label of ["Save entry", "Check save", "View unchanged history", "Watered details"])
      await act(label);
    await phone().getByText("26 Nov 2026 · 08:40 GMT", { exact: true }).waitFor();
    expect(await phone().getByText("Unaccepted note").count()).toBe(0);
    await page.getByLabel("Sample path").selectOption("correction");
    await act("Edit last entry");
    await phone().getByRole("textbox", { name: "Note (optional)" }).fill("Pending correction");
    await act("Save correction");
    await phone().getByRole("button", { name: "Back", exact: true }).click();
    await phone().getByRole("button", { name: "Back", exact: true }).click();
    await act("Watered details");
    await phone().getByText("Soil dry at the surface", { exact: true }).waitFor();
    expect(await phone().getByText("Pending correction").count()).toBe(0);
    await page.getByRole("button", { name: "Start over" }).click();
    await act("Edit last entry");
    await phone().getByRole("textbox", { name: "Note (optional)" }).fill("Accepted correction");
    for (const label of ["Save correction", "Check save", "View history", "Watered details"])
      await act(label);
    await phone().getByText("Accepted correction", { exact: true }).waitFor();
  } finally {
    await page.close();
  }
});

test("a transfer needs a different technician selected first", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(8_000);
  const phone = () => page.locator("[data-flow-phone]");
  const act = (label: string) =>
    (label.startsWith("Switch to")
      ? page.getByRole("button", { name: label, exact: true })
      : phone().getByText(label, { exact: true })
    ).click();
  try {
    await page.goto(server.resolvedUrls!.local[0]! + "?flows=assign_work_order");
    await page.getByLabel("Sample path").selectOption("parts_hold");
    for (const label of [
      "Open work order",
      "Assign & dispatch",
      "Switch to technician sample",
      "Open work order",
      "Accept dispatch",
      "Start work",
      "Put on hold",
      "Save blocker",
      "Switch to dispatcher sample",
      "Reassign",
    ])
      await act(label);
    await page.getByLabel("Collection layout").selectOption({ label: "List" });
    expect(await phone().getByText("Transfer work", { exact: true }).count()).toBe(0);
    expect(await phone().getByTestId("reassign/collection/r1/root").getAttribute("role")).not.toBe("button");
    await act("Sam Rivera");
    await phone()
      .getByTestId("reassign/collection/r2/badge")
      .getByText("Selected", { exact: true })
      .waitFor();
    await phone().getByText("Transfer work", { exact: true }).waitFor();
    if (process.env.FLOW_EVIDENCE === "1")
      await phone().screenshot({
        path: fileURLToPath(
          new URL("../shots/FlowBaseAlternatives/reassign-after-selection.png", import.meta.url),
        ),
      });
    await act("Transfer work");
    await page.locator('[data-flow-phone="transferred"]').waitFor();
    await phone().getByText("Sam Rivera", { exact: true }).waitFor();
  } finally {
    await page.close();
  }
});
