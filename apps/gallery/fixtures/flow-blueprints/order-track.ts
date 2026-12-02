import {
  actions,
  banner,
  facts,
  field,
  note,
  receipt,
  result,
  type FlowFixture,
  type PreviewData,
} from "./frames";

const sample = {
  order: "Oat latte & sourdough",
  merchant: "Harbor Roasters",
  customer: "Maya Lin",
  courier: "Nadia Patel",
  vehicle: "Blue e-bike",
  reference: "OR-518",
  eta: "12–17 min",
  eta_clock: "7:14 PM",
  stops_away: "2",
  drop_off: "Leave at front porch",
  courier_note: "Gate code 1940# — front porch table.",
  subtotal: "$24.00",
  tip: "20% ($4.80)",
  cancel_reason: "Sourdough loaf sold out this afternoon",
  tracking_number: "PP450981",
  error_title: "Live tracking paused",
  error_action: "Refresh status",
};

const tipOptions = [
  { id: "15", chip: "15% ($3.60)", title: "15% ($3.60)", sub: "Standard courier tip on $24.00 subtotal." },
  { id: "20", chip: "20% ($4.80)", title: "20% ($4.80)", sub: "Recommended courier tip on $24.00 subtotal." },
  { id: "25", chip: "25% ($6.00)", title: "25% ($6.00)", sub: "Extra thanks for careful delivery." },
  { id: "none", chip: "No tip", title: "No tip", sub: "Submit your rating without adding a tip." },
] as const;

const cancelReasons = [
  { title: "Item out of stock", sub: "Sourdough loaf sold out this afternoon" },
  { title: "Kitchen closed early", sub: "No staff available to prepare this order" },
  { title: "Address undeliverable", sub: "Courier cannot reach the delivery pin" },
] as const;

const itemized = {
  List: {
    rows: [
      { title: "Oat latte", meta: "Whole milk · Hot", value: "$5.50" },
      { title: "Sourdough loaf", meta: "Half loaf · Sliced", value: "$18.50" },
    ],
  },
};

const deliveredProof = (
  reference: string,
  merchant: string,
  customer: string,
  dropOff: string,
  tipLine?: string,
) => ({
  settled: true,
  slots: {
    highlight: result(
      "Delivered at 7:12 PM",
      tipLine ? `Drop-off: ${dropOff}. Tip: ${tipLine}.` : `Left at front porch · Proof photo saved.`,
      "package",
    ),
    facts: {
      ...receipt(
        sample.order,
        reference,
        merchant,
        customer,
        "received",
        `Delivered at 7:12 PM. ${dropOff}.`,
      ),
      ...facts([
        ["Reference", reference],
        ["Delivered", "7:12 PM"],
        ["Drop-off", dropOff],
      ]),
    },
    related: itemized,
  },
});

export const orderTrack = {
  data: sample,
  options: {
    courier_contact: "Courier contact shortcuts",
    post_delivery_tip: "Rate and tip after delivery",
    multi_order_hub: "Import a tracking number",
    stale_feed: "Live location pauses",
    merchant_cancel: "Merchant cannot fulfill",
  },
  resolveLink: ({ screen, data, option, address, get }) => {
    if (screen.id === "fulfillment_detail" && address === "fulfillment_detail/actions/r1") {
      if (option === "stale_feed" && !data.feed_recovered) {
        return {
          data: { ...data, dispatched: "yes", feed_recovered: "yes" },
          inspect: "error",
          copy: {
            ...data,
            error_title: "Live tracking paused",
            error_action: "Refresh status",
            retry_step: "live_tracking",
          },
        };
      }
      return { data: { ...data, dispatched: "yes" } };
    }
    if (screen.id === "add_tracking" && address === "add_tracking/actions") {
      const fieldAddress = "add_tracking/collection/field";
      const raw = String(get(`${fieldAddress}/$draft`) ?? get(fieldAddress) ?? "").trim();
      if (!raw || raw.length > 24) {
        const message = !raw ? "Enter a carrier tracking number." : "Use 24 characters or fewer.";
        return {
          inspect: "error",
          copy: {
            ...data,
            error_title: "Tracking number needed",
            error_action: "Return to tracking",
            retry_step: "add_tracking",
            field_error: message,
          },
          fieldError: { address: fieldAddress, message },
        };
      }
      return { data: { ...data, reference: raw, merchant: "Parcel Post", dispatched: "yes" } };
    }
    if (screen.id === "contact_courier" && address === "contact_courier/actions") {
      const fieldAddress = "contact_courier/collection/field";
      const raw = String(get(`${fieldAddress}/$draft`) ?? get(fieldAddress) ?? "").trim();
      if (!raw || raw.length > 40) {
        const message = !raw ? "Enter a message for your courier." : "Use 40 characters or fewer.";
        return {
          inspect: "error",
          copy: {
            ...data,
            error_title: "Message not sent",
            error_action: "Edit message",
            retry_step: "contact_courier",
            field_error: message,
          },
          fieldError: { address: fieldAddress, message },
        };
      }
      return { data: { ...data, courier_note: raw, note_sent: "yes" } };
    }
    if (screen.id === "live_tracking_contact" && address === "live_tracking_contact/actions/r2") {
      return { data: { ...data, courier_note: "Masked call requested for gate entry." } };
    }
    if (screen.id === "cancel_reason" && address === "cancel_reason/actions") {
      const collection = screen.components.find(({ id }) => id === "collection")!;
      let reason = data.cancel_reason ?? sample.cancel_reason;
      if (collection.c === "Field") {
        const fieldAddress = "cancel_reason/collection/field";
        const raw = String(get(`${fieldAddress}/$draft`) ?? get(fieldAddress) ?? "").trim();
        if (!raw || raw.length > 40) {
          const message = !raw ? "Enter a reason before cancelling." : "Use 40 characters or fewer.";
          return {
            inspect: "error",
            copy: {
              ...data,
              error_title: "Cancellation incomplete",
              error_action: "Return to reason",
              retry_step: "cancel_reason",
              field_error: message,
            },
            fieldError: { address: fieldAddress, message },
          };
        }
        reason = raw;
      } else {
        const index = Number(get("cancel_reason/collection/$at") ?? 0);
        reason = cancelReasons[index]?.sub ?? reason;
      }
      return {
        data: { ...data, cancel_reason: reason },
        inspect: "refusal",
        copy: { ...data, cancel_reason: reason },
      };
    }
    if (screen.id === "rate_and_tip" && address === "rate_and_tip/actions") {
      const collection = screen.components.find(({ id }) => id === "collection")!;
      const index =
        collection.c === "Chips"
          ? tipOptions.findIndex((_, i) => get(`rate_and_tip/collection/r${i + 1}`) === true)
          : Number(get("rate_and_tip/collection/$at") ?? 1);
      const chosen = tipOptions[index >= 0 ? index : 1]!;
      return { data: { ...data, tip: chosen.chip } };
    }
  },
  steps: (data: PreviewData, option: string) => {
    const {
      merchant = sample.merchant,
      reference = sample.reference,
      courier = sample.courier,
      vehicle = sample.vehicle,
      eta = sample.eta,
      eta_clock = sample.eta_clock,
      stops_away = sample.stops_away,
      drop_off = sample.drop_off,
      courier_note = sample.courier_note,
      tip = sample.tip,
      cancel_reason = sample.cancel_reason,
      tracking_number = sample.tracking_number,
      dispatched,
      note_sent,
    } = data;

    const trackingStep = option === "courier_contact" ? "live_tracking_contact" : "live_tracking";
    const activeGoto = dispatched ? trackingStep : "order_placed";
    const stageLabel = dispatched ? "On the way" : "Order placed";
    const statusBadge = dispatched ? eta : "Placed";
    const etaFrame = {
      Banner: { text: `Arriving in ${eta} · By ${eta_clock}`, icon: "clock" },
      Stats: {
        tiles: [
          { label: "Stops away", value: stops_away, unit: "stops" },
          { label: "Stage", value: "3", unit: "of 4" },
        ],
      },
    };
    const trackerCard = {
      Card: {
        title: `${courier} · On the way`,
        meta: `${reference} · ${vehicle}`,
        body: `${sample.order}. Drop-off: ${drop_off}.`,
        badge: eta,
      },
      ...receipt(
        sample.order,
        reference,
        merchant,
        sample.customer,
        "waiting",
        `Last scan 7:06 PM · ${eta}.`,
      ),
    };

    return {
      orders_hub: {
        slots: {
          summary: {
            Banner: {
              text: dispatched
                ? `${merchant} · Arriving in ${eta}`
                : `${merchant} · Order placed (${reference})`,
              icon: "truck",
              goto: activeGoto,
            },
            Stats: {
              tiles: [
                { label: "Active", value: "1" },
                { label: "Arriving today", value: "1" },
              ],
            },
          },
          collection: {
            List: {
              rows: [
                {
                  section: "Active orders",
                  title: merchant,
                  meta: `${sample.order} · ${stageLabel}`,
                  badge: statusBadge,
                  goto: activeGoto,
                },
                {
                  section: "Past orders",
                  title: "Corner Bakery",
                  meta: "Delivered · 28 Nov",
                  badge: "Delivered",
                },
              ],
            },
            Card: {
              title: merchant,
              meta: `${reference} · ${stageLabel}`,
              body: `${sample.order}. ${drop_off}.`,
              badge: statusBadge,
              goto: activeGoto,
            },
          },
          related: {
            List: {
              rows: [
                { title: "Add tracking number", meta: "Import a carrier reference", goto: "add_tracking" },
              ],
            },
          },
        },
      },
      add_tracking: {
        slots: {
          collection: {
            Field: {
              kind: "text",
              label: "Tracking number",
              value: tracking_number,
              hint: "Enter the carrier reference from your receipt.",
            },
          },
        },
        next: "live_tracking",
      },
      order_placed: {
        slots: {
          facts: facts([
            ["Order", reference],
            ["Merchant", merchant],
          ]),
          summary: receipt(
            sample.order,
            reference,
            sample.customer,
            merchant,
            "waiting",
            `Order placed. Waiting for ${merchant} to start preparing.`,
          ),
        },
        handoff: "fulfillment_queue",
      },
      fulfillment_queue: {
        slots: {
          summary: {
            Stats: {
              tiles: [
                { label: "Open orders", value: "2" },
                { label: "New", value: "1" },
              ],
            },
          },
          collection: {
            List: {
              rows: [
                {
                  title: `${reference} · ${sample.customer}`,
                  meta: "Delivery · 4 min waiting",
                  badge: "New",
                  goto: "fulfillment_detail",
                },
                {
                  title: "OR-519 · Samira Noor",
                  meta: "Pickup · 1 min waiting",
                  badge: "Preparing",
                },
              ],
            },
            Card: {
              title: `${reference} · ${sample.customer}`,
              meta: "Delivery · 4 min waiting",
              body: `${sample.order}. ${drop_off}.`,
              badge: "New",
              goto: "fulfillment_detail",
            },
          },
        },
      },
      fulfillment_detail: {
        slots: {
          facts: facts([
            ["Order", reference],
            ["Customer", sample.customer],
            ["Drop-off", drop_off],
            ["Courier", courier],
          ]),
          related: itemized,
          actions: actions(
            ["Mark dispatched", "truck", trackingStep],
            ["Cannot fulfill", "alert", "cancel_reason"],
          ),
        },
      },
      cancel_reason: {
        slots: {
          collection: {
            Choice: { at: 0, options: [...cancelReasons] },
            ...field("Cancellation reason", cancel_reason),
          },
          facts: facts([
            ["Order", reference],
            ["Customer", sample.customer],
            ["Items", sample.order],
          ]),
        },
        next: "orders_hub",
      },
      live_tracking: {
        slots: {
          summary: etaFrame,
          facts: facts([
            ["Order", reference],
            ["Merchant", merchant],
          ]),
          highlight: trackerCard,
          context: note("1 stop ahead of you. Drop-off preference: Leave at front porch."),
          related: {
            Timeline: {
              style: "history",
              items: [
                { time: "6:55 PM", title: "Order placed", meta: merchant, status: "Done", done: true },
                {
                  time: "7:01 PM",
                  title: "Order packed",
                  meta: "2 items verified",
                  status: "Done",
                  done: true,
                },
                {
                  time: "7:06 PM",
                  title: "Out for delivery",
                  meta: `${courier} · ${vehicle}`,
                  status: "Current",
                  done: false,
                },
              ],
            },
            ...itemized,
          },
        },
        handoff: "confirm_handoff",
      },
      live_tracking_contact: {
        slots: {
          summary: etaFrame,
          facts: facts([
            ["Order", reference],
            ["Merchant", merchant],
          ]),
          highlight: trackerCard,
          context: note(
            note_sent ? `Sent to ${courier}: ${courier_note}` : `${courier} (${vehicle}) · ${courier_note}`,
          ),
          actions: actions(
            ["Message courier", "message", "contact_courier"],
            ["Call courier", "phone", "live_tracking_contact"],
          ),
        },
        handoff: "confirm_handoff",
      },
      contact_courier: {
        slots: {
          facts: facts([
            ["Courier", courier],
            ["Vehicle", vehicle],
            ["Order", reference],
          ]),
          collection: field("Note for courier", courier_note),
        },
        next: "live_tracking_contact",
      },
      confirm_handoff: {
        slots: {
          facts: facts([
            ["Order", reference],
            ["Customer", sample.customer],
            ["Drop-off", drop_off],
            ["Proof", "Front porch photo saved"],
          ]),
        },
        next: option === "post_delivery_tip" ? "delivered_tip" : "delivered",
      },
      delivered: deliveredProof(reference, merchant, sample.customer, drop_off),
      delivered_tip: {
        ...deliveredProof(reference, merchant, sample.customer, drop_off),
        next: "rate_and_tip",
      },
      rate_and_tip: {
        slots: {
          facts: facts([
            ["Courier", courier],
            ["Subtotal", sample.subtotal],
            ["Delivered", "7:12 PM"],
          ]),
          collection: {
            Chips: {
              style: "choose",
              items: tipOptions.map(({ chip, id }) => ({ label: chip, on: id === "20" })),
            },
            Choice: {
              at: 1,
              options: tipOptions.map(({ title, sub }) => ({ title, sub })),
            },
          },
        },
        next: "rating_saved",
      },
      rating_saved: {
        settled: true,
        slots: {
          highlight: result("Thank you for rating", `Tip saved: ${tip} for ${courier}.`, "star"),
          facts: receipt(sample.order, reference, merchant, sample.customer, "received", `Tip: ${tip}.`),
        },
      },
    };
  },
  states: (data: PreviewData) => {
    const reference = data.reference ?? sample.reference;
    const merchant = data.merchant ?? sample.merchant;
    return {
      empty: { next: "add_tracking" },
      waiting: {
        slots: {
          summary: receipt(sample.order, reference, sample.customer, merchant, "waiting"),
          facts: facts([
            ["Order", reference],
            ["Merchant", merchant],
            ["Items", sample.order],
          ]),
        },
      },
      error: {
        slots: {
          summary: banner(
            data.field_error ?? "Last confirmed stage: Out for delivery at 7:06 PM. Tap refresh to retry.",
          ),
          facts: data.field_error
            ? facts([
                ["Order", reference],
                ["Merchant", merchant],
                ["Items", sample.order],
              ])
            : facts([
                ["Order", reference],
                ["Last stage", "Out for delivery"],
                ["Last updated", "7:06 PM"],
              ]),
        },
        next: data.retry_step ?? "live_tracking",
      },
      refusal: {
        settled: true,
        slots: {
          facts: facts([
            ["Order", reference],
            ["Merchant", merchant],
            ["Refund", "Full refund to original card"],
          ]),
          context: banner(`Order cancelled: ${data.cancel_reason ?? sample.cancel_reason}.`),
        },
      },
      success: deliveredProof(reference, merchant, sample.customer, data.drop_off ?? sample.drop_off),
    };
  },
} satisfies FlowFixture;
