/**
 * The kit names a trial part is given by its host (trial parts T4): the drawing tags, the theme hook and (T6) the
 * one contained-state hook, `useKitState`, nothing else. The phone (`apps/lmthing` `shell/trialModule.ts`), the
 * gallery's render and the purity check's allowed list (`scripts/purity/allowed.ts`, tested against this) all read this one rule, so a
 * part that passes the check never asks the phone for something it does not give.
 */
export const trialKitName = /^(Kit[A-Z]\w*|useKit|useKitState)$/u;

/** The host's kit scope for a trial part: only the names `trialKitName` admits, frozen. */
export function trialKitScope(kit: Readonly<Record<string, unknown>>) {
  return Object.freeze(Object.fromEntries(Object.entries(kit).filter(([name]) => trialKitName.test(name))));
}
