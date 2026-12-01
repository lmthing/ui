import { bookSlot } from "./book_slot";
import { logEntry } from "./log_entry";
import { recurringReminders } from "./recurring_reminders";
import { borrowReturn } from "./borrow_return";
import { inviteAccept } from "./invite_accept";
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
  typeof inviteAccept,
  typeof logEntry,
];
export const builtInFlowBlueprints: BuiltInFlowBlueprints = [
  requestApprove,
  bookSlot,
  reportIssue,
  recurringReminders,
  borrowReturn,
  inviteAccept,
  logEntry,
];
export type FlowBlueprintId = (typeof builtInFlowBlueprints)[number]["id"];
