/**
 * The one place the trial build asks the purity check (trial parts plan, decision 4; task T2,
 * `scripts/purity/`). The check reads the part's source and returns findings; any finding fails
 * the build. Until T2 lands this returns `checked: false`, and the build refuses unless the
 * caller says `--unchecked` (a hand-written part in T1 only).
 */
export type PurityFinding = { line: number; rule: string; reason: string };
export type PurityResult = { checked: true; findings: readonly PurityFinding[] } | { checked: false };
type Check = (file: string, source: string) => readonly PurityFinding[] | Promise<readonly PurityFinding[]>;

export async function checkPurity(file: string, source: string): Promise<PurityResult> {
  const door = "../purity/index.ts";
  let check: Check | undefined;
  try {
    check = ((await import(/* @vite-ignore */ door)) as { checkPartSource?: Check }).checkPartSource;
  } catch {
    return { checked: false };
  }
  return check ? { checked: true, findings: await check(file, source) } : { checked: false };
}
