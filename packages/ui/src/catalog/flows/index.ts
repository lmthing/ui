import type { FlowBlueprint } from "./blueprint";
import { bookSlot } from "./book_slot";
import { borrowReturn } from "./borrow_return";
import { checkInQueue } from "./check_in_queue";
import { manageCollection } from "./manage_collection";
import { logEntry } from "./log_entry";
import { recurringReminders } from "./recurring_reminders";
import { orderTrack } from "./order_track";
import { payReceipt } from "./pay_receipt";
import { inviteAccept } from "./invite_accept";
import { findAndFilter } from "./find_and_filter";
import { reportIssue } from "./report_issue";
import { requestApprove } from "./request_approve";
import { sendUpdate } from "./send_update";
import { assignWorkOrder } from "./assign_work_order";
import { messageReply } from "./message_reply";
import { reviewRate } from "./review_rate";

export {
  flowBlueprintRegistryOf,
  flowBlueprintSchema,
  flowSlotFamilies,
  flowSlots,
  flowStates,
  type FlowAlternative,
  type FlowBlueprint,
  type FlowBlueprintRegistry,
  type FlowScreenBlueprint,
  type FlowSlot,
  type FlowState,
} from "./blueprint";
export { flowDesignGuidance } from "./screens";
export type FlowBlueprintId =
  | (typeof requestApprove)["id"]
  | (typeof bookSlot)["id"]
  | (typeof reportIssue)["id"]
  | (typeof manageCollection)["id"]
  | (typeof recurringReminders)["id"]
  | (typeof borrowReturn)["id"]
  | (typeof orderTrack)["id"]
  | (typeof inviteAccept)["id"]
  | (typeof logEntry)["id"]
  | (typeof checkInQueue)["id"]
  | (typeof sendUpdate)["id"]
  | (typeof payReceipt)["id"]
  | (typeof findAndFilter)["id"]
  | (typeof assignWorkOrder)["id"]
  | (typeof messageReply)["id"]
  | (typeof reviewRate)["id"];
export type BuiltInFlowBlueprints = readonly FlowBlueprint<FlowBlueprintId>[];
export const builtInFlowBlueprints: BuiltInFlowBlueprints = [
  requestApprove,
  bookSlot,
  reportIssue,
  manageCollection,
  recurringReminders,
  borrowReturn,
  orderTrack,
  inviteAccept,
  logEntry,
  checkInQueue,
  sendUpdate,
  payReceipt,
  findAndFilter,
  assignWorkOrder,
  messageReply,
  reviewRate,
];
