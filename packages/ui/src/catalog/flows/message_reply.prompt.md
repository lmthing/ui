## Purpose

Exchange asynchronous or real-time messages between participants or with a support/host team while keeping thread context, delivery state, and replies clear.

## Pick

Use when two or more people or a customer and responder exchange back-and-forth messages in an inbox and conversation thread with delivery state, replies, or conversation resolution.

## Avoid

Do not use for one-way status recaps without a reply loop (send_update), formal approval requests (request_approve), defect intake and repair tracking (report_issue), dispatching work orders (assign_work_order), or searching a catalog without messaging (find_and_filter).

## Writer

- Keep one conversation reference, counterpart identity, and message order across inbox, thread, sub-thread, and responder triage; never invent delivery or read receipts for unsent or offline messages.
- Lead the inbox with search or view switching (All, Unread, Closed) and scannable conversation rows; use WorkQueueRow for operational support or host queues that track SLA wait time and assignee.
- Keep the active thread focused on Bubbles and a reply Composer whose send control stays disabled when empty or whitespace-only; place pinned booking or ticket context in a quiet Card and response-time, queue, translation, or offline notices in Banner or Note.
- Use flat linear threads with inline quoted replies as the baseline; enable side sub-threads, support queue indicators, quick-reply accelerators, or post-resolution CSAT follow-up only when the matching research option fits.
- Keep unsent drafts intact on send failure with an inline bad-tone Banner and one-tap Retry; on archived, blocked, or closed-without-reopen threads, remove the Composer and explain the refusal with a valid next step instead of blind retry.
- Distinguish sent, delivered, read, offline-queued, and snoozed states clearly; if auto-translation is active, indicate it and preserve access to the original text; only play record_arrive on a settled handoff or resolution receipt.
