# scripts

Node-only build, browser and model-check commands.
- `build/`: entries, themes, bundles and Vitest.
- `look/`: screenshots, browser checks and gallery configuration.
- `llm/`: model probes, recordings and composition casts.
- `rules/`: the code-rule check (`pnpm rules`), part of `pnpm check`.
- `trial/`: builds one trial part to data, prompt and module with its hash (`pnpm trial:build`), checks a written
  part for the fast lane (`pnpm trial:check`) and writes the coding model's guide (`pnpm trial:guide`).
- `purity/`: the looks-only check for trial parts (`pnpm purity <Part.tsx>`).

`index.ts` preserves shared imports. Root CLI wrappers preserve external command paths.
