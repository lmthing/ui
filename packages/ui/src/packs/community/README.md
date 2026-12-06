# packs/community

Pack `community`: A club, association or neighbourhood group run by its members: dues, notices, votes, sign-ups, minutes.

Built in step U5 (drafts in U3), wave to be decided. Read `docs/catalog/packs/community.md` (every component, archetype and the worked example) and plan 4.4 first.

Files (exactly these, plus `index.ts` as the folder's door unless it is listed):
- `pack.ts`, `example.jsonl` (a worked example app as JSON Lines, every line validates)
- `model.ts` (club membership, dues, minutes, moderation cases and their placements)
- `components/`: `Members.tsx` `Dues.tsx` `Vote.tsx` `SignUpSheet.tsx` `Minutes.tsx` `ModQueue.tsx`
- `archetypes/`: `noticeboard.ts` `meeting.ts` `membership.ts`

Rules:
- Each component's purpose, pick, props with limits, parts, actions, states and tier are in the catalog plan.
- Ids are PascalCase and equal the file names, unique across core and packs. Follow the pack rules in `docs/catalog/packs/README.md`.
- Each component ships with two examples, its renderer in its own file, and a part in the worked example.
