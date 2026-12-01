import { bookSlot } from "./book_slot";
import { manageCollection } from "./manage_collection";
import { logEntry } from "./log_entry";
import { recurringReminders } from "./recurring_reminders";
import { borrowReturn } from "./borrow_return";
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
  typeof manageCollection,
  typeof recurringReminders,
  typeof borrowReturn,
  typeof logEntry,
];
export const builtInFlowBlueprints: BuiltInFlowBlueprints = [
  requestApprove,
  bookSlot,
  reportIssue,
  manageCollection,
  recurringReminders,
  borrowReturn,
  logEntry,
];
export type FlowBlueprintId = (typeof builtInFlowBlueprints)[number]["id"];
