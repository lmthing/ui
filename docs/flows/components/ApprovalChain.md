# ApprovalChain

## What it is

A structured multi-stage approval routing tracker showing sequential stages, parallel approver groups with quorum rules (`any`, `all`, or `N of M`), individual approver identities and decision states (`approved`, `pending`, `changes_requested`, `declined`), and timestamps.

## Where it is seen

| App | Platform | Source URL | Usage |
| --- | --- | --- | --- |
| Ramp | Web, iOS, Android | https://support.ramp.com/setting-up-spend-request-approvals | Multi-step conditional approval chains showing prior sign-offs, current pending approver, and remaining routing stages. |
| Brex | Web, iOS, Android | https://www.brex.com/support/request-types | Hierarchical multi-level spend approval routing previewed before submission and tracked live during review. |
| Jira Service Management | Web, Portal | https://confluence.atlassian.com/spaces/SERVICEMANAGEMENTSERVER100/pages/1442908348/Setting+up+approvals | Status-bound approval gates with threshold rules (`any approver`, `all approvers`, or quorum count) and per-approver decision states. |

## Why nearest existing components and shared axes do not work

* **`Steps` (Core):** Linear progress stepper with only step labels and a single current index. It cannot represent multiple approvers inside one stage, quorum rules (`2 of 3`), per-person avatars/roles, or individual decision timestamps and decline reasons.
* **`Approval` (`team` pack):** Renders a manager's queue or a single-stage estimate/request review with approve/decline buttons. It has no multi-stage routing chain or quorum progress model.
* **`Timeline` (Core):** Historical event log; does not show future required stages, pending approver pools, or quorum thresholds.
* **Shared variant axes:** No shared axis adds nested approver lists or quorum semantics to `Steps` or `Timeline`.

## Data contract

* **Required fields:**
  * `stages`: ordered array of 1–6 approval stages (`Array<{ id: string; label: string; mode: "any" | "all" | "quorum"; requiredCount?: number; status: "pending" | "active" | "approved" | "declined" | "skipped"; approvers: Array<{ name: string; role?: string; avatar?: string; status: "waiting" | "approved" | "declined" | "changes_requested"; decidedAt?: string; note?: string }> }>`)
* **Optional fields:**
  * `preview`: `boolean` — `true` when shown before submission as a routing preview (hides decision timestamps and clarifies no one has been notified yet).
* **Settled data requirement:** `stages`, `mode`, `approvers`, and each `status` / `decidedAt` must come from the host's settled approval policy and decision log; never infer approver names or mark a stage approved without host acknowledgement.
* **When it must NOT be offered:**
  * For single-step, single-approver flows where a simple status badge or `HandoffReceipt` suffices (e.g., 1-person time-off approval).
  * When routing rules have not been resolved by the host yet.

## Placement and pick line

* **Placement:** `team` pack (`packages/ui/src/packs/team/components/ApprovalChain.tsx`).
* **Pick:** Show a multi-stage approval routing chain with sequential or parallel approvers, quorum rules (`any`, `all`, `N of M`), and per-person decision status. Not a simple linear progress bar (`Steps`), a single-request decision card (`Approval`), or a passive history log (`Timeline`).

## Slots

* `context` (routing preview in Request Composer, or live chain on Request Detail & Approver Review screens)
* `facts` (primary status tracker on a submitted multi-stage request)

## Research records that use it

* [request_approve.md](../research/request_approve.md)

## States, motion and accessibility

* **States:**
  * `filled` (preview mode): lists upcoming stages and who will be notified once submitted, clearly marked as not yet sent.
  * `filled` (live mode): distinguishes completed stages (with approver name and timestamp), the active stage (highlighting who is currently blocking and quorum progress like `1 of 2 approved`), and upcoming locked stages.
  * `waiting`: keeps all stages anchored while a new decision commits.
  * `error` / `refusal`: marks the declining or changes-requested approver in `bad` / `warn` tone with their reason, and visually marks downstream stages as halted/not reached.
* **Motion:** Pair with `record_arrive` when an active stage advances to the next approver after host acknowledgement; instant cut under reduced motion with no animated sweep across unreached stages.
* **Accessibility:** Structured as an ordered list of stages (`Stage 1 of 3: Finance — Approved by Alex on Nov 28`; `Stage 2 of 3: Legal — 1 of 2 approvals needed`); never relies on color alone to distinguish approved, pending, and declined approvers.
