# packs/media

Pack `media`: Reading, listening and watching a library.

Built in step U7 (drafts in U3), wave 4 of the catalog plan. Read `docs/catalog/packs/media.md` (every component, archetype and the worked example) and plan 4.4 first.

Files (exactly these, plus `index.ts` as the folder's door unless it is listed):
- `pack.ts`, `example.jsonl` (a worked example app as JSON Lines, every line validates)
- `model.ts`: record types, jobs and component placements
- `components/`: `Library.tsx` `Collection.tsx` `Playlist.tsx` `ChapterList.tsx` `MiniPlayer.tsx` `Highlights.tsx` `Transcript.tsx` `AudioMatch.tsx`
- The worked example and archetypes also use core `Article` (no pack-owned export).
- `archetypes/`: `library.ts` `collection.ts` `reader.ts`
- `audio-match-data.ts` defines the recognition snapshot. The host handles `audioMatch.start` and `audioMatch.stop`, publishing `audioRecognition` records keyed by component instance.

Rules:
- Each component's purpose, pick, props with limits, parts, actions, states and tier are in the catalog plan.
- Ids are PascalCase and equal the file names, unique across core and packs. Follow the pack rules in `docs/catalog/packs/README.md`.
- Each component ships with two examples, its renderer in its own file, and a part in the worked example.
