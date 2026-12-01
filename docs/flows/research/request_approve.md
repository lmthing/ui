# Request and Approve (request_approve)

Job: One person submits a structured request with supporting details and one or more designated reviewers inspect policy fit, balances, or impact to approve, decline, or ask for changes. Roles: Requester (employee, member, or customer submitting the request) and Approver (manager, budget owner, finance admin, or designated reviewer).

## References

| App | Platform | Source URL | What we looked at |
|---|---|---|---|
| Ramp | Web, iOS, Android | https://support.ramp.com/spend-requests-and-spending-limit-increases | Employee spend request intake (program selection, amount, justification), automated routing, and immediate card/fund issuance on approval. |
| Ramp | Web | https://support.ramp.com/setting-up-spend-request-approvals | Multi-step conditional approval chains, request-changes loop, separation-of-duties guardrails, and automated policy evaluation. |
| Gusto | Web, iOS, Android | https://support.gusto.com/article/999877041000000/request-and-manage-time-off-for-employees | Employee time-off request screen with live accrued balance, full-day vs. partial-day hour selection, and status notifications. |
| Gusto | Web | https://docs.gusto.com/embedded-payroll/v2025-11-15/reference/put-v1-time_off-requests-time_off_request_uuid-approve | Manager approval queue, approve/decline/edit-before-approve actions, and auto-approval policy bypass. |
| Brex | Web, iOS, Android | https://www.brex.com/support/request-types | Typed spend request templates (travel, procurement, general), hierarchical multi-level approval routing, and low-amount auto-approval thresholds. |
| Brex | Web, iOS, Android | https://www.brex.com/support/expense-reimbursements | Out-of-pocket reimbursement submission with receipts, mobile quick approve/deny inbox, and self-approval prevention. |
| Jira Service Management | Web, Email, Portal | https://confluence.atlassian.com/spaces/SERVICEMANAGEMENTSERVER100/pages/1442908348/Setting+up+approvals | Status-bound approval gates, threshold rules (any approver, all approvers, quorum), and multi-channel approve/decline transitions from portal, email, or chat. |
| Ramp (App Store) | iOS | https://apps.apple.com/us/app/ramp/id1557021319 | Shipped iOS screens for card/wallet controls, camera OCR receipt auto-matching, real-time spend limits, and mobile spend-request policy checks. |
| Brex (App Store) | iOS | https://apps.apple.com/us/app/brex/id1491754023 | Shipped iOS screens showing global spend limits, a centralized Pending Tasks inbox for missing receipts/memos, and quick mobile approvals. |
| Gusto Mobile (App Store) | iOS | https://apps.apple.com/us/app/gusto-mobile/id1418142102 | Shipped iOS employee self-service screens for time-off request tracking, pay stubs, and manager payroll/team hub summaries. |
| Refero & Mobbin | Web, iOS | https://refero.design | Curated fintech dashboard and Brex product UI references on Refero paired with Mobbin app/flow libraries (`https://mobbin.com/browse/apps`) for inbox-style approval queues and status detail layouts. |
| 60fps.design, Layers & Godly | iOS, Web | https://60fps.design | Motion references for swipe-to-approve/dismiss list rows with parallax icons and row collapse, approval stepper/timeline status trackers (`https://layers.to`), and Ramp/Brex interactive dashboard transitions (`https://godly.website`). |

## Common flow

### Requester role

1. **Request Hub (Start / My Requests)**
   - **Screen shows (top to bottom):** Page header with request-new CTA; summary strip of active balances or spend caps (where applicable, e.g., PTO hours or remaining stipend); filterable list of the requester's pending, approved, and declined requests with status badges and submission dates.
   - **Primary action:** Start a new request.
   - **What happens next:** Opens the request-type picker (if multiple templates exist) or goes straight to the request composer.

2. **Request Type Picker (Optional when typed)**
   - **Screen shows (top to bottom):** Header; searchable or grouped list of request categories/programs (e.g., Travel, Software, Equipment, PTO, Sick Leave) with short descriptions and policy eligibility cues.
   - **Primary action:** Select a request type.
   - **What happens next:** Advances to the tailored request form with category-specific fields and rules preloaded.

3. **Request Composer**
   - **Screen shows (top to bottom):** Header with selected type; live impact or balance preview (e.g., remaining PTO after request, or spend limit cap); structured input fields (amount or date range, full vs. partial hours, vendor/category, business justification); attachment area for receipts, quotes, or supporting files; preview of who will review it; submit button.
   - **Primary action:** Submit request.
   - **What happens next:** Validates required fields and policy constraints, creates the request record, notifies the first approver (or auto-approves if below threshold), and transitions to the Submitted / Tracking screen.

4. **Request Status & Tracking**
   - **Screen shows (top to bottom):** Header with request ID and status pill; confirmation banner or handoff summary; approval chain showing completed and remaining sign-offs; read-only summary of submitted facts and attachments; activity timeline and comment thread; secondary action to withdraw or edit (when still pending or when changes were requested).
   - **Primary action:** Withdraw request, or Edit and resubmit (when returned for changes).
   - **What happens next:** Stays in tracking until a final decision arrives; on final approval, shows the unlocked outcome (virtual card, scheduled dates, or fulfillment ticket).

### Approver role

1. **Approval Queue**
   - **Screen shows (top to bottom):** Header with pending count; filter and sort bar (type, urgency, amount, SLA age); prioritized list of pending requests showing requester avatar, title, key figure (amount or duration), age, and policy-flag indicator.
   - **Primary action:** Open a request to review (or quick-approve/decline inline for low-risk items).
   - **What happens next:** Opens the Request Review screen (or resolves the row in place on quick action).

2. **Request Review & Decision**
   - **Screen shows (top to bottom):** Header with request reference and status; requester identity and context (role, department, team coverage or budget remaining); key metric highlight (requested amount or dates/hours); automated policy-check summary (pass, warning, or violation flags); structured facts and line items; attached receipts or documents; multi-step approval chain showing prior sign-offs and remaining reviewers; comment thread; sticky decision bar with Approve, Decline, and optional Request Changes / Edit actions.
   - **Primary action:** Approve (primary), Decline (destructive), or Request changes (secondary).
   - **What happens next:** Approve records the decision and either advances the chain to the next approver or finalizes the request; Decline opens a reason prompt (mandatory or optional depending on policy) and notifies the requester; Request changes returns the item to the requester's draft/revision state.

3. **Decision Confirmation & Next Item**
   - **Screen shows (top to bottom):** Confirmation banner or toast with the recorded decision and next workflow state (e.g., "Approved — routed to Finance" or "Declined — requester notified"); updated queue or auto-advance to the next pending request.
   - **Primary action:** Review next pending request or return to queue.
   - **What happens next:** Moves cleanly through the remaining backlog until the queue is clear.

## States

- **Empty**
  - *Requester:* First-time or zero-history hub shows a calm empty state explaining what can be requested, any assigned policy or balance available, and a single primary button to submit the first request.
  - *Approver:* Inbox-zero state confirming no requests await review, with a quick toggle or link to view recently decided items.
- **Waiting**
  - *Requester:* Pending badge paired with explicit routing transparency (who currently holds the request, when it was sent, and how many steps remain) so the requester is not left guessing; optional reminder or withdraw action.
  - *Approver:* Partial-quorum state when the current approver has already acted but other reviewers must still sign off (e.g., "You approved — waiting on Finance"), with decision buttons replaced by a read-only recorded-decision banner.
- **Error**
  - *Requester:* Inline field validation for missing receipts, invalid dates, or over-balance hours; banner error if submission fails due to network/policy sync, preserving all entered form values for retry.
  - *Approver:* Conflict or stale-state banner if the requester withdrew the request or another approver in an "any-one" group already decided it, offering a one-tap refresh to load the latest state.
- **Refusal**
  - *Requester:* Clear declined status with the approver's reason note prominently surfaced above the original request details, plus a path to revise and resubmit or start a new request. If blocked before submission (e.g., policy not enabled or self-approval prohibited), a clear explanation banner pointing to the admin or next step.
  - *Approver:* Self-approval guardrail disables or replaces decision controls when the approver is also the requester (separation of duties), explaining why the action is unavailable. Declining prompts for a reason before confirming so refusals are actionable.
- **Success**
  - *Requester:* Distinct approved state showing the concrete downstream result (virtual card ready, payout scheduled, PTO added to payroll/calendar, or service ticket moved to In Progress) along with who approved and when.
  - *Approver:* Brief confirmation feedback (banner, toast, or checkmark transition) confirming whether the request is fully finalized or handed off to the next approver, then clearing it from the pending queue.

## Where apps differ and why

- **Decision granularity — OPTION**
  - A: Binary Approve / Decline only (Jira Service Management, Brex mobile quick-actions), fits when requests are simple go/no-go gates or approved via email/chat cards.
  - B: Three-way Approve / Request changes / Decline, or Edit-before-approve (Ramp workflow builder, Gusto manager date/hour override), fits when minor fixes (missing receipt, adjusted hours) should not force a full rejection and re-submission.
- **Approval routing model — OPTION**
  - A: Single direct-manager approval with optional auto-approve threshold (Gusto, low-dollar Brex rules), fits when authority is flat and speed matters.
  - B: Multi-step conditional chains or quorum gates (Ramp, Brex high-value spend, Jira Service Management), fits when spend limits, departments, or compliance rules require sequential or multi-party sign-off.
- **Balance and policy preview during composition — SLOT (`summary`)**
  - A: Live remaining balance or budget gauge shown above the form (Gusto accrued PTO balance, Ramp spend program limit), fits when the requester's own quota constrains what they can ask for.
  - B: Post-submission policy check evaluated after submit and surfaced to the approver (Brex reimbursement compliance flags, Ramp Policy Agent), fits when rules depend on cross-checking receipts, vendors, or multi-policy criteria.
- **Queue review vs. inline triage — SLOT (`collection`)**
  - A: Master-detail list where tapping a row opens a full review screen (Ramp procurement requests, Jira Service Management portal), fits when line items, attachments, and audit trails require focused inspection.
  - B: Scannable approval cards with inline Approve/Decline buttons (Brex mobile Tasks tab, Gusto manager queue), fits when requests are homogeneous and fast batch sign-off is the priority.
- **Decline reason enforcement — OPTION**
  - A: Mandatory rationale note before a decline completes (Ramp rejections), fits when requesters must fix and resubmit or financial audits require documented justification.
  - B: Optional comment on decline (Gusto, default Jira Service Management), fits when informal team context already exists or approvals happen from lightweight email buttons.
- **Multi-channel decision entry — OPTION**
  - A: In-app dashboard and mobile inbox only (Gusto), fits when payroll/HR context requires full-app review.
  - B: Direct action from email notifications or chat integrations alongside the web portal (Jira Service Management, Brex), fits when occasional approvers do not live inside the app daily.

## Slot alternatives (mapped to our catalog)

### Step 1 (Requester): Request Hub

- **header**
  - `Header` (`emphasis=normal`, `detail=brief`) — Standard screen title with primary "New request" action; fits all hub screens (Ramp, Gusto, Brex).
- **summary**
  - `LeaveBalance` (`emphasis=normal`, `figures=exact`) — Best for time-off requests where accrued, pending, and remaining hours drive decisions (Gusto).
  - `Stats` (`arrange=strip`, `figures=short`, `emphasis=quiet`) — Best for spend/reimbursement hubs showing pending total, approved this month, or available budget (Ramp, Brex).
- **collection**
  - `Approval` (`lead=none`, `trail=badge`, `detail=brief`) — Requester's own submissions list (`my_requests` mode) with status badges; fits single-domain request hubs (Gusto, Ramp).
  - `WorkQueueRow` (`group=sections`, `trail=badge`, `mark=new`) — Grouped list of active vs. resolved requests with age and status; fits IT/service portals (Jira Service Management).
  - `Empty` (`emphasis=normal`, `media=icon`) — Shown when the requester has no prior submissions.
- **actions**
  - `Button` (`emphasis=hero`, `tone=neutral`) — Single primary CTA to start a new request.

### Step 2 (Requester): Request Type Picker (when typed)

- **header**
  - `Header` (`emphasis=normal`, `detail=brief`) — Title and back/close control.
- **context**
  - `Search` (`emphasis=quiet`) — Quick filter when an organization defines many spend programs or service request types (Ramp, Jira Service Management).
- **collection**
  - `Choice` (`arrange=rows`, `lead=icon`, `trail=chevron`, `detail=full`) — Structured category list with descriptions (Brex request types, Ramp spend programs).
  - `List` (`group=sections`, `lead=icon`, `trail=chevron`, `detail=brief`) — Grouped catalog when types span multiple departments (Jira Service Management).

### Step 3 (Requester): Request Composer

- **header**
  - `Header` (`emphasis=normal`, `detail=brief`) — Shows selected request type and cancel action.
- **summary**
  - `LeaveBalance` (`emphasis=quiet`, `figures=exact`) — Live post-request balance preview while picking dates/hours (Gusto).
  - `Banner` (`tone=warn`, `emphasis=quiet`) — Surfaces soft policy warnings (e.g., over-threshold requires VP sign-off) before submission (Ramp, Brex).
- **collection**
  - `Field` (`detail=full`, `labels=all`) — Structured inputs for amount, vendor, category, and justification (Ramp, Brex, Jira Service Management).
  - `Calendar` (`aspect=wide`, `detail=full`) — Date-range picker for time-off or travel dates (Gusto, Brex travel).
  - `Segmented` (`emphasis=quiet`) — Toggle between Full days and Partial days or one-time vs. recurring spend (Gusto, Ramp).
  - `FileList` (`media=thumb`, `trail=none`) — Uploaded receipts, vendor quotes, or supporting attachments (Ramp, Brex).
- **related**
  - `MISSING:ApprovalChain` — Preview of the routing chain (who will review next and quorum rules) before submitting; appears in Ramp, Brex, and Jira Service Management, cannot be expressed with `Steps` (no approver identities, parallel quorum, or per-approver decision states), and binds cleanly to `stages: Array<{ id, label, mode, requiredCount?, approvers: Array<{ name, role, avatar?, status, decidedAt? }> }>`.
- **actions**
  - `Actions` (`emphasis=hero`, `arrange=rows`) — Primary "Submit request" and secondary "Save draft" or "Cancel".

### Step 4 (Requester): Request Status & Tracking

- **header**
  - `Header` (`emphasis=normal`, `detail=full`) — Request title, reference number, and status badge.
- **highlight**
  - `HandoffReceipt` (`emphasis=normal`, `tone=neutral`) — Immediate post-submit confirmation showing reference ID and current routing destination (Ramp, Jira Service Management).
  - `Success` (`emphasis=hero`, `tone=good`) — Shown once finally approved, surfacing the unlocked outcome (virtual card, scheduled payout, or approved dates).
  - `Banner` (`tone=bad`, `emphasis=normal`) — Shown on refusal with the approver's decline reason pinned at the top (Ramp, Gusto).
- **related**
  - `MISSING:ApprovalChain` — Live multi-step approval progress showing who approved, who is pending, and remaining stages (Ramp, Brex, Jira Service Management).
  - `Timeline` (`lead=icon`, `detail=brief`) — Chronological audit trail of submission, comments, edits, and decisions (Jira Service Management, Ramp).
  - `RequestThread` (`detail=full`) — Back-and-forth clarifications or revision requests between requester and approver (Jira Service Management, Ramp).
- **facts**
  - `KeyValue` (`labels=all`, `figures=exact`, `detail=full`) — Read-only summary of submitted request fields.
  - `FileList` (`media=thumb`, `trail=chevron`) — Attached receipts or quotes.
- **actions**
  - `Actions` (`emphasis=normal`, `arrange=rows`) — "Withdraw request" while pending, or "Edit and resubmit" when changes are requested or declined.

### Step 1 (Approver): Approval Queue

- **header**
  - `Header` (`emphasis=normal`, `detail=brief`) — Queue title with pending count.
- **context**
  - `FilterBar` (`arrange=strip`, `overflow=peek`) — Filter by status, request type, department, or policy-flagged items (Ramp, Brex, Jira Service Management).
  - `Segmented` (`emphasis=quiet`) — Switch between Pending, Approved, and Declined views (Gusto, Brex).
- **collection**
  - `Approval` (`lead=avatar`, `trail=badge`, `detail=full`) — Manager queue with inline or drill-in review for staff requests; Brex's mobile Pending Tasks inbox groups missing-receipt and approval prompts into scannable action cards (Gusto, Brex).
  - `RequestQueue` (`group=sections`, `trail=badge`, `detail=full`) — Priority/SLA-aware queue for service and procurement desks (Jira Service Management, Ramp).
  - `WorkQueueRow` (`lead=avatar`, `trail=value`, `mark=highlight`) — Compact scannable rows highlighting key amount/duration and policy warnings; Ramp mobile surfaces real-time spend cap context directly alongside each pending item (Brex, Ramp, Refero).
  - `Empty` (`emphasis=normal`, `media=icon`) — Inbox-zero state when all requests are decided.

### Step 2 (Approver): Request Review & Decision

- **header**
  - `Header` (`emphasis=normal`, `detail=full`) — Request title, reference number, and status pill.
- **highlight**
  - `Amount` (`emphasis=hero`, `figures=exact`) — Primary requested dollar figure for spend and reimbursement reviews (Ramp, Brex).
  - `Approval` (`emphasis=hero`, `detail=full`, `lead=avatar`) — Single-item structured review card with evidence, line items, and total (Ramp, Brex, Gusto).
- **summary**
  - `MISSING:PolicyCheck` — Automated policy evaluation strip showing pass/warn/fail checks (receipt present, within cap, duplicate check, separation of duties); appears in Ramp (Policy Agent & expense requirements) and Brex (policy compliance & self-approval guardrails), cannot be expressed with `Checklist` (interactive user to-do list rather than system-evaluated compliance outcomes) or `Banner` (single alert), and binds cleanly to `status: "pass" | "warn" | "fail", checks: Array<{ rule, outcome, message, blocking? }>`.
  - `Banner` (`tone=warn`, `emphasis=normal`) — Separation-of-duties notice when self-approval is blocked, or stale-state warning if already decided (Brex, Ramp, Jira Service Management).
- **facts**
  - `KeyValue` (`labels=all`, `figures=exact`, `detail=full`) — Requester, department, dates/hours, vendor, and justification.
  - `FileList` (`media=thumb`, `trail=chevron`) — Receipts, invoices, or supporting quotes for inspection (Ramp, Brex).
- **related**
  - `MISSING:ApprovalChain` — Prior approvals, current stage, and downstream reviewers so the approver knows whether their click is final or intermediate (Ramp, Brex, Jira Service Management).
  - `RequestThread` (`detail=full`) — Clarification thread with the requester (Jira Service Management, Ramp).
- **actions**
  - `Actions` (`emphasis=hero`, `arrange=rows`) — Sticky decision bar: Approve (primary, `tone=good`), Request changes (secondary, `tone=neutral`), Decline (destructive, `tone=bad`).
  - `Sheet` (`detail=full`) — Bottom sheet or modal capturing the mandatory/optional decline rationale or change-request note before committing (Ramp, Jira Service Management).

## Motion

- **Hand-off (submission to approval routing):** When the requester taps Submit, apps transition smoothly from the composer into a receipt/tracking card and highlight the first active reviewer in the chain (as seen in Layers approval-stepper/status-tracker shots and Ramp/Brex dashboard transitions on Godly). Existing signature: `record_arrive` for the newly created request settling into the tracking view / approver queue.
- **Confirm (approval recorded):** Approving gives immediate crisp confirmation (stroke-drawn checkmark burst with subtle scale overshoot or status pill morph) and either slides the item out of the pending queue or advances to the next pending item so batch review feels effortless. In mobile swipe-triage queues (60fps.design swipe-action references), dragging a row tracks 1:1 with parallax background action icons that scale up at the commit threshold, then snaps and collapses the row height smoothly while remaining items slide up. Existing signature: `check_burst` on the approve confirmation, and `card_swipe` when dismissing a decided item in mobile card-queue triage.
- **Refusal (decline or policy block):** Declining opens a focused spring-loaded bottom sheet rather than firing silently; once confirmed, the status settles with a restrained, non-celebratory state change (no burst) and surfaces the reason note. Existing signature: `none` (use a calm state transition and focus shift to the decline reason or guardrail banner).

## Copy patterns

- **Screen titles:** "Request spend", "Request time off", "Pending approvals", "Review request", "My requests".
- **Primary action labels:**
  - *Requester:* "Submit request", "Send request", "Withdraw request", "Edit and resubmit".
  - *Approver:* "Approve", "Decline", "Request changes", "Approve and continue".
- **Empty lines:**
  - *Requester:* "No requests yet. Submit a request when you need time off or budget approval."
  - *Approver:* "All caught up. No requests are waiting for your review."
- **Waiting lines:**
  - *Requester:* "Waiting on [Approver Name] — sent [time ago]" or "Step 1 of 2 approved — waiting on Finance".
  - *Approver:* "You approved this request. Waiting on 1 more reviewer."
- **Refusal lines:**
  - *Reason prompt:* "Add a reason for declining so the requester knows what to change."
  - *Guardrail:* "You cannot approve your own request. Another approver in this policy must review it."

## Edge cases

- **Self-approval prohibition (separation of duties):** When a manager or admin submits a request that would normally route to them, Ramp and Brex block self-approval and either route to a peer/superior or disable decision controls with an explanatory banner.
- **Auto-approval bypass:** Low-dollar spend (Brex) or auto-approved PTO policies (Gusto) skip the Waiting state completely and jump straight from Submit to Success, clearly labeling the decision as "Auto-approved by policy".
- **Concurrent decision in "any-one" groups:** In Jira Service Management or group-routed spend requests, two approvers may open the same item simultaneously; the second decision must fail gracefully with a conflict notice showing who already decided it.
- **Approver unavailable / out-of-office:** Long-stalled requests need delegation, escalation, or admin override paths so time-sensitive travel or payroll cutoffs are not missed.
- **Edit or withdrawal mid-flight:** If a requester edits an amount or date range after Stage 1 already approved, multi-step chains must reset prior approvals when the change crosses a higher policy threshold.
- **Partial or adjusted approval:** In Gusto, managers can modify requested dates or hours before approving; the UI must highlight the delta between what was requested and what was approved so the requester is not surprised.
- **Missing supporting evidence:** Submitting without a required receipt or justification should either block at validation or flag the item as "Needs info" so approvers can trigger a one-tap Request Changes loop instead of hard-declining.
