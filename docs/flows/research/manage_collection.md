# Manage a collection

## Job and roles

An **owner** keeps a set of items they can find and reopen: narrow the view, open a detail, create or
save an item, and edit the part they own. Owner is a role slot, not an account type: it can be the
plant owner in Ledge or the member browsing Shelf. Browsing does not transfer custody, book a time,
schedule care, or log an occurrence. A source catalog, when present, is data, not a second actor.

Covers jobs: Ledge `plant_owner/track_plants`; Shelf `member/browse_tools`.

## References

| Shipped app       | Public source                                                                                       | Observation                                                                                                                                                                                                                                      |
| ----------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Planta            | [Moving a plant][planta-move], [Changing plant type][planta-type]                                   | Plants have their own profiles inside the collection. Site and species are attached to that profile and can be changed without replacing the plant.                                                                                              |
| Letterboxd        | [Welcome][lb-guide], [Lists and Watchlist][lb-save], [Help center][lb-filter]                       | Posters are browse targets. An existing film can be saved from the film or its poster menu; the resulting watchlist membership is distinct from the film. Watchlist filters are available above the posters on web or in a separate iOS control. |
| Notion            | [Database basics][notion], [Views and filters][notion-views], [Gallery walkthrough][notion-gallery] | The same records can be shown as rows or image cards. Item detail opens with properties before the body. A view can filter by those properties; editing depends on access.                                                                       |
| Platform guidance | [Apple HIG: Feedback][hig], [Material 3: Dialogs][material]                                         | Put ordinary feedback near its object. Use a focused decision only when someone must act on a consequence.                                                                                                                                       |

## Common flow: owner

The order below is our synthesis, not a claim that the apps have the same screens or copy.

| Screen                            | Top to bottom                                                                                       | Primary action → next                                                                  | Evidence                                                                                        |
| --------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Browse                            | Collection name, scope, item rows or grid, add/filter controls                                      | Open an item → detail; Add → form or source picker                                     | [Planta collection][planta-move], [Letterboxd posters][lb-filter], [Notion views][notion-views] |
| Filter                            | Filter heading, valid criteria, apply or clear                                                      | Show results → same collection in the new scope, or zero results                       | [Letterboxd filtered watchlist][lb-filter], [Notion property filters][notion-views]             |
| Add                               | Item-type heading, destination scope when it affects placement, required field(s), save             | Save → pending until accepted                                                          | [Notion page creation][notion], [Planta sites][planta-move], [HIG feedback][hig]                |
| Source picker and detail (option) | Source scope, candidate rows with identifying facts; then candidate name, source facts, destination | Open candidate → inspect; Add to collection → save only this membership                | [Letterboxd film and watchlist][lb-guide], [Membership versus curated lists][lb-save]           |
| Detail                            | Stable name, identifying properties, edit when permitted                                            | Edit → prefilled form for this record                                                  | [Planta profile settings][planta-type], [Notion properties][notion]                             |
| Edit                              | Current item identity, values to edit, save                                                         | Save → pending; Back leaves the last saved record intact                               | [Planta changing site][planta-move], [Notion property editing][notion], [HIG feedback][hig]     |
| Confirm                           | Accepted outcome, same named item and changed destination or facts, return control                  | Back to collection → prior scope, with the settled result included if it still matches | [HIG feedback][hig], [Notion filter criteria][notion-views]                                     |

## Owner states

These are recommended treatments. Where a reference describes the underlying behavior rather than
showing a particular error or loading screen, the treatment below is our own.

| State   | What the owner sees and can do                                                                                                                                    | Evidence                                                                                         |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Empty   | First use offers Add. A scope that finds no items names that scope and offers a way to change it, including All, without implying there are no saved items.       | [Notion view filters][notion-views], [HIG feedback][hig]                                         |
| Waiting | Keep the item name and say that saving is not done. A status check is not another save. Do not show success during a read or write.                               | [HIG feedback][hig]                                                                              |
| Error   | Name what failed, keep the draft and last saved value separate, and take the owner back to the same input.                                                        | [HIG feedback][hig]                                                                              |
| Refusal | No write access, or the same source item is already saved. Say what prevented the change and offer a route out. Do not imply retry can create another membership. | [Notion permissions][notion], [Letterboxd watchlist membership][lb-save], [Material 3][material] |
| Success | Name the saved item and where it was saved; return to the same collection without reopening a submitted form.                                                     | [HIG feedback][hig], [Planta site assignment][planta-move]                                       |

## Where apps differ and why

- **SLOT `browse.collection`**: [Notion][notion-gallery] and [Letterboxd][lb-filter] exploit imagery when recognition drives the choice. Use a grid when each visible record has a useful thumbnail; use rows when labels and properties carry the decision. This does not change membership or item identity.
- **SLOT `filter.collection`**: [Letterboxd][lb-filter] puts quick filters next to posters on web and uses a separate filter screen on iOS. [Notion][notion-views] exposes property names and criteria; its [Select property][notion-select] chooses one value from a user-defined list. Keep Chips/Choice for 2–7 short options within their schema limits. Use selectable List rows for one to many items, or long labels: a row press selects one scope, only that row says “Selected,” and Show results applies it. This singleton adaptation is our synthesis, not a claim that Notion requires a separate apply screen.
- **OPTION `link_existing`**: [Letterboxd][lb-save] adds a reference to a film without owning the film's source fields. [Notion][notion] creates editable records directly. Use a source picker and candidate detail in place of the create form only if the separate catalog has stable IDs. The candidate detail adapts Letterboxd's film-page route, not an extra review it forces.

### Slot mapping

Only the axes needed for a treatment are constrained. The shared values for `emphasis`, `aspect`,
`detail`, `media`, `figures`, `labels`, `arrange`, `group`, `overflow`, `lead`, `trail`, `tone` and
`mark` are defined in [UI plan 4.2a](../../implementation-plan.md#42a-shared-variant-axes).

| Slot                                | Catalog member and allowed values                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Browse / source picker `collection` | `List`: `arrange.rows` for scannable fact pairs or `arrange.grid` for images; `lead.icon`, `lead.none` or `lead.thumb`; `detail.full`, `trail.chevron`. [Notion][notion-views], [Letterboxd][lb-filter], [Planta][planta-move]                                                                                                                                                                                                                                        |
| Filter `collection`                 | `Chips`: `lead.none` for short names (2–6). `Choice`: `detail.full` for short options with supporting text (2–5). `List`: `arrange.rows`, `detail.full`, `lead.none`, `trail.none` for one to many selectable scopes or long labels (1–6 per bound page, title up to 28 characters). Selection uses the existing row press and one Selected badge, never independent toggles. [Letterboxd][lb-filter], [Notion filters][notion-views], [Notion Select][notion-select] |
| Detail `facts` / edit `collection`  | `KeyValue`: `arrange.rows` for labelled values. `Field`: default labelled input for an editable property. [Notion][notion]                                                                                                                                                                                                                                                                                                                                            |
| Actions and state feedback          | `Actions`: `arrange.grid` for collection shortcuts; `Button` for one next action; `Empty` for zero items, `Note` for pending/refusal (`tone.neutral` for refusal), `Banner` with `tone.bad` for recoverable errors, `Success` with `detail.full` for the saved object. [Notion][notion-views], [HIG][hig]                                                                                                                                                             |

## Motion

No role hand-off, so no hand-off signature. Open item detail or move from save to pending with a cut
that keeps the item's name legible. Let `Success` draw the kit's existing confirmation check only
after the save settles. Reduced motion shows the completed check immediately. No explicit catalog
signature is needed, and the outcome remains readable from the first confirmation frame. [HIG feedback][hig]

## Copy patterns and edge cases

- Name the job and object: `{collection}`, `Add {item_kind}`, `Edit {item_kind}`, `{item_label} saved`.
  Pair success with `{item}` and its destination, not a bare “Done.” [HIG feedback][hig]
- Retain scope when opening an item or editing it. If the edited property no longer matches, don't
  silently clear the filter to keep that item visible. If a group has no matches, take the owner back
  to the filter without discarding the choice. [Notion views][notion-views]
- Repeated labels do not identify the same record. Use its ID and distinguishing facts, such as room
  or type. Prevent repeats by source ID only when adding a source membership. [Planta profiles][planta-type],
  [Letterboxd Watchlist][lb-save]
- Back from the form leaves the original intact; rejected input restores the draft, not stale
  default values. If Save is already pending, refresh its status rather than writing again. [HIG feedback][hig]
- No missing component: linked rows, labelled options and detail facts have existing contracts.
  A poster grid is a different treatment of `List`, not a new behavior that needs a new component.

[planta-move]: https://support.getplanta.com/how-do-i-move-a-plant-to-a-different-site/
[planta-type]: https://support.getplanta.com/how-do-i-change-the-type-of-one-of-my-plants/
[lb-guide]: https://letterboxd.com/welcome/
[lb-save]: https://support.letterboxd.com/hc/en-us/articles/15179261056143-What-s-the-difference-between-my-lists-and-my-watchlist
[lb-filter]: https://letterboxd.com/faq/
[notion]: https://www.notion.com/help/intro-to-databases
[notion-views]: https://www.notion.com/help/views-filters-and-sorts
[notion-select]: https://www.notion.com/help/database-properties
[notion-gallery]: https://www.notion.com/help/guides/gallery-view-databases
[hig]: https://developer.apple.com/design/human-interface-guidelines/feedback
[material]: https://m3.material.io/components/dialogs/guidelines
