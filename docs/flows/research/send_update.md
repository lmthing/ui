# Send and read an update

## Job and roles

The sender shares a recap about work already underway or finished. The reader needs to find out what happened and may revisit it, but doesn't have to respond. Publishing an update is different from recording a private observation, asking for a decision, or reporting a problem for resolution.

Covers jobs: Trot `walker/send_report`, `owner/view_updates`; customer delivery recaps and team job status updates when the recipient only needs to read.

## References

| Shipped app | Public source | What the source establishes |
| --- | --- | --- |
| Rover | [Sending and finding a Rover Card][rover], [past walk maps][route], [submission troubleshooting][rover-error] | The caregiver stops a service, reviews captured facts and an optional note, then shares a card that the client can reopen. |
| Brightwheel | [Preparing and sending Daily Reports][daily], [guardian activity feed][feed], [digest subscription and missing reports][subscription] | Staff can share a recap for a date. Guardians have a feed; opted-in guardians also get a digest on checkout when there are eligible activities. |
| Jobber | [Notes and attachments][jobber] | A teammate can save a note against a job or visit and notify another eligible teammate with a mention. The reader opens it from their mentions feed or the work record. These are internal notes, not customer messages. |
| Apple HIG (guidance, not an app reference) | [Feedback][hig] | Put feedback near the action it describes. Use explicit language when an operation doesn't finish. |

## Common flow per role

This is the synthesized screen order, not a claim about exact placement in each app.

| Role / screen | Top to bottom | Primary action | What happens next |
| --- | --- | --- | --- |
| Sender / activity | Subject, time, and the assigned or eligible audience; recap entry point. [Rover][rover] starts from the service, [Brightwheel][daily] from a student and date, [Jobber][jobber] from a work record. | Continue | Open the draft, or show the automatic digest's trigger and eligibility. |
| Sender / draft | Name the audience; show the settled activity context and a labelled note field. [Rover][rover] combines service data with an optional note; [Jobber][jobber] allows free text against known work. | Review update | Show the note and facts together before publishing. |
| Sender / review | Recap title, what will be seen, recipient, activity time and stable reference. [Rover][rover] lets the sender check the card; [Brightwheel][daily] surfaces the report before routing it. | Share with the named reader | After persistence and audience access are confirmed, show availability. On failure retain the same draft. |
| Sender / completion digest | Keep the activity, time and audience in view. Explain when the recap will share and what data qualifies. [Brightwheel][daily] sends already-shareable entries on checkout for opted-in recipients. | Record completion, if this role performs it | Publish on the completion event, with no separate send. Otherwise wait. |
| Sender / confirmation | Name the reader who can find the updated activity and show its durable reference. [Rover][rover] and [Jobber][jobber] both keep the saved result findable; [HIG][hig] supports explicit outcome feedback. | None required | The reader can now find the record. This does not mean they opened it. |
| Reader / updates | Subject or work scope, then date-ordered entries with who and when, or one rich preview. [Rover][rover] exposes the card from messages and service history; [Brightwheel][feed] has a feed; [Jobber][jobber] links mentions to work records. | Open the recap | A notification may lead to the same record, but the feed is still usable without one. |
| Reader / recap | Activity, time, sender and the shared note, with named facts and a stable reference. [Rover][route] includes service events and, when available, a recorded route; [Jobber][jobber] keeps the note and attachments on its work record. | None required | Go back to the same list, or reopen the recap later. Reading is not an approval or a reply. |

## States per role

The public docs don't all expose state screens. Wording and recovery below are preset recommendations, with the observations that motivate them.

| State | Sender | Reader |
| --- | --- | --- |
| Empty | No eligible activity or shareable entries, so don't offer to share. [Brightwheel][daily] skips the digest if there's nothing eligible. | Explain that no update has been shared in this scope. An empty feed is not proof that no work took place. Staff-only entries may exist in [Brightwheel][subscription]. |
| Waiting | State the actual missing trigger or publishing status. Don't show the confirmation while the digest awaits completion. [Brightwheel][subscription] requires checkout. | Only mention a specific pending update if its activity is already visible to this reader. Otherwise keep the empty state or existing updates; don't surface unseen drafts. [Brightwheel][feed] exposes only the reader's eligible activity. |
| Error | Show the retained draft and go back to its review. Don't claim publication or create a second record on retry. [Rover][rover-error] documents photo and card submission failures; recovery copy follows [HIG][hig]. | If a known update temporarily fails to load, offer to reload it. Don't label a load failure as an empty feed or a permanent denial. This is a recovery recommendation from [HIG][hig], not an observed product screen. |
| Refusal | If the audience isn't eligible, say sharing is blocked, not still pending. [Jobber][jobber] won't let staff mention someone without access to the work item. | A stale or unauthorized link gets an access-neutral explanation without exposing any private title, author, or contents. [Jobber][jobber] limits access to work records; [Brightwheel][feed] gates the feed by contact role. |
| Success | Name who can find the recap and show its reference. Don't claim the notification was read. [Rover][rover] preserves the card in messages and past cards. | Show the committed recap and an ordinary way back. [Rover][rover] and [Jobber][jobber] let readers reopen it. |

## Differences and why

| Classification | Observation and implication |
| --- | --- |
| SLOT · `collection` on the reader's updates | [Brightwheel][feed] favors scanning dated activity, while [Rover][rover] and [Jobber][jobber] show a card tied to one service or note. Use rows when chronology matters and a card when one recap deserves the space. |
| SLOT · `summary` and `facts` on review or reading | [Rover][rover] starts with captured service facts and an optional note; [Jobber][jobber] foregrounds the written note with work context. Use a short narrative for what happened and named rows for comparable facts. Never invent duration, route or delivery details. |
| SLOT · media within the `collection` card | [Brightwheel][feed] and [Rover][rover] use photos when they help show what happened. [Jobber][jobber] can use a text-only note. Choose a cover only with a shareable photo; keep the same title, time and summary. |
| OPTION · `completion_digest` | Manual sending suits [Rover][rover]'s one reviewed service update and [Brightwheel][daily]'s ad hoc report. The automatic [Brightwheel][subscription] digest is a behavior change: a settled checkout publishes eligible entries to subscribed readers without a staff send. It is not a recurring reminder. |

## Slot alternatives and shared axes

Values below are restrictions on the existing [13 shared axes][axes], not new variants. Unlisted axes keep the component defaults.

| Slot | Component and allowed values | When |
| --- | --- | --- |
| `header` | `Header`, defaults | Name the activity, update or current state; state titles shouldn't be the same as success copy. |
| `summary` / `facts` | `Note`: `tone=neutral`, `media=none`; `KeyValue`: `arrange=rows` | Put one short narrative beside named facts. Keep roles, time and reference as facts rather than inside a long paragraph. [Rover][rover], [Jobber][jobber] |
| `collection` | `Field`, defaults | One short labelled draft note; state if it's optional. [Rover][rover], [Jobber][jobber] |
| `collection` | `List`: `arrange=rows`, `lead=none`, `trail=chevron`; `Card`: `media=none/cover`, `detail=full` | Scan dates or spotlight one shareable recap. Both lead to the same detail; `cover` requires an eligible photo. [Rover][rover], [Brightwheel][feed], [Jobber][jobber] |
| `actions` | `Button`, defaults | One next action from the sender. The reader doesn't have to mark anything done. [Rover][rover] |
| `highlight` | `Empty`, defaults; `Success`: `detail=full` | Explain zero shared results or confirm a settled share with its reference. The publication confirmation means available to the audience, not read. [Brightwheel][subscription], [Rover][rover], [HIG][hig] |
| `context` | `Banner`: `tone=bad`; `Note`: `tone=neutral` with `media=none` on reader refusal | Show recoverable error beside the saved draft. Use neutral text for access denial instead of a retry. [Rover][rover-error], [Jobber][jobber], [HIG][hig] |

No new component qualifies. A recap card, dated feed and separate facts or receipt use existing components. A recorded walk route is useful in [Rover][route] but isn't established as a shared missing element by these sources.

## Motion

Use the existing cut for both the committed confirmation and the reader hand-off. The button's immediate press feedback and the update's persistent title and reference carry the change. Use no signature: `record_arrive` belongs to recipient acknowledgement, not publication or opening a recap. Pending, failure, denial and reopening also stay still. Reduced motion keeps the same result and uses non-spatial press feedback. This follows the [HIG feedback guidance][hig] without copying a reference app’s animation.

## Copy patterns

- Review: “Review {update}”; action: “Share with {reader}”. Name the audience before committing.
- Empty: “No updates have been shared here yet.” Waiting: name the event, eligibility and audience.
- Retry: “Update not shared”; say what was retained and give a way back to the draft.
- Refusal: “Sharing not allowed” for the sender; “Update unavailable” for a reader without access.
- Success: “{reader} can find this recap in {subject}’s updates.” Only use “read” for a real observed open, which this preset does not require. These patterns follow [HIG feedback][hig].

## Edge cases

- A route is not live just because it is attached; label it as historical, and omit it when nothing was recorded. [Rover][route]
- The note can be blank if the recap already carries meaningful facts. An interrupted upload must not expose a partial update as successful. [Rover][rover], [Rover troubleshooting][rover-error]
- A missing checkout, no eligible events, or no opt-in means no automated share. Stale drafts and staff-only events stay private. [Brightwheel][daily], [Brightwheel][subscription]
- Recheck recipient and record access at publication and on open. If a linked note is removed or its permissions change, don't fall back to exposing it through another entry point. [Jobber][jobber]

[rover]: https://support.rover.com/hc/en-us/articles/211573246-What-are-Rover-Cards-and-how-do-I-send-them
[route]: https://support.rover.com/hc/en-us/articles/211587446-How-does-the-dog-walking-map-feature-work
[rover-error]: https://support.rover.com/hc/en-us/articles/360001260006-How-do-I-troubleshoot-the-Rover-app
[daily]: https://help.mybrightwheel.com/en/articles/1380998-send-a-log-of-student-daily-activities-to-families
[feed]: https://help.mybrightwheel.com/en/articles/942392-view-your-child-s-activity-feed
[subscription]: https://help.mybrightwheel.com/en/articles/5243986-subscribe-for-daily-updates-on-your-child-s-activities
[jobber]: https://help.getjobber.com/en/articles/notes-and-attachments/
[hig]: https://developer.apple.com/design/human-interface-guidelines/feedback
[axes]: ../../../packages/ui/src/catalog/props/variants/variant-axes.ts
