import { bookSlot } from "./book_slot";
import { borrowReturn } from "./borrow_return";
import { logEntry } from "./log_entry";
import { payReceipt } from "./pay_receipt";
import { recurringReminders } from "./recurring_reminders";
import { reportIssue } from "./report_issue";
import { requestApprove } from "./request_approve";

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
export type BuiltInFlowBlueprints = readonly [
  typeof requestApprove,
  typeof bookSlot,
  typeof reportIssue,
  typeof recurringReminders,
  typeof borrowReturn,
  typeof logEntry,
  typeof payReceipt,
];
export const builtInFlowBlueprints: BuiltInFlowBlueprints = [
  requestApprove,
  bookSlot,
  reportIssue,
  recurringReminders,
  borrowReturn,
  logEntry,
  payReceipt,
];
export type FlowBlueprintId = (typeof builtInFlowBlueprints)[number]["id"];
