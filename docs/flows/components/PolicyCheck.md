# PolicyCheck

## What it is

A compact, system-evaluated compliance pre-check panel that surfaces an overall pass/warn/fail summary alongside individual policy rule checks (such as receipt attached, within spend limit, duplicate check, or separation-of-duties guardrails) and flags whether any failing check blocks approval.

## Where it is seen

| App | Platform | Source URL | Usage |
| --- | --- | --- | --- |
| Ramp | Web, iOS, Android | https://support.ramp.com/setting-up-spend-request-approvals | Automated policy evaluation (Policy Agent & expense requirements) showing pass/warn/fail checks and separation-of-duties guardrails on spend reviews. |
| Brex | Web, iOS, Android | https://www.brex.com/support/expense-reimbursements | Automated policy compliance strip highlighting receipt presence, spend-cap violations, and self-approval blocks during reimbursement review. |

## Why nearest existing components and shared axes do not work

* **`Checklist` (Core):** Interactive user-toggled to-do list (`check` actions). Policy checks are read-only, system-evaluated compliance outcomes with `pass` / `warn` / `fail` and `blocking` semantics — users must never be able to manually check off a failed compliance rule.
* **`Banner` (Core):** Single flat alert message; cannot list multiple structured rule outcomes with an expandable/compact summary or distinguish blocking vs. advisory warnings.
* **`SlaPolicy` (`requests` pack):** Tracks time-based contractual deadlines (first-response and resolution timestamps/countdowns), not boolean/rule-based compliance evaluations.
* **`KeyValue` (Core):** Generic label-value pairs without overall compliance rollup status or blocking-gate semantics.
* **Shared variant axes:** No shared axis turns `Checklist` read-only with tri-state `pass`/`warn`/`fail` + blocking-gate indicators.

## Data contract

* **Required fields:**
  * `status`: overall system rollup (`"pass" | "warn" | "fail"`)
  * `checks`: 1–8 evaluated rules (`Array<{ id: string; rule: string; outcome: "pass" | "warn" | "fail"; message: string; blocking?: boolean }>`)
* **Optional fields:**
  * `evaluatedAt`: settled ISO-8601 timestamp of the last policy evaluation (`string`)
  * `policyName`: name of the governing policy (`string`, e.g., `"Travel & Meals Policy"`)
* **Settled data requirement:** `status` and every item in `checks` must be computed by deterministic host/policy rules over settled record data — never guessed or written as static decorative prose.
* **When it must NOT be offered:**
  * When no automated policy rules exist for the job (e.g., informal team requests or simple personal checklists).
  * When the record has not been evaluated by a policy engine yet.

## Placement and pick line

* **Placement:** `team` pack (`packages/ui/src/packs/team/components/PolicyCheck.tsx`).
* **Pick:** Show system-evaluated policy compliance checks (`pass`, `warn`, `fail`) and blocking flags on a request or submission. Not an interactive to-do list (`Checklist`), a single alert (`Banner`), or time-based SLA deadlines (`SlaPolicy`).

## Slots

* `summary` (top compliance strip on Approver Review screen)
* `context` (pre-submission validation feedback in Request Composer)

## Research records that use it

* [request_approve.md](../research/request_approve.md)

## States, motion and accessibility

* **States:**
  * `filled` (`pass`): quiet `good` summary (`All 4 policy checks passed`), optionally collapsed in `detail: brief` and expandable to inspect each rule.
  * `filled` (`warn`): `warn` summary surfacing non-blocking warnings (e.g., `Above typical meal average`) so the approver sees exceptions first.
  * `filled` (`fail` / blocking): `bad` summary pinning blocking violations at the top (e.g., `Self-approval not allowed`, `Receipt required over $75`) paired with disabled/guarded commit controls.
  * `waiting`: shows `Checking policy…` skeleton without claiming pass or fail until evaluation returns.
  * `error`: explicit `Policy check unavailable` warning state so an approver never mistakes a failed evaluation service for a passing check.
* **Motion:** Cut to evaluated state; local `snappy` expand/collapse when toggling rule details in `detail: brief`; instant cut under reduced motion. No signature animation.
* **Accessibility:** Every check pairs icon + explicit status word (`Passed`, `Warning`, `Blocked`) so color is never the sole indicator; blocking failures are announced politely on evaluation update and referenced via `aria-describedby` from disabled approval buttons when applicable.
