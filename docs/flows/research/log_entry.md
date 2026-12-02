# Log an entry

## Job and roles

Record something that already happened against an existing subject and find it again in that subject's dated history. The `recorder` role slot covers the person who can write to that history and later read it, such as a plant owner, caregiver or athlete. There is no separate recipient, reviewer or resolver. Sharing a log, setting a reminder or tracking a live session is not the job.

## References

| Reference | Public source | Observation |
| --- | --- | --- |
| Planta journal | [Progress event][planta] | The plant's progress entry brings together a condition value, a photo affordance and an optional note. Repeated observations form a journal of one plant. |
| Planta quick care | [Getting started][planta-quick] | The task list can mark a known care action complete without creating a separate journal draft. Skipping or snoozing a task is a different action from doing it. |
| Huckleberry | [Activity tracking][huckleberry] | Home tiles lead to activity-specific capture. An occurrence can be recorded without running a timer, and a note can be added or corrected later. The same activities can be viewed as a list or in day, week and summary reports. |
| Strava manual | [Manual activity][strava] | The add menu can open a form for a past, unrecorded activity, starting with the sport and other occurrence details. The mobile app allows some, but not all, settled facts to be corrected. |
| Strava save and sync | [Recording an activity][strava-record] | After saving a recorded activity, the feed and the fully synced detail can become available at different times. Discard is distinct from save. |
| Apple HIG | [Feedback][hig] | Nearby, accessible feedback can communicate progress or a completed action. When an action cannot be performed, give a reason and a useful next step. |

## Common flow for the recorder

The order below is a synthesis for the preset, not a claim that these apps share exact layouts or labels. Routes in the references may also start from a home tile or an add menu.

| Screen | Top to bottom | Primary action | What happens next | Basis |
| --- | --- | --- | --- | --- |
| Subject history | Subject and date scope, existing dated entries, capture and last-entry affordances. | Log an entry | Prefill the known subject and open capture; do not write anything yet. | [Planta journal][planta], [Huckleberry][huckleberry], [Strava manual][strava] |
| Last entry | Latest entry kind, subject, occurrence and saved note. | Read the facts | Back to history, with no write. | [Huckleberry][huckleberry], [Strava save and sync][strava-record] |
| Draft | Entry kind and subject, one focused field for needed entry data, occurrence facts, save. | Save entry | Submit one draft; protect what the person entered. | [Planta journal][planta], [Huckleberry][huckleberry], [Strava manual][strava] |
| Quick log (option) | Known subject, entry kind and actual occurrence, log action. No open-ended field. | Log now | Record the stated occurrence without a form. | [Planta quick care][planta-quick], [Huckleberry][huckleberry] |
| Correction (option) | Subject and existing kind, prefilled editable fact, original occurrence, save. | Save correction | Update the selected entry, not the subject or a second entry. | [Huckleberry][huckleberry], [Strava manual][strava] |
| Saving | Pending status, retained facts, a way to check the same save if needed. On correction, the original entry stays unchanged until acceptance. | Check save | Wait for acceptance, a recoverable error or a refusal. Checking never starts another write. | [Strava save and sync][strava-record], [Apple HIG][hig] |
| Acknowledgement | Outcome, then the same subject and saved occurrence time; any real period count is secondary. | View history | Show the new or corrected entry and its full detail in the same subject and date scope. | [Huckleberry reports][huckleberry], [Strava save and sync][strava-record], [Apple HIG][hig] |
| Updated history | Subject and date scope, saved facts, ordered settled entries. | Read the entry | Verify the occurrence without repeating the write. | [Planta journal][planta], [Huckleberry][huckleberry], [Strava save and sync][strava-record] |
| Read-only history | Same subject, read-only scope, existing dated entries with no write affordance. | Read the entries | No retry or write on this path. | Preset treatment based on unavailable actions in [Apple HIG][hig]. |

## States for the recorder

These are required UI treatments, including cases the public app sources do not show directly.

| State | What the recorder sees and can do | Basis |
| --- | --- | --- |
| Empty | The subject stays named; explain it has no entries yet and offer the first entry. Do not imply that no subjects exist. | Preset treatment based on the scoped records in [Planta][planta] and contextual feedback in [Apple HIG][hig]. |
| Waiting | Keep the occurrence and pending draft visible. The entry is not in settled history; checking status is not retrying. | Preset treatment informed by separate feed and sync readiness in [Strava][strava-record], not a claim that Strava withholds all pending rows. |
| Error | Say it was not saved, retain the draft, and return focus to the draft's save control after going back to it. | Preset treatment based on recoverable feedback in [Apple HIG][hig]. |
| Refusal | Give the reason, such as write access being revoked. Let the recorder view unchanged history, without offering a blind retry. | Preset treatment based on unavailable actions in [Apple HIG][hig]; limited editable fields in [Strava][strava] show why write eligibility is not universal. |
| Success | Show the same subject, saved entry kind and occurrence, then reopen history. A correction does not increase the count. | [Huckleberry][huckleberry], [Strava][strava-record], [Apple HIG][hig]. |

## Where the apps differ

- **SLOT, `related`:** Huckleberry's list supports quick recall and screening many entries. Planta's journal and Huckleberry's day view make the passage of time easier to read. Both answer what happened and when. [Huckleberry][huckleberry], [Planta][planta].
- **SLOT, `collection`:** A note describes an observation in Planta or Huckleberry; a manual Strava entry needs occurrence details such as time and distance. Use a focused `Field` of the relevant kind, not a different flow because its value is typed differently. [Planta][planta], [Huckleberry][huckleberry], [Strava][strava].
- **SLOT, `summary`:** A report-style numeric summary can help for frequent entries, as in Huckleberry. For sparse journals, the dated facts already carry the proof. A number is never a replacement for a specific entry. [Huckleberry][huckleberry], [Planta][planta].
- **OPTION, `quick_entry`:** Planta and Huckleberry can record an already-known action without collecting free-form details; Strava's manual path collects missing facts first. Omit the draft field only when all required facts are known. [Planta quick care][planta-quick], [Huckleberry][huckleberry], [Strava][strava].
- **OPTION, `correction`:** Huckleberry can reopen an activity log and Strava mobile can amend eligible manual facts. Do not offer correction for an immutable entry or unsupported field, and do not copy Strava web's delete-and-recreate workaround, which can lose linked data. [Huckleberry][huckleberry], [Strava][strava].

Starting a timer or GPS recording, attaching media, calculating reminders from a log, and publishing to a feed are adjacent app features, not required behavior of this retrospective preset. [Huckleberry][huckleberry], [Strava][strava-record], [Planta journal][planta], [Planta quick care][planta-quick].

### Explicit subject-update variant

`update_subject` collects a person-supplied instant and updates that named field on the entry's same
subject. This is a generic explicit fact, not inferred care timing or recurrence. The UI pattern combines
labelled retrospective capture ([Strava][strava], [Huckleberry][huckleberry]) with separate accepted
results ([Strava save/sync][strava-record], [HIG][hig]); it does not claim these apps share this operation.

| Screen | Researched slots and copy | Next |
| --- | --- | --- |
| `subject_fact` | Header “Set {subject_field}”; Field `detail:full` for the explicit timestamp with label and zone; KeyValue `arrange:rows` for the subject and occurrence. One alternative per slot. | “Save entry and time”; even quick entry must collect this value. |
| `subject_updated` | Header “Entry and time saved”; neutral Note confirming only the accepted writes; KeyValue `arrange:rows` showing both occurrence and readable accepted subject timestamp with its offset. One alternative per slot. | “View history”, preserving both accepted facts. |

Reuse draft/quick-log, saving, saved, history and correction screens. Entry acceptance is not combined
success: reuse saving for the subject write with stage-specific copy and retained inputs. On subject
failure or refusal, keep the saved entry and unchanged accepted subject value; retry only the unfinished
write. Correcting an older entry does not rewrite the subject's timestamp or reschedule anything.

Played evidence (390 px, calm light, simulated records): [timestamp input](../evidence/log_entry-subject_fact-390.png)
and [subject update confirmation](../evidence/log_entry-subject_updated-390.png).

## Slot alternatives and shared axes

Only the applicable values from the catalog's 13 shared axes are listed. With no stated values, use the component default. `Field` kind and Timeline history styling are existing component data selections, not new axes.

| Slot | Catalog member and allowed values | When to use and evidence |
| --- | --- | --- |
| `header` | `Header`, default axes | Keep the subject or action and its scope visible on a focused screen. [Huckleberry][huckleberry], [Apple HIG][hig]. |
| `related` | `List`, `arrange: rows`, `detail: full`, `lead: icon`, `trail: none` | Scan mixed entry types in dated rows; use a meaningful icon or its equivalent label, never an arrow to nowhere. [Huckleberry][huckleberry], [Strava][strava-record]. |
| `related` | `Timeline`, `detail: full` | A short history with real dates, where sequence matters and rows need not drill down. [Planta][planta], [Huckleberry][huckleberry]. |
| `collection` | `Field`, `detail: full` | Keep the label or hint visible for one editable occurrence fact. [Planta][planta], [Huckleberry][huckleberry], [Strava][strava]. |
| `facts` | `KeyValue`, `arrange: rows` | Put the actual occurrence and any saved detail in named rows. [Strava][strava], [Huckleberry][huckleberry]. |
| `summary` | `Note`, `tone: neutral` | A pending line alongside the draft, a date scope instead of a count in a sparse journal, or a confirmation that the original was updated. No handoff receipt when no other person receives it. [Strava][strava-record], [Planta][planta], [Apple HIG][hig]. |
| `summary` | `Stats`, `arrange: rows` | A real count in a named period, on the new-entry acknowledgement only when the count is meaningful. [Huckleberry][huckleberry]. |
| `highlight` | `Empty`, default axes | Explain scoped first use. The separate acknowledgement names the outcome in its header before any secondary facts. [Planta][planta], [Apple HIG][hig]. |
| `context` | `Banner`, `tone: bad`; `Note`, `tone: neutral` | An actionable, recoverable failure versus a reason the write is not allowed. [Apple HIG][hig]. |
| `actions` | `Button`, default axes; `Actions`, `arrange: grid` | Use one next action on focused screens; on history group capture and any eligible correction separately. [Planta quick care][planta-quick], [Huckleberry][huckleberry], [Strava][strava]. |

**Component gaps:** No proposal qualifies for this scope. `Timeline` and `List` cover the dated history, `Field` covers focused entry and optional note data, and the catalog already has `Timer` for the adjacent timed-capture feature.

## Motion

No inter-role handoff. The draft-to-store handoff is a cut with immediate plain pending feedback on the same facts. On accepted creation, the blueprint names `count_up` only where a real period count has changed. The current `Stats` renderer displays the settled number immediately in both motion preferences; it never counts through invented values. Corrections, refusal, errors and Back remain still. Status, facts, focus and navigation do not depend on motion. This is a preset treatment, not motion observed in the apps. [Apple HIG][hig].

## Copy patterns

- Title: `{subject} · history`, `Log {entry_kind}`, `Correct {entry_kind}`.
- Primary action: `Log an entry`, `Save entry`, `Save correction`, `View history`.
- Empty and waiting: `No entries for {subject} yet.` and `Saving {entry_kind} for {subject}. It isn't in history yet.`
- Error says whether the draft remains. Refusal explains the restriction. Success names the actual entry kind; neither pending nor refusal uses success language. [Apple HIG][hig].

## Edge cases

- Backdated entries sort by when they occurred, not by upload time. Keep the local time, zone or date-only precision that was actually supplied; do not infer missing values. [Strava manual][strava].
- A draft left during save must not create another occurrence on return. Keep pending distinct from settled, and resolve the original operation before retrying an uncertain write. [Strava save and sync][strava-record], [Apple HIG][hig].
- Keep drafts separate by occurrence, and don't save the last valid value if the field still shows an invalid edit. Give the recorder the field's constraint and a chance to fix it. [Apple HIG][hig].
- Separate a skipped task or abandoned draft from a recorded occurrence. [Planta quick care][planta-quick], [Strava save and sync][strava-record].
- Correction preserves the entry's identity and prior accepted facts until the change succeeds. Two legitimate events with the same timestamp are not duplicates. [Huckleberry][huckleberry], [Strava manual][strava].

Covers jobs: Ledge `plant_owner/care_log`; similar retrospective per-subject care, maintenance and activity journals.

[planta]: https://getplanta.com/article/progressevent
[planta-quick]: https://getplanta.com/discover/getstartedwithplanta
[huckleberry]: https://huckleberrycare.com/blog/activities-tracking
[strava]: https://support.strava.com/en-us/articles/15402188-how-do-i-upload-a-manual-activity-to-strava
[strava-record]: https://support.strava.com/en-us/articles/15402137-how-do-i-record-an-activity-on-strava
[hig]: https://developer.apple.com/design/human-interface-guidelines/feedback
