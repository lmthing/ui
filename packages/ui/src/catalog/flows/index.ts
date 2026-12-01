import { bookSlot } from "./book_slot";
import { recurringReminders } from "./recurring_reminders";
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
  sendUpdate,
] as const;
export type FlowBlueprintId = (typeof builtInFlowBlueprints)[number]["id"];
