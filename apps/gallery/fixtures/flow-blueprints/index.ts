import type { FlowBlueprintId } from "@lmthing/ui/catalog";
import { bookSlot } from "./book-slot";
import { borrowReturn } from "./borrow-return";
import { checkInQueue } from "./check-in-queue";
import { manageCollection } from "./manage-collection";
import { logEntry } from "./log-entry";
import { recurringReminders } from "./recurring-reminders";
import { orderTrack } from "./order-track";
import { payReceipt } from "./pay-receipt";
import { inviteAccept } from "./invite-accept";
import { findAndFilter } from "./find-and-filter";
import { reportIssue } from "./report-issue";
import { requestApprove } from "./request-approve";
import { sendUpdate } from "./send-update";
import { assignWorkOrder } from "./assign-work-order";
import { messageReply } from "./message-reply";
import { reviewRate } from "./review-rate";
import type { FlowFixture } from "./frames";

export {
  fillCopy,
  framesFor,
  previewScreen,
  previewSlotProps,
  stateKey,
  type Alternatives,
  type PreviewData,
} from "./frames";
export const flowFixtures: Record<FlowBlueprintId, FlowFixture> = {
  assign_work_order: assignWorkOrder,
  book_slot: bookSlot,
  borrow_return: borrowReturn,
  check_in_queue: checkInQueue,
  manage_collection: manageCollection,
  message_reply: messageReply,
  pay_receipt: payReceipt,
  find_and_filter: findAndFilter,
  log_entry: logEntry,
  recurring_reminders: recurringReminders,
  order_track: orderTrack,
  invite_accept: inviteAccept,
  report_issue: reportIssue,
  request_approve: requestApprove,
  send_update: sendUpdate,
  review_rate: reviewRate,
};
