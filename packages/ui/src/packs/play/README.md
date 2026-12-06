# packs/play

Pack `play`: Playing a game together: round scores, dice, a spinner, turns, host-led trivia and random teams.

Built in step U7 (drafts in U3), wave to be decided. Read `docs/catalog/packs/play.md` (every component, archetype and the worked example) and plan 4.4 first.

Files (exactly these, plus `index.ts` as the folder's door unless it is listed):
- `pack.ts`, `example.jsonl` (a worked example app as JSON Lines, every line validates)
- `model.ts`: record types and component placements
- `components/`: `ScoreSheet.tsx` `Dice.tsx` `Spinner.tsx` `Trivia.tsx` `TurnOrder.tsx` `TeamPicker.tsx`
- Wave 6 drafts: `LifeCounter.tsx` `PassReveal.tsx` `CardDeck.tsx` `BuzzerPad.tsx`.
- `archetypes/`: `game_night.ts` `score_round.ts` `trivia_round.ts`

Rules:
- Each component's purpose, pick, props with limits, parts, actions, states and tier are in the catalog plan.
- Ids are PascalCase and equal the file names, unique across core and packs. Follow the pack rules in `docs/catalog/packs/README.md`.
- Each component ships with two examples, its renderer in its own file, and a part in the worked example.
