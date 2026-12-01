export const flowWords = {
  title: "Flow blueprints",
  intro: "Play a sample job, or inspect its screens, states and layout alternatives.",
  all: "All flow blueprints",
  gallery: "Back to gallery",
  missing: "This blueprint is not in the catalog.",
  simulation: "Sample only. Nothing is sent or booked.",
  readOnly: "Read-only preview.",
  inspect: "Inspect a screen",
  stepGroup: "Steps",
  stateGroup: "States",
  play: "Play sample",
  restart: "Start over",
  settled: "Sample settled",
  switchRole: (role: string) => `Switch to ${role} sample`,
  option: "Sample path",
  defaultOption: "Standard",
  layout: "Layout",
  states: { empty: "Empty", waiting: "Waiting", error: "Error", refusal: "Refusal", success: "Success" },
} as const;

export function readableId(id: string) {
  return id.charAt(0).toUpperCase() + id.slice(1).replaceAll("_", " ");
}
