import { bookSlot } from "./book_slot";
import { manageCollection } from "./manage_collection";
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
  type FlowScreenBlueprint,
  type FlowSlot,
  type FlowState,
} from "./blueprint";
export { flowDesignGuidance } from "./screens";
export const builtInFlowBlueprints = [
  requestApprove,
  bookSlot,
  reportIssue,
  manageCollection,
  recurringReminders,
] as const;
export type FlowBlueprintId = (typeof builtInFlowBlueprints)[number]["id"];
