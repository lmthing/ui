import { checkPart } from "../purity";

/**
 * The one place the trial build asks the purity check (trial parts plan, decision 4; T2,
 * `scripts/purity`). It reads the exact source and prompt the build then splits, bundles and
 * hashes; any finding fails the build.
 */
export type PurityFinding = { line: number; rule: string; reason: string };
export type PurityCheck = (file: string, source: string, prompt: string) => readonly PurityFinding[];

export const checkPurity: PurityCheck = (file, source, prompt) => checkPart({ file, source, prompt });
