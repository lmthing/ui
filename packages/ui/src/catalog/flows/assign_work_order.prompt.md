## Purpose

Dispatch scoped work to an eligible owner and carry its execution through documented closeout.

## Pick

Use when a dispatcher matches a scoped work order to a qualified, available owner and tracks execution.

## Avoid

Do not use for issue reporting without dispatch matching (report_issue), approval alone (request_approve), reserving a service time (book_slot), or publishing a recap (send_update).

## Writer

- Keep one work-order reference, asset, priority, window and accountable owner across roles; assignment is not acknowledgement or completion.
- Use queue rows and a candidate picker for facility work, or a time-labelled grouped list for fleets until DispatchTimeline exists. Never imply a list offers drag scheduling or validates conflicts.
- Direct creation and lightweight status changes are the baseline. Enable intake triage, mandatory execution checks, structured parts holds, cycle rollover or shift check-in only when the research option fits.
- Match settled skills and availability before dispatch. Preserve prior labor, parts, evidence and checklist progress on reassignment; name the departing and incoming owner.
- Keep missing requirements visible on refusal, retain drafts on errors, and label offline changes as unsynced. Never invent a signature, upload, stock deduction, notification or receipt.
- Structured closeout requires procedure evidence, nonnegative labor and parts, and the required sign-off before success. Pause the previous work before emergency preemption; crew helpers do not replace the primary owner.
