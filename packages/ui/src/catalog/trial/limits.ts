/** Bounds on one built trial part (trial parts plan, decision 3). */
export const trialLimits = {
  /** One line of model-facing text (purpose, pick, a write hint, the real path). */
  lineChars: 400,
  writeHints: 8,
  parts: 16,
  examples: 8,
  /** The prompt Markdown file as read. */
  promptChars: 4_000,
  /** The built browser module. Larger means it bundled something it should not. */
  moduleChars: 64_000,
  /** The props JSON Schema, serialized. */
  propsChars: 16_000,
  /** Trial parts one app may name at once. */
  perApp: 3,
} as const;
