import { components } from "@lmthing/ui/catalog";
import { actions, banner, facts, field, note, receipt, result, type FlowFixture } from "./frames";

const data = {
  reference: "WO-412",
  technician: "Alex Morgan",
  queue_title: "Work orders",
  empty_line: "No unassigned work requests.",
  subject: "Repair circulation pump",
  scope: "Pump P-12 · North plant · Leaking valve",
  blocker: "Replacement valve due Thursday",
  labor: "25 minutes · 1 valve",
  priority: "High",
  saved_owner: "Unassigned",
  cycle: "Today · 10:00–11:30",
};
const record = (owner = data.technician, priority = data.priority, cycle = data.cycle) =>
  facts([
    ["Reference", data.reference],
    ["Asset", "Pump P-12 · North plant"],
    ["Priority", priority],
    ["Window", cycle],
    ["Owner", owner],
  ]);
const candidates = {
  Choice: {
    question: "Qualified technician",
    options: [
      { title: "Alex Morgan", sub: "Pump certified · Available · 2 open jobs", badge: "On duty" },
      { title: "Sam Rivera", sub: "Pump certified · Available · 1 open job", badge: "On duty" },
    ],
    at: 0,
  },
};
const workQueue = (
  goto: string,
  status: string,
  owner: string,
  priority = data.priority,
  cycle = data.cycle,
) => ({
  WorkQueueRow: {
    rows: [
      {
        title: data.subject,
        recordRef: data.reference,
        status,
        owner,
        due: cycle,
        priority: priority === "Emergency" ? "urgent" : "high",
        action: "Open work order",
        goto,
      },
    ],
  },
  List: {
    rows: [
      {
        title: data.subject,
        meta: `${data.reference} · ${cycle}`,
        fact: `${status} · ${priority}`,
        section: owner,
        goto,
      },
    ],
  },
});
const dispatchReceipt = (owner: string, phase: "waiting" | "received", summary?: string) =>
  receipt(
    data.subject,
    data.reference,
    "Dispatch desk",
    owner,
    phase,
    summary ?? (phase === "waiting" ? "Assigned; not yet acknowledged." : "Acknowledged. Ready to start."),
  );
const closed = {
  settled: true,
  slots: {
    highlight: {
      Success: {
        ...result("Work order closed", "Execution record saved.", "check").Success,
        outcome: "done",
        subject: data.subject,
        receipt: data.reference,
      },
    },
    facts: receipt(
      data.subject,
      data.reference,
      data.technician,
      "Dispatch desk",
      "received",
      "Completed work received.",
    ),
  },
  next: "status",
};

export const assignWorkOrder = {
  data,
  options: {
    intake_triage: "Requester intake and triage",
    structured_execution: "Required checks and sign-off",
    parts_hold: "Parts blocker and reassignment",
    cycle_rollover: "Move incomplete work to next cycle",
    shift_check_in: "Explicit shift check-in",
    assignment_error: "Assignment save fails once",
    unavailable: "Technician goes off duty",
  },
  liveKey: (id) => `${id}/collection/$at`,
  resolveLink: ({ screen, data, option, get, goto, address }) => {
    const value = get(`${screen.id}/collection/field`);
    const edited = typeof value === "string" ? value.trim() : undefined;
    if (screen.id === "create" || screen.id === "intake")
      return { data: { ...data, scope: edited ?? data.scope! } };
    if (screen.id === "triage")
      return { data: { ...data, priority: get("triage/collection/$at") === 1 ? "Emergency" : "High" } };
    if (screen.id === "check_in" && get("check_in/collection/$at") === 1)
      return {
        inspect: "refusal",
        copy: {
          ...data,
          problem: "Checked out. Check in before dispatch can assign this shift.",
          recovery: "check_in",
        },
      };
    if (screen.id === "assign" || screen.id === "reassign") {
      if (!goto) return;
      const row = address.match(/\/r(\d+)(?:\/|$)/)?.[1];
      const selected = screen.components.some(({ c, id }) => id === "collection" && c === "List")
        ? row
          ? Number(row) - 1
          : data.candidate === "Sam Rivera"
            ? 1
            : 0
        : (get(`${screen.id}/collection/$at`) ?? (data.candidate === "Sam Rivera" ? 1 : 0));
      const technician = selected === 1 ? "Sam Rivera" : "Alex Morgan";
      if (goto === screen.id) return { data: { ...data, candidate: technician } };
      if (option === "unavailable" && selected !== 1)
        return {
          inspect: "refusal",
          copy: {
            ...data,
            problem: `${technician} is off duty. Choose an available technician.`,
            recovery: screen.id,
          },
        };
      if (option === "assignment_error" && !data.failed)
        return {
          data: { ...data, failed: "yes" },
          inspect: "error",
          copy: {
            ...data,
            problem: "Assignment not saved. No technician notified.",
            recovery: screen.id,
          },
        };
      return { data: { ...data, technician, saved_owner: technician, previous_owner: data.saved_owner! } };
    }
    if (screen.id === "procedure" && goto === "log_work") {
      const done = [1, 2].every((row) => get(`procedure/collection/r${row}/check`) === true);
      if (!done)
        return {
          inspect: "refusal",
          copy: {
            ...data,
            problem: "Complete both required procedure checks before logging work.",
            recovery: "procedure",
          },
        };
    }
    if (screen.id === "hold") return { data: { ...data, blocker: edited || data.blocker!, held: "yes" } };
    if ((screen.id === "accepted" || screen.id === "waiting_parts") && goto === "execute")
      return { data: { ...data, held: "no" } };
    if (screen.id === "rollover") {
      const cycle = edited ?? "Next week";
      const layouts = workQueue("acknowledge", "Scheduled", data.technician!, data.priority, cycle);
      if (
        !components.List.props.safeParse(layouts.List).success ||
        !components.WorkQueueRow.props.safeParse(layouts.WorkQueueRow).success
      )
        return {
          inspect: "error",
          copy: {
            ...data,
            problem: cycle ? "Shorten the cycle label to fit both work queues." : "Enter a cycle label.",
            recovery: "rollover",
          },
        };
      return { data: { ...data, cycle, rolled: "yes" } };
    }
    if (screen.id === "log_work") return { data: { ...data, labor: edited || data.labor! } };
    if (screen.id === "sign_off" && !edited)
      return {
        inspect: "refusal",
        copy: {
          ...data,
          problem: "Enter the recorded sign-off reference before closing.",
          recovery: "sign_off",
        },
      };
  },
  steps: (current, option, live) => {
    const owner = current.technician!;
    const candidate =
      typeof live === "number"
        ? candidates.Choice.options[live]!.title
        : (current.candidate ?? data.technician);
    const context = note("Keep this reference with the asset and execution record.");
    const details = record(owner, current.priority, current.cycle);
    const report = note(current.scope!);
    const retained =
      current.previous_owner && current.previous_owner !== "Unassigned"
        ? note(`${current.scope}. Handoff: ${current.blocker}; retained ${current.labor}.`)
        : report;
    const available =
      option === "unavailable"
        ? {
            Choice: {
              ...candidates.Choice,
              options: [
                { title: "Alex Morgan", sub: "Pump certified · Off duty · 2 open jobs", badge: "Off duty" },
                candidates.Choice.options[1]!,
              ],
            },
          }
        : candidates;
    const pending = {
      slots: { facts: facts([["Priority", current.priority!]]), summary: dispatchReceipt(owner, "waiting") },
      handoff: "assigned",
    };
    return {
      queue: {
        slots: {
          collection: workQueue(
            option === "intake_triage" ? "intake" : option === "shift_check_in" ? "check_in" : "assign",
            "Unassigned",
            "Dispatch desk",
          ),
        },
        next: "create",
      },
      create: { slots: { collection: field("Scope and priority", current.scope!) }, next: "assign" },
      assign: {
        slots: {
          facts: facts([
            ["Reference", data.reference],
            ["Priority", current.priority!],
          ]),
          collection: {
            ...available,
            Choice: { ...available.Choice, at: candidate === "Sam Rivera" ? 1 : 0 },
            List: {
              rows: available.Choice.options.map(({ title, sub }) => ({
                title,
                meta: sub.split(" · ").slice(0, 2).join(" · "),
                mark: title === candidate ? ("highlight" as const) : ("none" as const),
                badge: title === candidate ? "Selected" : undefined,
                goto: "assign",
              })),
            },
          },
          summary: report,
        },
        next: "dispatched",
      },
      dispatched: pending,
      oversight: {
        slots: {
          collection: workQueue("reassign", "Waiting on parts", owner, current.priority, current.cycle),
          context: note(current.blocker!),
        },
        next: "reassign",
      },
      reassign: {
        hideActions: candidate === owner,
        slots: {
          facts: facts([["Reference", data.reference]]),
          collection: {
            ...available,
            Choice: { ...available.Choice, at: candidate === "Sam Rivera" ? 1 : 0 },
            List: {
              rows: available.Choice.options.map(({ title, sub }) => ({
                title,
                meta:
                  title === owner
                    ? "Pump certified · Current owner"
                    : sub.includes("Off duty")
                      ? "Pump certified · Off duty"
                      : "Pump certified · Ready to transfer",
                mark: title !== owner && title === candidate ? ("highlight" as const) : ("none" as const),
                badge: title !== owner && title === candidate ? "Selected" : undefined,
                goto: title === owner ? undefined : "reassign",
              })),
            },
          },
          context: note(`Retained: ${current.labor}. Procedure progress stays with ${data.reference}.`),
        },
        next: "transferred",
      },
      transferred: {
        slots: {
          facts: facts([["Priority", current.priority!]]),
          summary: receipt(
            data.subject,
            data.reference,
            current.previous_owner ?? data.technician,
            current.previous_owner ? owner : "Sam Rivera",
            "waiting",
            `Ownership saved; ${current.labor} retained. Acknowledgement still due.`,
          ),
        },
        handoff: "assigned",
      },
      assigned: {
        slots: {
          collection: workQueue(
            "acknowledge",
            current.held === "yes" ? "Waiting on parts" : current.rolled ? "Scheduled" : "Dispatched",
            owner,
            current.priority,
            current.cycle,
          ),
        },
      },
      acknowledge: { slots: { facts: details, context: retained }, next: "accepted" },
      accepted: {
        settled: true,
        slots: {
          facts: facts([["Priority", current.priority!]]),
          summary: dispatchReceipt(
            owner,
            "received",
            current.held === "yes"
              ? `On hold: ${current.blocker}. ${current.labor}. Resume when parts arrive.`
              : undefined,
          ),
          actions: {
            Button: { label: current.held === "yes" ? "Resume work" : "Start work", goto: "execute" },
          },
        },
        next: "execute",
      },
      execute: {
        slots: {
          facts: details,
          context: retained,
          actions: actions(
            [
              option === "structured_execution" ? "Required checks" : "Complete work",
              "check",
              option === "structured_execution" ? "procedure" : "completed",
            ],
            [
              option === "cycle_rollover"
                ? "Next cycle"
                : option === "parts_hold"
                  ? "Put on hold"
                  : "Back to queue",
              "clock",
              option === "cycle_rollover" ? "rollover" : option === "parts_hold" ? "hold" : "assigned",
            ],
          ),
        },
      },
      completed: {
        ...closed,
        slots: {
          ...closed.slots,
          facts: receipt(
            data.subject,
            data.reference,
            owner,
            "Dispatch desk",
            "received",
            option === "structured_execution"
              ? `${current.labor}; checks and sign-off recorded.`
              : "Completed work received.",
          ),
        },
      },
      status: { slots: { facts: details, context: note("Completed. Dispatch has the execution record.") } },
      intake: { slots: { collection: field("Asset and issue", current.scope!) }, next: "received" },
      received: {
        slots: {
          facts: facts([["Priority", current.priority!]]),
          summary: receipt(
            data.subject,
            data.reference,
            "Requester",
            "Dispatch desk",
            "received",
            "Awaiting triage; not yet assigned.",
          ),
        },
        handoff: "triage",
      },
      triage: {
        slots: {
          facts: record("Unassigned", current.priority, current.cycle),
          summary: report,
          collection: {
            Choice: {
              question: "Effective priority",
              options: [{ title: "High" }, { title: "Emergency" }],
              at: 0,
            },
          },
          actions: actions(["Triage & assign", "check", "assign"], ["Decline request", "close", "declined"]),
        },
      },
      declined: {
        slots: { facts: details, context: note("Duplicate of WO-410. Follow that work order for updates.") },
      },
      procedure: {
        slots: {
          facts: details,
          collection: {
            Checklist: {
              items: [
                { text: "Isolate pump safely", done: false },
                { text: "Verify repair and restore service", done: false },
              ],
            },
          },
        },
        next: "log_work",
      },
      log_work: {
        slots: {
          collection: field("Labor and parts record", current.labor!),
          facts: { Timer: { label: "Active labor", style: "up", seconds: 1500 } },
        },
        next: "sign_off",
      },
      sign_off: {
        slots: {
          facts: facts([
            ["Reference", data.reference],
            ["Labor / parts", current.labor!],
            ["Procedure", "2 required checks recorded"],
          ]),
          collection: { Field: { label: "Sign-off reference" } },
          context: note("Demo only: reference an existing sign-off, not a captured signature."),
        },
        next: "completed",
      },
      hold: {
        slots: { facts: details, collection: field("Parts blocker", current.blocker!) },
        next: "waiting_parts",
      },
      waiting_parts: {
        slots: {
          facts: details,
          context: note(`Work paused. ${current.blocker}. ${current.labor} retained.`),
        },
        next: "execute",
        handoff: "oversight",
      },
      rollover: {
        slots: { facts: details, collection: field("Next cycle", "Next week"), context },
        next: "assigned",
      },
      check_in: {
        slots: {
          collection: {
            Choice: {
              question: "Shift availability",
              options: [
                { title: "Checked in", sub: "Visible to dispatch" },
                { title: "Checked out", sub: "Unavailable for dispatch" },
              ],
              at: 0,
            },
          },
        },
        next: "assign",
      },
    };
  },
  states: (current) => ({
    empty: {
      slots: { context: note("No unassigned requests. Create work only when needed.") },
      next: "create",
    },
    waiting: {
      slots: {
        facts: facts([["Priority", current.priority!]]),
        summary: dispatchReceipt(current.technician!, "waiting"),
      },
    },
    error: {
      slots: {
        facts: record(current.saved_owner, current.priority, current.cycle),
        context: banner(current.problem ?? "Save failed. Retained work is not synced."),
      },
      next: current.recovery ?? "assign",
    },
    refusal: {
      slots: {
        facts: record(current.saved_owner, current.priority, current.cycle),
        context: note(current.problem ?? "Required skill, availability or closeout evidence is missing."),
      },
      next: current.recovery ?? "assign",
    },
    success: closed,
  }),
} satisfies FlowFixture;
