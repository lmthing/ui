import { bookSlot } from "./book_slot";
import { logEntry } from "./log_entry";
import { recurringReminders } from "./recurring_reminders";
import { borrowReturn } from "./borrow_return";
import { reportIssue } from "./report_issue";
import { requestApprove } from "./request_approve";
import { sendUpdate } from "./send_update";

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
  typeof sendUpdate,
];
export const builtInFlowBlueprints: BuiltInFlowBlueprints = [
  requestApprove,
  bookSlot,
  reportIssue,
  recurringReminders,
  borrowReturn,
  logEntry,
  sendUpdate,
];
export type FlowBlueprintId = (typeof builtInFlowBlueprints)[number]["id"];
