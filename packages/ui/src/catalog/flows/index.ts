import { bookSlot } from "./book_slot";
import { manageCollection } from "./manage_collection";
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
export const builtInFlowBlueprints = [requestApprove, bookSlot, reportIssue, manageCollection] as const;
export type FlowBlueprintId = (typeof builtInFlowBlueprints)[number]["id"];
