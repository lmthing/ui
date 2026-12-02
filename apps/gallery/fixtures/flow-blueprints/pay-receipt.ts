import { actions, banner, facts, note, receipt, result, type FlowFixture, type PreviewData } from "./frames";

const sample = {
  payer: "Maya Lin",
  payee: "Roast & Co",
  reference: "PAY-408",
  card: "Visa •••• 4242",
  subtotal: "45.00",
  tax: "4.00",
  tip: "0.00",
  tip_choice: "none",
  total: "$49.00",
  memo: "Coffee beans & pour-over",
  audience: "Private",
  delivery: "Email",
  email: "m***@example.com",
  phone: "•••-•••-0148",
  timestamp: "Tue, 8 Dec at 14:20 GMT",
  refund_time: "Tue, 8 Dec at 14:35 GMT",
  issue: "Item missing from bag",
  error_title: "Payment status uncertain",
};

const money = (amount: number) => `$${amount.toFixed(2)}`;
const baseSubtotal = 45;
const baseTax = 4;

function tipAmountFor(data: PreviewData) {
  const parsed = Number(data.tip ?? sample.tip);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function tipOptions(data: PreviewData) {
  const presets = [
    { id: "none", amount: 0, label: "No tip", sub: `Keep total at ${money(baseSubtotal + baseTax)}` },
    { id: "10", amount: 4.5, label: "10% ($4.50)", sub: `New total: ${money(baseSubtotal + baseTax + 4.5)}` },
    {
      id: "15",
      amount: 6.75,
      label: "15% ($6.75)",
      sub: `New total: ${money(baseSubtotal + baseTax + 6.75)}`,
    },
  ];
  const tipValue = tipAmountFor(data);
  if (data.tip_choice === "custom") {
    const custom = money(tipValue);
    return [
      ...presets,
      {
        id: "custom",
        amount: tipValue,
        label: `Custom (${custom})`,
        sub: `New total: ${money(baseSubtotal + baseTax + tipValue)}`,
      },
    ];
  }
  return presets;
}

const deliveryOptions = [
  { id: "Email", label: "Email", sub: `Send receipt to ${sample.email}` },
  { id: "Text", label: "Text", sub: `Send SMS link to ${sample.phone}` },
  { id: "No receipt", label: "No receipt", sub: "Keep receipt only in your activity" },
];

function lineItems(tipNum: number, total: string) {
  return [
    { title: "Single-origin beans", meta: "1 bag · 250 g", value: "$28.00" },
    { title: "Ceramic pour-over", meta: "1 unit · Matte stone", value: "$17.00" },
    { title: "Tax", value: "$4.00" },
    ...(tipNum > 0 ? [{ title: "Tip", value: money(tipNum) }] : []),
    { title: "Total", value: total, mark: "highlight" as const },
  ];
}

function settledHighlight(total: string) {
  return {
    Success: {
      title: `${total} paid`,
      sub: `Receipt sent to ${sample.email}`,
      icon: "circle_check" as const,
      outcome: "done" as const,
      subject: sample.payee,
      receipt: `${sample.reference} · ${sample.card}`,
    },
    Card: {
      title: `${total} paid to ${sample.payee}`,
      meta: sample.timestamp,
      body: `${sample.reference} · ${sample.card}. Receipt sent to ${sample.email}.`,
      badge: "Paid",
      icon: "circle_check" as const,
    },
  };
}

function settledFacts(total: string) {
  return {
    ...receipt(
      `${total} to ${sample.payee}`,
      sample.reference,
      sample.payer,
      sample.payee,
      "received",
      `Settled via ${sample.card} · ${sample.timestamp}`,
    ),
    ...facts([
      ["Status", "Paid"],
      ["Method", sample.card],
      ["Date", sample.timestamp],
    ]),
  };
}

export const payReceipt = {
  data: sample,
  options: {
    tipping: "Add a tip before paying",
    social_memo: "Add a peer-to-peer note",
    receipt_delivery: "Choose receipt delivery",
    pending_settlement: "Bank transfer pending",
    gateway_timeout: "Connection drops on Pay",
    card_declined: "Card declined",
  },
  resolveLink: ({ screen, data, address, option, get }) => {
    if (screen.id === "select_tip") {
      const scope = "select_tip/collection";
      const collection = screen.components.find(({ id }) => id === "collection");
      const opts = tipOptions(data);
      const index =
        collection?.c === "Chips"
          ? opts.findIndex((_, i) => get(`${scope}/r${i + 1}`) === true)
          : Number(get(`${scope}/$at`) ?? -1);
      const picked = opts[index];
      if (picked) {
        return {
          data: {
            ...data,
            tip_choice: picked.id,
            tip: picked.amount.toFixed(2),
            total: money(baseSubtotal + baseTax + picked.amount),
          },
        };
      }
    }
    if (screen.id === "custom_tip" && address === "custom_tip/actions") {
      const fieldAddress = "custom_tip/collection/field";
      const raw = String(get(`${fieldAddress}/$draft`) ?? get(fieldAddress) ?? "").trim();
      const parsed = Number(raw);
      if (!raw || !Number.isFinite(parsed) || parsed < 0 || parsed > 99.99) {
        const message = "Enter a tip from $0.00 to $99.99.";
        return {
          inspect: "error",
          copy: { ...data, error_title: "Tip not applied", retry_field: "custom_tip", field_error: message },
          fieldError: { address: fieldAddress, message },
        };
      }
      return {
        data: {
          ...data,
          tip_choice: "custom",
          tip: parsed.toFixed(2),
          total: money(baseSubtotal + baseTax + parsed),
        },
      };
    }
    if ((screen.id === "add_memo" || screen.id === "dispute") && address === `${screen.id}/actions`) {
      const fieldAddress = `${screen.id}/collection/field`;
      const raw = String(get(`${fieldAddress}/$draft`) ?? get(fieldAddress) ?? "").trim();
      const invalid = Boolean(get(`${fieldAddress}/$error`));
      if (invalid || !raw) {
        const message = invalid
          ? "Use 40 characters or fewer."
          : screen.id === "add_memo"
            ? "Enter a short payment note."
            : "Describe the issue before submitting.";
        return {
          inspect: "error",
          copy: {
            ...data,
            error_title: screen.id === "add_memo" ? "Note not saved" : "Issue not sent",
            retry_field: screen.id,
            field_error: message,
          },
          fieldError: { address: fieldAddress, message },
        };
      }
      return { data: { ...data, [screen.id === "add_memo" ? "memo" : "issue"]: raw } };
    }
    if (screen.id === "review" && address === "review/actions") {
      if (option === "card_declined") return { inspect: "refusal" };
      if (option === "gateway_timeout" && !data.timeout_checked) {
        return {
          data: { ...data, timeout_checked: "yes" },
          inspect: "error",
          copy: { ...data, error_title: "Payment status uncertain", retry_field: "" },
        };
      }
    }
    if (screen.id === "delivery_choice" && address === "delivery_choice/actions") {
      const scope = "delivery_choice/collection";
      const collection = screen.components.find(({ id }) => id === "collection");
      const index =
        collection?.c === "Chips"
          ? deliveryOptions.findIndex((_, i) => get(`${scope}/r${i + 1}`) === true)
          : Number(get(`${scope}/$at`) ?? -1);
      const picked = deliveryOptions[index];
      if (picked) return { data: { ...data, delivery: picked.id } };
    }
  },
  steps: (data, option) => {
    const tipNum = tipAmountFor(data);
    const total = money(baseSubtotal + baseTax + tipNum);
    const memo = data.memo ?? sample.memo;
    const delivery = data.delivery ?? sample.delivery;
    const issue = data.issue ?? sample.issue;
    const tipChoice = data.tip_choice ?? sample.tip_choice;
    const opts = tipOptions(data);
    const pendingMode = option === "pending_settlement";
    const items = lineItems(tipNum, total);
    const collectedTotal = money(196 + (pendingMode ? 0 : baseSubtotal + baseTax + tipNum));
    const pendingTotal = pendingMode ? total : "$0.00";

    return {
      charge: {
        slots: {
          facts: facts([["Method", sample.card]]),
          collection: {
            List: { rows: items },
            Card: {
              title: `${sample.payee} · ${total}`,
              meta: `${sample.card} · ${sample.audience}`,
              body: memo,
              badge: "Ready",
            },
          },
        },
        next: option === "tipping" ? "select_tip" : option === "social_memo" ? "add_memo" : "review",
      },
      select_tip: {
        caption: "Subtotal before tax and tip: $45.00",
        slots: {
          collection: {
            Chips: { style: "choose", items: opts.map(({ id, label }) => ({ label, on: id === tipChoice })) },
            Choice: {
              at: opts.findIndex(({ id }) => id === tipChoice),
              options: opts.map(({ label, sub }) => ({ title: label, sub })),
            },
          },
          related: { List: { rows: [{ title: "Custom tip", goto: "custom_tip" }] } },
        },
        next: "review",
      },
      custom_tip: {
        slots: {
          collection: {
            Field: {
              kind: "number",
              label: "Tip amount ($)",
              value: tipNum.toFixed(2),
              hint: "Enter 0.00 to 99.99.",
            },
          },
        },
        next: "review",
      },
      add_memo: {
        slots: {
          collection: {
            Field: {
              kind: "text",
              label: "Payment note",
              value: memo,
              hint: "Visible on the shared receipt.",
            },
          },
          facts: facts([
            ["To", sample.payee],
            ["Method", sample.card],
            ["Visibility", sample.audience],
          ]),
        },
        next: "review",
      },
      review: {
        slots: {
          highlight: {
            Card: {
              title: `${total} to ${sample.payee}`,
              meta: sample.card,
              body: `Ref ${sample.reference}. Subtotal $45.00, tax $4.00${tipNum > 0 ? `, tip ${money(tipNum)}` : ""}.`,
              icon: "credit_card",
            },
          },
          facts: facts([
            ["Payee", sample.payee],
            ["Method", sample.card],
            ["Reference", sample.reference],
            ...(option === "social_memo"
              ? ([
                  ["Note", memo],
                  ["Visibility", sample.audience],
                ] as const)
              : []),
            ["Total", total],
          ]),
        },
        next: pendingMode ? "pending" : "confirmed",
      },
      pending: {
        slots: {
          facts: facts([["Method", sample.card]]),
          summary: receipt(
            `${total} to ${sample.payee}`,
            sample.reference,
            sample.payer,
            sample.payee,
            "waiting",
            `${sample.card}. Bank clearing in progress.`,
          ),
          context: note("Pending — final amount may update when settled. Do not pay a second time."),
        },
        handoff: "payee_detail",
      },
      confirmed: {
        settled: true,
        slots: {
          highlight: settledHighlight(total),
          facts: settledFacts(total),
        },
        next: option === "receipt_delivery" ? "delivery_choice" : "receipt_detail",
      },
      delivery_choice: {
        slots: {
          summary: note(`Choose how to receive your copy of receipt ${sample.reference}.`),
          collection: {
            Choice: {
              at: deliveryOptions.findIndex(({ id }) => id === delivery),
              options: deliveryOptions.map(({ label, sub }) => ({ title: label, sub })),
            },
            Chips: {
              style: "choose",
              items: deliveryOptions.map(({ id, label }) => ({ label, on: id === delivery })),
            },
          },
        },
        next: "delivery_saved",
      },
      delivery_saved: {
        settled: true,
        slots: {
          facts: facts([["Method", sample.card]]),
          summary: receipt(
            `${total} to ${sample.payee}`,
            sample.reference,
            sample.payer,
            sample.payee,
            "received",
            `Delivery: ${delivery}`,
          ),
          context: note(
            delivery === "No receipt"
              ? "No email or SMS will be sent. Your receipt stays saved here."
              : `Sent via ${delivery.toLowerCase()} to ${delivery === "Email" ? sample.email : sample.phone}.`,
          ),
        },
        next: "receipt_detail",
      },
      receipt_detail: {
        settled: true,
        caption: `${sample.payee} · ${total} · ${sample.reference}`,
        slots: {
          facts: facts([
            ["Method", sample.card],
            option === "social_memo" ? ["Note", memo] : ["Delivery", delivery],
          ]),
          related: {
            List: {
              rows: [
                {
                  title: tipNum > 0 ? "Order, tax & tip" : "Order & tax ($4.00)",
                  value: total,
                  mark: "highlight" as const,
                },
              ],
            },
            FileList: {
              files: [
                {
                  fileRef: "receipt_pay_408",
                  name: `Receipt-${sample.reference}.pdf`,
                  ext: "pdf",
                  sizeBytes: 42000,
                  pages: 1,
                  status: "ready",
                  goto: "receipt_shared",
                },
              ],
            },
            Timeline: {
              style: "history",
              items: [
                { time: "14:19", title: "Authorized", done: true },
                { time: "14:20", title: "Payment settled", done: true, tone: "good" },
              ],
            },
          },
          actions: actions(
            ["Share receipt", "share", "receipt_shared"],
            ["Report an issue", "alert", "dispute"],
          ),
        },
        handoff: "ledger",
      },
      receipt_shared: {
        settled: true,
        slots: {
          facts: facts([["Method", sample.card]]),
          summary: receipt(
            `${total} to ${sample.payee}`,
            sample.reference,
            sample.payer,
            sample.payee,
            "received",
            `Shared copy of ${sample.reference}`,
          ),
          context: note(
            `Shared receipt ${sample.reference} for ${total}. Card digits stay masked (${sample.card}).`,
          ),
        },
        handoff: "ledger",
      },
      dispute: {
        slots: {
          collection: {
            Field: {
              kind: "text",
              label: "Issue details",
              value: issue,
              hint: "Describe what went wrong with this charge.",
            },
          },
          facts: facts([
            ["Reference", sample.reference],
            ["Payee", sample.payee],
            ["Amount", total],
            ["Method", sample.card],
          ]),
        },
        next: "dispute_sent",
      },
      dispute_sent: {
        slots: {
          facts: facts([["Method", sample.card]]),
          summary: receipt(`${total} issue`, sample.reference, sample.payer, sample.payee, "waiting", issue),
          context: note(
            `Original charge ${sample.reference} stays recorded while ${sample.payee} reviews your issue.`,
          ),
        },
        handoff: "payee_detail",
      },
      ledger: {
        slots: {
          summary: {
            Stats: {
              period: "Today",
              tiles: [
                { label: "Collected", value: collectedTotal },
                { label: "Pending", value: pendingTotal },
              ],
            },
          },
          collection: {
            List: {
              rows: [
                {
                  title: sample.payer,
                  meta: `${total} · ${pendingMode ? "Pending" : "Paid"} · ${sample.card}`,
                  ...(pendingMode ? { tone: "warn" as const } : {}),
                  goto: "payee_detail",
                },
                {
                  title: "Noah Patel",
                  meta: "$32.00 · Paid · MC •••• 1881",
                  trail: "none" as const,
                },
              ],
            },
            Card: {
              title: `${sample.payer} · ${total}`,
              meta: sample.reference,
              body: `${sample.card} · ${pendingMode ? "Pending settlement" : "Settled " + sample.timestamp}`,
              badge: pendingMode ? "Pending" : "Paid",
              tone: pendingMode ? ("warn" as const) : ("good" as const),
              goto: "payee_detail",
            },
          },
        },
      },
      payee_detail: {
        caption: `${pendingMode ? "Pending" : "Paid"} · ${sample.payer} · ${total}`,
        slots: {
          facts: facts([
            ["Status", pendingMode ? "Pending" : "Paid"],
            ["Method", sample.card],
          ]),
          related: {
            List: {
              rows: [
                { title: "Coffee beans & pour-over", value: "$45.00" },
                { title: tipNum > 0 ? "Tax & tip" : "Tax", value: money(4 + tipNum) },
              ],
            },
          },
          actions: pendingMode
            ? actions(["Mark paid", "check", "confirmed"], ["Send reminder", "mail", "receipt_resent"])
            : actions(
                ["Resend receipt", "receipt", "receipt_resent"],
                ["Issue refund", "undo", "refund_review"],
              ),
        },
      },
      receipt_resent: {
        settled: true,
        slots: {
          facts: facts([["Method", sample.card]]),
          summary: receipt(
            `${total} to ${sample.payee}`,
            sample.reference,
            sample.payee,
            sample.payer,
            "received",
            `Copy sent to ${sample.email}`,
          ),
          context: note(`Resent receipt ${sample.reference} without modifying the recorded payment.`),
        },
      },
      refund_review: {
        slots: {
          facts: facts([
            ["Original charge", total],
            ["Refund amount", total],
            ["Destination", sample.card],
            ["Reference", sample.reference],
          ]),
          context: note(
            `Refunds ${total} to ${sample.card} and keeps original payment ${sample.reference} in the ledger.`,
          ),
        },
        next: "refunded",
      },
      refunded: {
        settled: true,
        slots: {
          highlight: result("Refund issued", `Refunded ${total} to ${sample.card}.`, "undo"),
          facts: receipt(
            `${total} refund`,
            sample.reference,
            sample.payee,
            sample.payer,
            "received",
            `Refunded ${sample.refund_time} · ${sample.card}`,
          ),
        },
      },
    };
  },
  states: (data) => {
    const tipNum = tipAmountFor(data);
    const total = money(baseSubtotal + baseTax + tipNum);
    return {
      empty: { next: "charge" },
      waiting: {
        slots: {
          facts: facts([["Method", sample.card]]),
          summary: receipt(
            `${total} to ${sample.payee}`,
            sample.reference,
            sample.payer,
            sample.payee,
            "waiting",
            `${sample.card}. Clearing in progress.`,
          ),
          context: note("Pending — final amount may update when settled."),
        },
      },
      error: data.retry_field
        ? {
            slots: {
              facts: facts([
                ["Reference", sample.reference],
                ["Payee", sample.payee],
              ]),
              context: banner(data.field_error!),
            },
            next: data.retry_field,
          }
        : {
            slots: {
              facts: facts([
                ["Reference", sample.reference],
                ["Payee", sample.payee],
                ["Amount", total],
                ["Method", sample.card],
              ]),
              context: banner("Network timed out. Check status before retrying so you aren't charged twice."),
            },
            next: "review",
          },
      refusal: {
        settled: true,
        slots: {
          facts: facts([
            ["Reference", sample.reference],
            ["Method", sample.card],
            ["Amount", total],
          ]),
          context: note("Card declined — no charge was made. Choose another payment method to continue."),
        },
      },
      success: {
        settled: true,
        slots: {
          highlight: settledHighlight(total),
          facts: settledFacts(total),
        },
        next: "receipt_detail",
      },
    };
  },
} satisfies FlowFixture;
