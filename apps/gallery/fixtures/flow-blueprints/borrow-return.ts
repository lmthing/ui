import { actions, banner, facts, field, note, receipt, result, type FlowFixture } from "./frames";

const sample = {
  item: "Cordless drill",
  unit: "DR-24",
  borrower: "Amira Shah",
  lender: "Tool desk",
  reference: "LN-284",
  pickup: "Thu, 10 Dec · 4–6 pm",
  due: "Mon, 14 Dec · 6 pm",
  location: "North branch",
  drop_off: "North branch return locker 3",
  damage: "Chuck slips under load",
  error_title: "Return not saved",
};
const unit = `${sample.item} · ${sample.unit}`;
const charger = "Charger · CH-24";
const identity = [
  ["Item", unit],
  ["Loan reference", sample.reference],
] as const;
const equipment = {
  List: {
    rows: [
      { title: unit, meta: "Drill and case" },
      { title: charger, meta: "Matched accessory" },
    ],
  },
};
const initialCondition = "Chuck held bit during pickup check";
const loanFacts = facts([...identity, ["Borrower", sample.borrower], ["Due back", sample.due]]);
const returnDetails = facts([...identity, ["At hand-out", initialCondition]]);
const pending = (summary?: string) =>
  receipt(sample.item, sample.reference, sample.borrower, sample.lender, "waiting", summary);
const confirmed = (summary: string, returning = true) =>
  receipt(
    unit,
    sample.reference,
    returning ? sample.borrower : sample.lender,
    returning ? sample.lender : sample.borrower,
    "received",
    summary,
  );
const cleanReturn = {
  settled: true,
  slots: {
    highlight: result("Checked in", "All items received in good condition.", "package"),
    facts: confirmed(sample.location),
  },
};

export const borrowReturn = {
  data: sample,
  options: {
    custody_only: "Custody only · external fee review",
    direct_handoff: "Prepare at pickup",
    documented_drop_off: "Document a locker return",
    partial_return: "Return the charger first",
    return_save_error: "Connection drops at check-in",
    pickup_refused: "Pickup cannot go ahead",
  },
  resolveLink: ({ screen, data, option, address, get }) => {
    if (screen.id === "hand_out" && address === "hand_out/actions" && option === "pickup_refused")
      return { inspect: "refusal" };
    if (
      screen.id === "condition" &&
      address === "condition/actions/r1" &&
      option === "return_save_error" &&
      !data.return_failed
    )
      return { data: { ...data, return_failed: "yes" }, inspect: "error" };
    if ((screen.id === "flag_damage" || screen.id === "drop_off") && address === `${screen.id}/actions`) {
      const fieldAddress = `${screen.id}/collection/field`;
      const value = get(`${fieldAddress}/$draft`) ?? get(fieldAddress);
      if (typeof value === "string") {
        const text = value.trim();
        const invalid = Boolean(get(`${fieldAddress}/$error`));
        if (invalid || !text)
          return {
            inspect: "error",
            copy: {
              ...data,
              error_title: screen.id === "drop_off" ? "Drop-off not sent" : sample.error_title,
              retry_field: screen.id,
              field_error: invalid
                ? "Use 40 characters or fewer."
                : screen.id === "drop_off"
                  ? "Enter the drop-off location."
                  : "Describe the damage before checking in.",
            },
          };
        return {
          data: { ...data, [screen.id === "flag_damage" ? "damage" : "drop_off"]: text },
        };
      }
    }
  },
  steps: ({ damage = sample.damage, drop_off = sample.drop_off }, option) => ({
    browse: {
      slots: {
        collection: {
          List: {
            rows: [
              { title: sample.item, meta: `${sample.location} · Available`, goto: "reserve" },
              { title: "Orbital sander", meta: "On loan", trail: "none" },
            ],
          },
          Card: {
            title: sample.item,
            meta: sample.location,
            body: "Drill, case and charger. Pick up at the tool desk.",
            badge: "Available",
            goto: "reserve",
          },
        },
      },
    },
    reserve: {
      slots: {
        facts: facts([
          ["Item", sample.item],
          ["Pickup", sample.pickup],
          ["Location", sample.location],
          ["Due back", sample.due],
        ]),
      },
      next: "reserved",
    },
    reserved: {
      slots: {
        facts: facts([["Borrower", sample.borrower]]),
        summary: pending(`${sample.pickup}, ${sample.location}. The item has not been handed out.`),
      },
      handoff: option === "direct_handoff" ? "hand_out" : "prepare",
    },
    prepare: {
      slots: {
        summary: note("Set aside this copy with its case and charger."),
        facts: facts([
          ["Loan reference", sample.reference],
          ["Borrower", sample.borrower],
          ["Pickup", sample.pickup],
        ]),
        related: equipment,
      },
      next: "ready",
    },
    ready: {
      slots: {
        facts: facts([["Borrower", sample.borrower]]),
        summary: receipt(
          unit,
          sample.reference,
          sample.lender,
          sample.borrower,
          "waiting",
          `Collect at ${sample.location}, ${sample.pickup}. Bring your loan reference.`,
        ),
      },
      handoff: "hand_out",
    },
    hand_out: {
      slots: {
        facts: facts([
          ["Loan reference", sample.reference],
          ["Borrower", sample.borrower],
          ["Due back", sample.due],
          ["At hand-out", initialCondition],
        ]),
        related: equipment,
      },
      next: option === "documented_drop_off" ? "on_loan_drop_off" : "on_loan",
    },
    on_loan: {
      slots: {
        facts: facts([["Borrower", sample.borrower]]),
        summary: confirmed(`Return by ${sample.due} to ${sample.location}.`, false),
      },
      settled: true,
      handoff: option === "partial_return" ? "partial_check_in" : "check_in",
    },
    on_loan_drop_off: {
      slots: {
        facts: facts([["Borrower", sample.borrower]]),
        summary: confirmed(`Use the return locker at ${sample.location} by ${sample.due}.`, false),
      },
      settled: true,
      next: "drop_off",
    },
    drop_off: {
      slots: { collection: field("Drop-off location", drop_off), facts: loanFacts },
      next: "drop_off_sent",
    },
    drop_off_sent: {
      slots: {
        facts: facts([["Borrower", sample.borrower]]),
        summary: pending(`${drop_off}. Receipt not confirmed.`),
      },
      handoff: "check_in",
    },
    check_in: {
      slots: {
        facts:
          option === "documented_drop_off"
            ? facts([...identity, ["Reported drop-off", drop_off]])
            : loanFacts,
        related:
          option === "partial_return" ? { List: { rows: equipment.List.rows.slice(0, 1) } } : equipment,
      },
      next: "condition",
    },
    partial_check_in: {
      slots: {
        facts: loanFacts,
        related: {
          List: {
            rows: [
              { title: charger, meta: "Received · Good condition" },
              { title: unit, meta: "Still out · With case" },
            ],
          },
        },
      },
      next: "partial_received",
    },
    partial_received: {
      slots: {
        facts: facts([["Borrower", sample.borrower]]),
        summary: receipt(
          charger,
          sample.reference,
          sample.borrower,
          sample.lender,
          "received",
          `Charger checked in. Drill and case still due ${sample.due}.`,
        ),
      },
      handoff: "check_in",
    },
    condition: {
      slots: {
        facts: facts([["Borrower", sample.borrower]]),
        highlight: {
          Card: {
            title: unit,
            meta: `Loan ${sample.reference}`,
            body: `At hand-out: ${initialCondition}. Return not yet recorded.`,
          },
        },
        actions: actions(
          ["Log clean return", "check", "returned"],
          ["Record damage", "wrench", "flag_damage"],
        ),
      },
    },
    flag_damage: {
      slots: { collection: field("Observed damage", damage), facts: returnDetails },
      next: "damage_held",
    },
    returned: cleanReturn,
    damage_held: {
      settled: true,
      slots: {
        facts: facts([["At return", damage]]),
        summary: confirmed("Check-in recorded. Condition review pending."),
        context: note("The loan is closed. The drill cannot be borrowed while it is under review."),
      },
      ...(option === "custody_only" ? {} : { handoff: "review_damage" }),
    },
    review_damage: {
      slots: {
        facts: facts([...identity, ["At hand-out", initialCondition], ["At return", damage]]),
        context: note("Already checked in. Review its condition before making it available again."),
      },
      next: "damage_reviewed",
    },
    damage_reviewed: {
      settled: true,
      slots: {
        highlight: result("Held for repair", "Unavailable for new loans.", "wrench"),
        facts: confirmed(damage),
      },
    },
  }),
  states: (data) => ({
    empty: { next: "browse" },
    waiting: { slots: { facts: facts([["Borrower", sample.borrower]]), summary: pending() } },
    error: data.retry_field
      ? {
          slots: {
            facts: facts(identity),
            context: banner(data.field_error!),
          },
          next: data.retry_field,
        }
      : {
          slots: {
            facts: returnDetails,
            context: banner("The connection dropped. Check-in has not been recorded."),
          },
          next: "condition",
        },
    refusal: {
      settled: true,
      slots: {
        facts: facts(identity),
        context: note("The tool did not pass its pickup safety check. No loan was opened."),
      },
    },
    success: cleanReturn,
  }),
} satisfies FlowFixture;
