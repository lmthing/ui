import type { FlowBlueprint } from "./blueprint";
import { bookSlot } from "./book_slot";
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
export type FlowBlueprintId =
  | (typeof requestApprove)["id"]
  | (typeof bookSlot)["id"]
  | (typeof reportIssue)["id"]
  | (typeof recurringReminders)["id"]
  | (typeof borrowReturn)["id"]
  | (typeof logEntry)["id"];
export type BuiltInFlowBlueprints = readonly FlowBlueprint<FlowBlueprintId>[];
export const builtInFlowBlueprints: BuiltInFlowBlueprints = [
  requestApprove,
  bookSlot,
  reportIssue,
  recurringReminders,
  borrowReturn,
  logEntry,
];
