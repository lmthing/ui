import { bookSlot } from "./book_slot";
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
  inviteAccept,
] as const;
export type FlowBlueprintId = (typeof builtInFlowBlueprints)[number]["id"];
