import type { FlowBlueprintId } from "@lmthing/ui/catalog";
import { bookSlot } from "./book-slot";
import { logEntry } from "./log-entry";
import { recurringReminders } from "./recurring-reminders";
import { borrowReturn } from "./borrow-return";
import { reportIssue } from "./report-issue";
import { requestApprove } from "./request-approve";
import { sendUpdate } from "./send-update";
import type { FlowFixture } from "./frames";

export { fillCopy, framesFor, previewScreen, stateKey, type Alternatives, type PreviewData } from "./frames";
export const flowFixtures: Record<FlowBlueprintId, FlowFixture> = {
  book_slot: bookSlot,
  log_entry: logEntry,
  recurring_reminders: recurringReminders,
  borrow_return: borrowReturn,
  report_issue: reportIssue,
  request_approve: requestApprove,
  send_update: sendUpdate,
};
