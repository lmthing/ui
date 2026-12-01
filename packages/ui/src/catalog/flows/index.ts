import { bookSlot } from "./book_slot";
import { borrowReturn } from "./borrow_return";
import { checkInQueue } from "./check_in_queue";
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
export const builtInFlowBlueprints = [
  requestApprove,
  bookSlot,
  reportIssue,
  recurringReminders,
  borrowReturn,
  checkInQueue,
] as const;
export type FlowBlueprintId = (typeof builtInFlowBlueprints)[number]["id"];
