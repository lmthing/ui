import type { FlowBlueprintId } from "@lmthing/ui/catalog";
import { bookSlot } from "./book-slot";
import { borrowReturn } from "./borrow-return";
import { findAndFilter } from "./find-and-filter";
import { logEntry } from "./log-entry";
import { recurringReminders } from "./recurring-reminders";
import { reportIssue } from "./report-issue";
import { requestApprove } from "./request-approve";
import type { FlowFixture } from "./frames";

export { fillCopy, framesFor, previewScreen, stateKey, type Alternatives, type PreviewData } from "./frames";
export const flowFixtures: Record<FlowBlueprintId, FlowFixture> = {
  book_slot: bookSlot,
  find_and_filter: findAndFilter,
  log_entry: logEntry,
  recurring_reminders: recurringReminders,
  borrow_return: borrowReturn,
  report_issue: reportIssue,
  request_approve: requestApprove,
};
