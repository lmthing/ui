// pnpm trial:pick --id <CatalogId> --pack <pack> --out <json>
// The pick probe before a promotion with no person (trial parts T8): replays the pack's probes from the recording
// that `llm:check --pack` made (no model call) and keeps the promoted component's choose probes: the person's words
// must choose it, the near miss must not. Each probe is sampled and decided by the repo's majority rule
// (`llm.config.ts`). Writes `{ id, pack, model, ok, results }` and exits 1 when a probe fails or none exists.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type { PackId } from "@lmthing/ui/catalog";
import { loadPackProbes, probeModels, replayCall } from "../llm";

function arg(name: string) {
  const index = process.argv.indexOf(name);
  const value = index >= 0 ? process.argv[index + 1] : undefined;
  if (!value || value.startsWith("--")) throw new Error(`${name} is required.`);
  return value;
}

const id = arg("--id");
const pack = arg("--pack");
const out = resolve(arg("--out"));
const model = probeModels.find(({ required }) => required)!;
const { packProbes } = await loadPackProbes();
const { results } = await packProbes(pack as PackId, replayCall(`pack/${pack}`, model.id), model.samples);
const chosen = results
  .filter((r) => r.component === id && r.probe.kind === "choose")
  .map((r) => {
    const probe = r.probe as { need: string; expect: string };
    return { need: probe.need, expect: probe.expect, status: r.status, score: r.score ?? "", detail: r.detail };
  });
const ok =
  chosen.some((r) => r.expect === id) &&
  chosen.some((r) => r.expect !== id) &&
  chosen.every(({ status }) => status === "pass");
await mkdir(dirname(out), { recursive: true });
await writeFile(out, `${JSON.stringify({ id, pack, model: model.id, ok, results: chosen }, null, 2)}\n`);
for (const r of chosen) console.log(`${r.status.toUpperCase().padEnd(7)} ${r.score.padEnd(4)} ${id} choose: ${r.need} -> ${r.expect}`);
process.exit(ok ? 0 : 1);
