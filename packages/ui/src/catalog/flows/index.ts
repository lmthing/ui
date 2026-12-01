import { bookSlot } from "./book_slot";
import { logEntry } from "./log_entry";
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
export const builtInFlowBlueprints = [requestApprove, bookSlot, reportIssue, logEntry] as const;
export type FlowBlueprintId = (typeof builtInFlowBlueprints)[number]["id"];
