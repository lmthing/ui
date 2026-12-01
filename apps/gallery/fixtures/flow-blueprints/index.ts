import type { FlowBlueprintId } from "@lmthing/ui/catalog";
import { bookSlot } from "./book-slot";
import { recurringReminders } from "./recurring-reminders";
import { reportIssue } from "./report-issue";
import { requestApprove } from "./request-approve";
import { sendUpdate } from "./send-update";
import type { FlowFixture } from "./frames";

export { fillCopy, framesFor, previewScreen, stateKey, type Alternatives, type PreviewData } from "./frames";
export const flowFixtures: Record<FlowBlueprintId, FlowFixture> = {
  book_slot: bookSlot,
  recurring_reminders: recurringReminders,
  report_issue: reportIssue,
  request_approve: requestApprove,
  send_update: sendUpdate,
};
