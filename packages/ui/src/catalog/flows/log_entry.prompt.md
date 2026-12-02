## Purpose

Record what happened against an existing subject and find it again in that subject's history.

## Pick

Use when the job adds a time-stamped entry about something that already happened to an existing subject and makes it retrievable in that subject's history.

## Avoid

Not booking a time, asking for approval, reporting an issue for resolution, checking into a queue, tracking custody, scheduling reminders, sending an update to a recipient, or managing the subjects themselves.

## Writer

- Keep the subject and entry kind visible from capture to history. Use the actual occurrence time, not the time the draft was saved; never invent precise times or amounts.
- Quick logging requires known subject, kind and occurrence; update_subject still collects an explicit timestamp for its named field. Show subject identity and zone, never infer a recurrence. Correction preserves the existing entry and does not rewrite subject facts.
- Retain inputs while saving or after failure. update_subject separates entry acceptance from the pending subject write: reuse saving/error/refusal with accurate stage copy and unchanged accepted values. Confirm both only in subject_updated and updated_history after acknowledgement; never repeat an accepted entry on retry.
