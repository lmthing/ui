## Done

- Kit `ScreenShell`: tokenized page, place and sheet chrome, addressed taps, accessible title focus, and the shared tab renderer in `packages/ui/src/kit/screen/ScreenShell.tsx`.
- Reserved the `shell` part namespace in `packages/ui/src/catalog/address/`, content ID stamping and screen validation.
- Removed shell chrome from Writer choices, schemas, core and pack recipes, and the site's live Writer in `packages/ui/src/catalog/`, `packages/ui/src/packs/`, and `apps/site/src/tryit/`. Updated `docs/catalog/` and the relevant design and implementation guidance.
- Added a linked gallery entry with page, place and sheet examples in both calm and paper, light and dark, in `apps/gallery/app/ScreenShellGallery.tsx`.
- Retired the standalone `Header` probe book and refreshed the current affected Writer recordings in `packages/ui/test/recordings/`.

## Checks

- `pnpm install --frozen-lockfile`: pass.
- `pnpm -r typecheck`: pass. Focused UI and site typecheck also passed after the test-only follow-ups.
- `pnpm rules`: pass, 71 non-blocking file/folder size warnings.
- `pnpm test`: fail. UI ran 16,814 tests, 16,795 passed, 19 failed before known-failure handling. First failure: `Error: No recording for HandoffReceipt on deepseek-flash`. Three deterministic fixture assertions were corrected and then passed in a focused run (51 tests). The focused probe replay still reports the two composition failures below and stale or failing recordings independently verified from `git show main:<path>`. The recursive run stopped before site tests.
- `pnpm --filter @lmthing/ui exec vitest run test/archetypes.test.ts`: 39 passed.
- `pnpm test:browser src/kit/screen/test/screen-shell.browser.test.ts src/kit/screen/test/navigation-shell.browser.test.ts`: 8 passed, 1 skipped (opt-in legacy screenshot capture). After the focus change, all 3 new shell browser tests passed again.
- Focused theme and pack tests: 129 passed, including all 48 combinations of 12 presets, two modes and two densities. Address namespace and Writer rule checks: 56 passed. Native device interaction was not run.
- Site Writer scope test: pass (1). The direct Node smoke attempt failed to load React Native syntax; the Vitest test replaced it. The unchanged site assembly test `snaps a near-miss enum value and says so` still fails (expected `primary`, got `danger`); `main` has the same assembly, test and Button enum.
- Recorded schema audit: checked 317 new or updated structured responses across 34 changed books; none offered a `Header` or `TabBar` Writer branch. [Full gate output](/home/lmthing/lmthing-space/app/agents/reports/ui-screen-shell-evidence/shell-final-checks.log).

## Probes

- DeepSeek Flash: 25/25 affected component probes passed, 39/39 core composition probes passed, and 245/247 pack compositions passed after the focused fixes. [All 311 per-probe statuses and actual replies](/home/lmthing/lmthing-space/app/agents/reports/ui-screen-shell-evidence/shell-probe-evidence.json).
- `home care/all`: 0/3. Replies still bind Chips to `CareSchedule` through `filter.list`, which only accepts `List`. `S.data_view: Filter must name a sibling List`.
- `kitchen recipes/browse`: 1/3. Replies mixed the All option with category views incompatible with the selected chip mode. `S.props: Bind every option to the same kind of data view`.
- No live calls were made to refresh unrelated standalone component or pack selection recordings. [Baseline verification from main's recordings](/home/lmthing/lmthing-space/app/agents/reports/ui-screen-shell-evidence/shell-baseline-probes.log).

## Review

- Visual round 1: the sheet body blended into the canvas and the grabber measured 1.39:1 contrast. Used the sheet surface throughout and a stronger theme token for the grabber. `(base)` `packages/ui/scripts/look/checks/marks.ts`: two overlaid diagnostic address labels overlap; the actual tap targets do not.
- Visual round 2: APPROVED. The panel stays distinct; grabber contrast measured 5.78:1.
- Code round 1: `shell` could collide with a content component ID, and shell hosts needed a title focus fallback. Reserved the ID in validation and stamping, and added and tested `titleFocusRef`.
- Code round 2: APPROVED.
- Last `pnpm look --component ScreenShell --widths 390 --preset calm --mode light`: `No issues.` [Screenshot](/home/lmthing/lmthing-space/app/agents/reports/ui-screen-shell-evidence/ScreenShell/390-light.png) · [Marked screenshot](/home/lmthing/lmthing-space/app/agents/reports/ui-screen-shell-evidence/ScreenShell/390-light-marks.png). The calm/light/390 `List` reference also reported `No issues`.

Final verdict: APPROVED

## Choices

- App spec, “Growing and grouping”: render chrome from screen and role data, not authored component lines. Existing internal `PhoneScreen` previews still use code-owned `Header` and `TabBar` for their pinned regions, navigation motion and focus. Neither is writable. A content `Sheet` overlay remains distinct from a screen whose `present` is `sheet`.
- UI plan, screen rules: budget two to nine non-overlay content components, excluding host chrome. This keeps short former three-component layouts valid without adding filler to replace the title. Kept meaningful instructions as Notes where the old subtitle carried necessary content.
- Net change: **−135 non-test source lines**, excluding docs and model recordings. The larger test-data diff preserves the actual prompts, schemas and replies used for replay.
- Outside scope, `apps/gallery/app/ScreenShellGallery.tsx`: adds the three gallery cases and drives their example taps.
- Outside scope, `apps/gallery/app/index.tsx`: routes `?c=ScreenShell` for the live gallery and `look`.
- Outside scope, `apps/gallery/app/overview/Overview.tsx`: links the shell gallery from the gallery home.
- Outside scope, `apps/site/src/tryit/scope.ts`: removes host-only IDs from the site's live Writer scope.
- Outside scope, `apps/site/src/tryit/prompt.ts`: replaces the directive to emit a `Header` with content-only guidance.
- Outside scope, `apps/site/src/tryit/scope.test.ts`: verifies both IDs are absent from the site's live choices, prompt and schema.

**Handoff to `apps/lmthing` and `@lmthing/preview`:** Import `ScreenShell` from `@lmthing/ui/kit`. Mount it inside a bounded phone frame under `KitProvider` with the host theme, language, part registry, environment, and interaction state. Pass `screen={screen.id}`, `title={screen.title}`, `present={screen.present ?? "page"}`, and `back={!isPlaceForActiveRole}`. Map the first two screen actions to `{ label, icon, address: "action/0" | "action/1" }`; keep their destinations in host state. On a place page, derive `tabs` from that role's places (`{ label, icon, goto: screenId, count? }`, up to five) and pass the current place index as `at`. Pass only content renderers as children, with the host's scroll container as needed. Do not synthesize `Header` or `TabBar` in those children.

`onTap(address, goto?)` is for host dispatch: `screen/shell/back` pops, `screen/shell/close` dismisses the presented sheet, `screen/shell/action/0` and `/1` look up the corresponding action, and tabs send `screen/shell/rN/root` plus their `goto`. The stage can use these same registered addresses when direct interaction is disabled. Reserve the component ID `shell`; use `titleFocusRef.current?.focus()` after arrival or when Back cannot restore the original trigger. The host still owns navigation, sheet presentation, dismiss gestures and modal focus containment.

## Plan gaps

- Give pack recipes a typed data-view contract that states which collections support filtering and which chip modes permit an All option; enforce it in the recipe schema rather than relying on another prompt instruction.
- Document the reserved shell address namespace and the host's title-focus fallback in the app/preview integration contract.

## Left out

- App and harness preview wiring is deferred to the orchestrator, as requested.
- Unrelated replay failures reproduced using `main`'s evidence: `HandoffReceipt` and `SwipeStack` choose recordings missing; booking `Progress`/`SlotAgenda`; books, commerce, invest, money and property `Amount`; data `Stats`; health `Progress`/`Cycle`; home, projects and team `Checklist`; inventory `Lease`; team `Approval`; events selection returns `["events","ticketing"]`. The baseline log has the exact failing test details.
- The two live pack compositions above still fail. Their data-view contract is deferred; no further prompt-only retries were made.

## Orchestrator

The orchestrator accepted `home care/all` and `kitchen recipes/browse` as known data-view contract failures. They do not block this task. No more prompt retries. The orchestrator will merge this branch with the harness redesign.
