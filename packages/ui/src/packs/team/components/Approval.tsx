import { z } from "zod";
import { useLayoutEffect, useRef } from "react";
import * as c from "../../../catalog";
import * as kit from "../../../kit";
import {
  approvalAmount,
  approvalOpen,
  approvalPortrait,
  approvalReading,
  approvalRevision,
  approvalStatus,
  projectApprovalRequests,
} from "../copy";
import { teamWordsFor } from "../lang";
import { prompt } from "../../../entry/prompt-Approval.generated";

// Core first: Checklist/check records completion, not a manager's approve or decline decision on a request.
export const meta = {
  id: "Approval",
  status: "ready",
  group: "action",
  purpose: prompt.purpose,
  pick: prompt.pick,
  writeHints: prompt.writeHints,
  region: "body",
  weight: 2,
  tier: "people",
  realPath: "A shared app stores requests and tells each requester the decision.",
  variants: {
    lead: ["avatar", "none"],
  },
  variantParts: { "lead.none": { hides: ["photo"] } },
  parts: [
    "root",
    "message",
    "evidence",
    "total",
    "line_items",
    "reason_label",
    "reason",
    "accept",
    "reject",
    "decision_state",
    "decision_reason",
  ],
  items: {
    key: "requests",
    // prettier-ignore
    parts: [
      "root", "content", "from", "photo", "kind", "title", "reference", "dates", "amount", "note",
      "approve", "approve_label", "decline", "decline_label", "status",
    ],
  },
  confirmParts: ["decline", "reject"],
  confirmItem: (row, part, lang) => {
    const { title, from } = row;
    if (part !== "decline" || typeof title !== "string" || typeof from !== "string") return;
    const { decline, declineQuestion } = teamWordsFor(lang).approval;
    return {
      message: declineQuestion(title, from),
      label: decline,
      identity: approvalRevision(row),
    };
  },
  states: ["filled", "empty", "success"],
  recordRuntime: {
    kind: "approval_decision",
    presses: { decline: { target: approvalRevision, plan: () => ({}) } },
    project: () => ({}),
  },
  actions: {
    parts: { reason: ["type"], accept: ["press"], reject: ["press"] },
    items: { approve: ["press"], decline: ["press"] },
    when: {
      approve: { style: "queue", open: true },
      decline: { style: "queue", open: true },
      reason: { reviewOpen: true },
      accept: { reviewOpen: true },
      reject: { reviewOpen: true, hasReason: true },
    },
  },
  deviceData: ["approvalDecisions"],
  readSuccess: true,
  readInState: (input, state) => input.style === "review" && state === "success",
  live: {
    text: { reason: { prop: "draftReason", max: 120 } },
    derive: deriveApproval,
  },
  hostCommands: {
    identity: ({ props, row }) =>
      row ? undefined : (props.review as { reference?: string } | undefined)?.reference,
    parts: {
      "accept.press": reviewRequest("approval.accept"),
      "reject.press": reviewRequest("approval.reject"),
    },
    settle: ["accept.press", "reject.press", "reason.type"],
    readFields: ["reason"],
  },
  read: (input, state, lang, _data, currency, _live, operations): string[] =>
    readApproval(input as z.output<typeof props>, state, lang, operations?.[0], currency),
} as const satisfies c.Meta;

const reviewSheet = z.strictObject({
  reference: c.text(24),
  evidence: c.text(180),
  lines: z
    .array(z.strictObject({ label: c.text(48), amount: z.number().min(0).max(999999) }))
    .min(1)
    .max(6),
  total: z.number().min(0).max(5999994),
  reason: c.text(120).optional(),
});

export const props = z
  .strictObject({
    ...c.variantProps(meta.variants),
    fromRecords: z.boolean().default(false),
    style: z.enum(["queue", "my_requests", "review"]).default("queue"),
    review: reviewSheet.optional(),
    requests: z
      .array(
        z
          .strictObject({
            from: c.text(20),
            photo: c.photo,
            kind: z.enum(["time_off", "swap", "expense", "other", "shift_claim"]),
            title: c.text(32),
            reference: c.text(24).optional(),
            dates: c.text(24).optional(),
            amount: z.number().min(0).optional(),
            note: c.text(100).optional(),
            status: z.enum(["pending", "approved", "declined"]).optional().meta({ kind: undefined }),
          })
          .transform((request) => ({
            ...request,
            open: approvalOpen(request.status) && !!request.reference,
          })),
      )
      .min(1)
      .max(5),
  })
  .refine(
    ({ style, review, requests, fromRecords }) =>
      style === "review"
        ? Boolean(
            !fromRecords &&
            review &&
            requests.length === 1 &&
            (!review.reason || !approvalOpen(requests[0]?.status)),
          )
        : !review,
    {
      path: ["review"],
      message: "Review needs evidence and a single request; a recorded reason belongs to a settled decision",
    },
  )
  .overwrite((value) => ({
    ...value,
    reviewOpen: value.style === "review" && approvalOpen(value.requests[0]?.status),
  }));

function deriveApproval(input: Readonly<c.Values>, _instance: string, data: c.DeviceData): c.Values {
  if (input.fromRecords) return { reviewOpen: false };
  if (input.style === "review") {
    return { hasReason: typeof input.draftReason === "string" && input.draftReason.trim().length > 0 };
  }
  return {
    requests: projectApprovalRequests((input as z.output<typeof props>).requests, data).map((row) =>
      input.style === "my_requests" && row.feedback === "unavailable" ? { ...row, feedback: undefined } : row,
    ),
  };
}

function reviewRequest(name: "approval.accept" | "approval.reject") {
  return {
    kind: "command",
    name,
    ...(name === "approval.reject" && { confirmation: reviewConfirmation }),
    input: ({ props }: { props: Readonly<Record<string, unknown>> }) => {
      const review = props.review as z.output<typeof reviewSheet>;
      const reason = typeof props.draftReason === "string" ? props.draftReason.trim() : "";
      return { reference: review.reference, ...(reason && { reason }) };
    },
  } as const;
}

function reviewConfirmation({ input }: { input: Readonly<Record<string, unknown>> }, lang?: string) {
  if (typeof input.reference !== "string") return;
  const { review } = teamWordsFor(lang).approval;
  return { message: review.confirmDecline(input.reference), label: review.declineRequest };
}

type Decision = z.output<typeof props>["requests"][number]["status"];

function decisionOf(seeded: Decision, operation: c.HostOperation | undefined): Decision {
  if (operation?.status !== "accepted") return seeded;
  return operation.name === "approval.accept" ? "approved" : "declined";
}

function decisionLine(decision: Decision, phase: c.HostOperation["status"] | undefined, lang?: string) {
  const { approval } = teamWordsFor(lang);
  if (decision === "approved" || decision === "declined") return approval.statuses[decision];
  if (phase === "pending") return approval.review.pending;
  if (phase === "rejected") return approval.review.failed;
  return approval.awaitingDecision;
}

function readApproval(
  input: z.output<typeof props>,
  state: c.StateName,
  lang?: string,
  operation?: c.HostOperation,
  currency?: c.AppCurrency,
) {
  if (!input.review) return approvalReading(input, lang, state === "filled", currency);
  if (state === "success") return [approvalOutcome(input.requests, lang)];
  if (state !== "filled") return [];
  const { review } = input;
  const { review: copy, approve, decline, kinds } = teamWordsFor(lang).approval;
  const decision = decisionOf(input.requests[0]?.status, operation);
  const phase = operation?.status;
  const showControls = approvalOpen(decision) && phase !== "pending";
  return [
    review.reference,
    review.evidence,
    kinds[input.requests[0]!.kind],
    ...review.lines.map((line) => `${line.label} · ${approvalAmount(line.amount, lang, currency)}`),
    copy.total(approvalAmount(review.total, lang, currency)!),
    decisionLine(decision, phase, lang),
    ...(showControls ? [copy.reason, approve, decline] : []),
    ...(review.reason ? [review.reason] : []),
  ];
}

function approvalOutcome(requests: z.output<typeof props>["requests"], lang?: string) {
  const { statuses, review } = teamWordsFor(lang).approval;
  const settled = requests.find(({ status }) => !approvalOpen(status));
  if (settled && (settled.status === "approved" || settled.status === "declined"))
    return teamWordsFor(lang).approval.outcome(settled.title, statuses[settled.status]);
  return review.unavailable;
}

export function fallback({ cast, lang }: c.FallbackInput): z.input<typeof props> {
  const thing = c.thingOf(cast);
  const request = (from: string, title: string) => ({
    from,
    photo: "lib:people",
    kind: "other" as const,
    title,
  });
  const requests = c.itemsOf(cast, 5).flatMap((item, index) => {
    const from = c.titleOf(item, 20, thing);
    const detail = c.detailOf(item, 32, thing);
    return from ? [request(from, detail ?? c.placeholderTitle(index, lang))] : [];
  });
  const placeholder = request(c.placeholderTitle(0, lang), c.placeholderTitle(1, lang));
  return { requests: requests.length ? requests : [placeholder] };
}

export const examples = [
  {
    requests: [
      {
        from: "Rae",
        photo: "lib:people",
        kind: "swap",
        title: "Sunday greenhouse cover",
        dates: "22 Nov",
        note: "Anna can close the vents.",
        status: "approved",
      },
      {
        from: "Rae",
        photo: "lib:people",
        kind: "expense",
        title: "Coir starter pots",
        amount: 32,
        note: "Already covered by the supplier.",
        status: "declined",
      },
    ],
  },
  {
    requests: [
      {
        from: "Sam",
        photo: "lib:people",
        kind: "swap",
        title: "Swap Saturday walks",
        reference: "SW-217",
        dates: "21 Nov",
        note: "Lee can take the park route.",
      },
      { from: "Lee", photo: "lib:people", kind: "other", title: "Add a spare lead", reference: "REQ-218" },
    ],
  },
  {
    style: "my_requests",
    requests: [
      {
        from: "Anna",
        photo: "lib:people",
        kind: "shift_claim",
        title: "Friday greenhouse shift",
        dates: "20 Nov",
        status: "pending",
      },
      {
        from: "Anna",
        photo: "lib:people",
        kind: "time_off",
        title: "Friday off",
        reference: "LV-104",
        dates: "20 Nov",
        note: "Rae can water the ferns.",
        status: "approved",
      },
    ],
  },
  {
    lead: "none",
    requests: [
      {
        from: "Rae",
        photo: "lib:people",
        kind: "expense",
        title: "Propagation labels",
        reference: "EXP-120",
        amount: 18,
        note: "Receipt is in the potting shed.",
        status: "approved",
      },
      {
        from: "Rae",
        photo: "lib:people",
        kind: "expense",
        title: "Seed trays",
        reference: "EXP-117",
        amount: 24,
        note: "Receipt is in the greenhouse.",
        status: "pending",
      },
      { from: "Anna", photo: "lib:people", kind: "other", title: "New watering can", status: "declined" },
      {
        from: "Lee",
        photo: "lib:people",
        kind: "expense",
        title: "Potting soil",
        reference: "EXP-124",
        status: "pending",
      },
    ],
  },
  {
    style: "review",
    requests: [{ from: "Rae", photo: "lib:people", kind: "other", title: "Restore irrigation bench" }],
    review: {
      reference: "GH-142",
      evidence: "Inspection found two cracked connectors and a leak at the bench valve.",
      lines: [
        { label: "Two hose connectors", amount: 32 },
        { label: "Replace and pressure-test valve", amount: 48 },
      ],
      total: 80,
    },
  },
  {
    style: "review",
    lead: "none",
    requests: [
      { from: "Sam", photo: "lib:people", kind: "other", title: "Meadow gate repair", status: "declined" },
    ],
    review: {
      reference: "WK-515",
      evidence: "Gate closes but the latch slips under light pressure.",
      lines: [{ label: "Fit new latch", amount: 38 }],
      total: 38,
      reason: "Wait for the park team to confirm Monday’s gate replacement.",
    },
  },
] satisfies z.input<typeof props>[];

const { choose, write, read } = c.probesFor("Approval");
export const probes = [
  choose(
    "Show submitted time-off, swap and expense requests with the employee's note and an approve or decline button for each.",
  ),
  choose(
    "Give me a simple list of chores I can tick off myself when done, with no requests or decisions.",
    "Checklist",
  ),
  write(
    "Anna (lib:people) requests Friday off on 20 Nov, note Rae can water the ferns. Rae (lib:people) asks for reimbursement of 24 for seed trays.",
  ),
  {
    ...write(
      "Show Sam's request to swap Saturday walks on 21 Nov with approve and decline buttons. Save Sam's lib:people photo reference but hide the portrait. Leave spacing and card treatment to the app; only change whether the portrait is visible.",
    ),
    variant: { axis: "lead", value: "none" },
  },
  read("Decline Rae's seed tray expense request", { address: "a1/r2/decline", action: "press" }, 3),
  {
    ...write(
      "In the manager's approval queue, Anna (photo lib:people) asks to take an open greenhouse shift nobody has. Title it Friday greenhouse shift, dated 20 Nov. This is a claim, not a swap.",
    ),
    expectProps: { requests: [{ kind: "shift_claim" }] },
  },
  {
    ...write(
      "Let me track the requests I submitted myself, with no decision buttons. I'm Anna (photo lib:people), and my request for Monday off was approved.",
    ),
    expectProps: { style: "my_requests", requests: [{ status: "approved" }] },
  },
  {
    ...write(
      "Show Jo's request PTO-26 for Tuesday off on 24 Nov (photo lib:people). No decision has been made yet.",
    ),
    expectProps: { requests: [{ reference: "PTO-26" }] },
  },
  choose(
    "I need to review one repair estimate. Show inspection evidence, each priced line and the total, then let me approve it or decline with a reason.",
  ),
  {
    ...write(
      "Review one estimate for Rae, photo lib:people, Restore irrigation bench, GH-142. Evidence: two cracked connectors. Two hose connectors cost 32 and valve service costs 48. Total 80; I haven't decided.",
    ),
    expectProps: { style: "review", review: { reference: "GH-142", total: 80 } },
  },
] satisfies c.Probe[];

type ApprovalProps = c.Props<typeof props, typeof meta>;
type RequestRow = ReturnType<typeof projectApprovalRequests<ApprovalProps["requests"][number]>>[number];
type RequestProps = Pick<ApprovalProps, "lead" | "style"> & {
  surface: c.SurfaceFinish;
  row: RequestRow;
  density: c.ThemeDensity;
};

function ApprovalDetails({ row, lead, density }: Pick<RequestProps, "row" | "lead" | "density">) {
  const { words, lang } = kit.useWords(teamWordsFor);
  const { kinds } = words.approval;
  const amount = approvalAmount(row.amount, lang, kit.useAppCurrency());
  const status = approvalStatus(row.status, words.approval, row.feedback);
  const portrait =
    lead === "avatar" ? (
      <kit.KitPhoto part="photo" {...approvalPortrait(row.from, row.photo)} label={row.from} shape="round" />
    ) : undefined;
  return (
    <kit.KitRow part={null} label={row.title} leading={portrait} leadingAlign="row" inline density={density}>
      <kit.KitContent density={density}>
        <kit.KitLayoutText line={{ text: row.title, part: "title", strong: true }} density={density} />
        <kit.KitTrail
          kind="badge"
          inline
          part="status"
          value={status.label}
          tone={status.tone}
          density={density}
        />
        <kit.KitMetaLine
          title={{ text: row.from, part: "from", role: "meta", tone: "muted" }}
          meta={[
            { text: kinds[row.kind], part: "kind" },
            { text: row.reference, part: "reference", breakLongWords: true },
            { text: row.dates, part: "dates" },
            { text: amount, part: "amount", role: "figure", compact: true, tabular: true, tone: "text" },
          ]}
          density={density}
        />
        {row.note && (
          <kit.KitContent group="response" density={density}>
            <kit.KitLayoutText line={{ text: row.note, part: "note", tone: "muted" }} density={density} />
          </kit.KitContent>
        )}
      </kit.KitContent>
    </kit.KitRow>
  );
}

function ApprovalRow({ row, lead, surface, density, style }: RequestProps) {
  const state = kit.useComponentState();
  const { words } = kit.useWords(teamWordsFor);
  const { approve, decline } = words.approval;
  return (
    <kit.KitRow
      item={row.id}
      part="root"
      label={row.title}
      inset="none"
      inline
      density={density}
      surface={surface}
      outcome={{
        message: approvalOpen(row.status)
          ? undefined
          : words.approval.outcome(row.title, words.approval.statuses[row.status]),
        focusFrom: ["approve", "decline"],
      }}
    >
      <kit.KitCard part="content" style="plain" padded density={density}>
        <ApprovalDetails {...{ row, lead, density }} />
        {state === "filled" && style === "queue" && (row.open || row.feedback === "submitting") && (
          <kit.KitActionFooter density={density}>
            <kit.KitGrid density={density}>
              <kit.KitAction part={row.open ? "approve" : null} label={approve} kind="secondary" full />
              <kit.KitAction
                part={row.open ? "decline" : null}
                label={decline}
                kind="quiet"
                tone="bad"
                full
              />
            </kit.KitGrid>
          </kit.KitActionFooter>
        )}
      </kit.KitCard>
    </kit.KitRow>
  );
}

export function Approval(input: ApprovalProps) {
  const state = kit.useComponentState();
  const thing = kit.useEmptyThing();
  const { words } = kit.useWords(teamWordsFor);
  const density = kit.useKit().density;
  const lead = kit.useVariant("lead", meta.variants.lead, input.lead);
  const { requests } = kit.useLiveControls(meta, input) as { requests: RequestRow[] };
  const surface = "card";
  if (input.review && state === "filled") return <DecisionReview {...input} review={input.review} />;
  if (input.review && state === "success") return <ReviewOutcome requests={input.requests} />;
  const empty = state === "empty";
  return (
    <kit.KitCard part="root" style={empty ? "inset" : "cards"} density={density} surface={surface}>
      {empty ? (
        <kit.KitState
          part="message"
          icon="clipboard_list"
          message={
            thing
              ? undefined
              : input.style === "my_requests"
                ? words.approval.empty
                : words.approval.queueEmpty
          }
          density={density}
        />
      ) : (
        <kit.KitRowGroup separators={false} spacing="groups" density={density}>
          {requests.map((row) => (
            <ApprovalRow key={row.id} {...{ row, lead, density, surface }} style={input.style} />
          ))}
        </kit.KitRowGroup>
      )}
    </kit.KitCard>
  );
}

function ReviewOutcome({ requests }: Pick<ApprovalProps, "requests">) {
  const { lang } = kit.useWords(teamWordsFor);
  const settled = requests.find(({ status }) => !approvalOpen(status))?.status;
  return (
    <kit.KitCard style="inset" part="root" surface="card">
      <kit.KitEmpty
        part="message"
        title={approvalOutcome(requests, lang)}
        icon={settled === "approved" ? "check" : settled === "declined" ? "close" : "info"}
        tone={settled === "approved" ? "good" : "neutral"}
        announce="status"
        prominence="body"
        decorativeIcon
      />
    </kit.KitCard>
  );
}

type DecisionProps = ApprovalProps & { review: z.output<typeof reviewSheet> };
type FocusHandle = { focus(): void };

function DecisionReview(input: DecisionProps) {
  const { lang, words } = kit.useWords(teamWordsFor);
  const currency = kit.useAppCurrency();
  const { review, requests } = input;
  const canDecline = kit.useLiveControls(meta, input).hasReason === true;
  const row = requests[0]!;
  const [operation] = kit.useHostOperations();
  const decision = decisionOf(row.status, operation);
  return (
    <kit.KitCard part="root" style="inset" padded>
      <kit.KitLayoutText line={{ text: review.reference, part: "message", role: "meta", tone: "muted" }} />
      <kit.KitRow item={row.id} label={row.title} inline inset="none">
        <kit.KitText part="title" role="heading">
          {row.title}
        </kit.KitText>
        <kit.KitText part="from" role="caption">
          {row.from}
        </kit.KitText>
        <kit.KitText part="kind" role="caption">
          {words.approval.kinds[row.kind]}
        </kit.KitText>
        {row.note && <kit.KitText part="note">{row.note}</kit.KitText>}
        {row.dates && (
          <kit.KitText part="dates" role="caption">
            {row.dates}
          </kit.KitText>
        )}
        {row.amount !== undefined && (
          <kit.KitText part="amount" role="caption">
            {approvalAmount(row.amount, lang, currency)}
          </kit.KitText>
        )}
      </kit.KitRow>
      <DecisionStatus decision={decision} phase={operation?.status} />
      <kit.KitText part="evidence">{review.evidence}</kit.KitText>
      <ReviewLines review={review} />
      <ReviewAmount
        label={words.approval.review.totalLabel}
        amount={approvalAmount(review.total, lang, currency)!}
        part="total"
      />
      <DecisionControls {...{ decision, operation, canDecline }} recordedReason={review.reason} />
    </kit.KitCard>
  );
}

function DecisionStatus({
  decision,
  phase,
}: {
  decision: Decision;
  phase: c.HostOperation["status"] | undefined;
}) {
  const { lang } = kit.useWords(teamWordsFor);
  const focusRef = useRef<FocusHandle>(null);
  const { environment } = kit.useKit();
  useLayoutEffect(() => {
    if (!environment.agentMode && phase === "accepted") focusRef.current?.focus();
  }, [phase, environment.agentMode]);
  return (
    <kit.KitText
      announce="status"
      part="decision_state"
      role="label"
      focusRef={focusRef}
      tone={
        decision === "approved" ? "good" : decision === "declined" || phase === "rejected" ? "bad" : "muted"
      }
    >
      {decisionLine(decision, phase, lang)}
    </kit.KitText>
  );
}

function ReviewLines({ review }: { review: DecisionProps["review"] }) {
  const { lang } = kit.useWords(teamWordsFor);
  const currency = kit.useAppCurrency();
  return (
    <kit.KitCard part="line_items" style="plain">
      <kit.KitRowGroup separators={false} density="compact">
        {review.lines.map(({ label, amount }, index) => (
          <ReviewAmount label={label} amount={approvalAmount(amount, lang, currency)!} key={index} />
        ))}
      </kit.KitRowGroup>
    </kit.KitCard>
  );
}

function ReviewAmount({
  label,
  amount,
  part = null,
}: {
  label: string;
  amount: string;
  part?: "total" | null;
}) {
  const role = part ? "label" : "body";
  return (
    <kit.KitRow
      {...{ part, label }}
      inline
      fitContent
      trailing={
        <kit.KitText part={null} role={role} tabular>
          {amount}
        </kit.KitText>
      }
    >
      <kit.KitText part={null} role={role}>
        {label}
      </kit.KitText>
    </kit.KitRow>
  );
}

function DecisionControls({
  decision,
  operation,
  recordedReason,
  canDecline,
}: {
  decision: Decision;
  operation: c.HostOperation | undefined;
  recordedReason: string | undefined;
  canDecline: boolean;
}) {
  const { words } = kit.useWords(teamWordsFor);
  const copy = words.approval;
  const phase = operation?.status;
  const hostReason = operation?.records?.[0]?.reason;
  const reason = recordedReason ?? (typeof hostReason === "string" ? hostReason : undefined);
  if (decision && decision !== "pending")
    return reason ? <kit.KitText part="decision_reason">{reason}</kit.KitText> : null;
  return (
    <>
      <kit.KitText part="reason_label" role="label">
        {copy.review.reason}
      </kit.KitText>
      <kit.KitInput
        part="reason"
        label={copy.review.reason}
        hint=""
        kind="text"
        max={120}
        visibleBoundary
        disabled={phase === "pending"}
      />
      <DecisionButtons {...{ operation, canDecline }} />
    </>
  );
}

function DecisionButtons({
  operation,
  canDecline,
}: {
  operation: c.HostOperation | undefined;
  canDecline: boolean;
}) {
  const { approval: copy } = kit.useWords(teamWordsFor).words;
  const accept = useRef<FocusHandle>(null);
  const reject = useRef<FocusHandle>(null);
  const { environment } = kit.useKit();
  const phase = operation?.status;
  const name = operation?.name;
  useLayoutEffect(() => {
    if (!environment.agentMode && phase === "rejected")
      (name === "approval.accept" ? accept : reject).current?.focus();
  }, [phase, name, environment.agentMode]);
  return (
    <kit.KitGrid>
      <kit.KitAction
        part="accept"
        focusRef={accept}
        label={copy.approve}
        contentParts={{}}
        full
        disabled={phase === "pending"}
      />
      <kit.KitAction
        part="reject"
        focusRef={reject}
        label={copy.decline}
        tone="bad"
        kind="quiet"
        contentParts={{}}
        full
        disabled={!canDecline || phase === "pending"}
      />
    </kit.KitGrid>
  );
}
