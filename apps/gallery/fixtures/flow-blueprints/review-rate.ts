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
  reference: "RV-308",
  subject: "Harbor Loft stay",
  reviewer: "Maya Lin",
  host: "Sam Patel",
  stay_dates: "29 Nov – 2 Dec",
  rating: "0",
  tag_prompt: "What stood out?",
  tags: "",
  subcategory: "Cleanliness & comfort",
  draft: "",
  private_draft: "",
  tip_choice: "none",
  tip_amount: "0.00",
  reply_draft: "",
  review_submitted: "no",
  empty_title: "Nothing to review",
  empty_line: "No completed stays left to rate.",
  waiting_line: "Sealed until Sam Patel submits or 14 days pass.",
  error_title: "Review not posted",
  error_action: "Return to draft",
};

const clipOneLine = (value: string, max: number) =>
  value
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, max);

const positiveChips = ["Spotless", "Easy check-in", "Great host", "Quiet sleep"] as const;
const issueChips = ["Late check-in", "Noise outside", "Cleanliness", "Missing item"] as const;

const positiveChoices = [
  { title: "Spotless space", sub: "Everything was clean and ready on arrival", badge: "Highlight" },
  { title: "Smooth check-in", sub: "Clear instructions and timely access" },
  { title: "Responsive host", sub: "Helpful communication before and during the stay" },
] as const;

const issueChoices = [
  { title: "Check-in delay", sub: "Access instructions arrived late or unclear", badge: "Issue" },
  { title: "Cleanliness gap", sub: "Areas needed extra cleaning before arrival" },
  { title: "Noise disturbance", sub: "Outside or building noise affected sleep" },
] as const;

const tipPresets = [
  { id: "none", chip: "No tip", title: "No tip", sub: "Submit rating without a tip", amount: 0 },
  { id: "5", chip: "$5 tip", title: "$5 tip", sub: "Standard thank-you on $48.00 ride", amount: 5 },
  { id: "10", chip: "$10 tip", title: "$10 tip", sub: "Generous thank-you on $48.00 ride", amount: 10 },
] as const;

function selectedOutcomeStep(option: string) {
  if (option === "double_blind") return "blind_hold";
  if (option === "moderation_queue") return "moderation_hold";
  return "published";
}

function nextAfterPrompt(option: string) {
  return option === "subcategory_ratings" ? "sub_ratings" : "tags";
}

function nextAfterTags(option: string) {
  if (option === "subcategory_ratings") return "sub_ratings";
  if (option === "post_service_tip") return "add_tip";
  return "write";
}

function nextAfterWrite(option: string) {
  if (option === "private_note") return "private_note";
  return selectedOutcomeStep(option);
}

function settledOutcome(current: PreviewData, title: string, sub: string, handoff?: string) {
  const stars = Number(current.rating || "5") || 5;
  const tipNum = Number(current.tip_amount || "0");
  const tipSuffix = tipNum > 0 ? ` · Tip $${tipNum.toFixed(2)}` : "";
  return {
    settled: true,
    ...(handoff ? { handoff } : {}),
    slots: {
      highlight: {
        Success: {
          ...result(title, sub, "circle_check").Success,
          outcome: "done" as const,
          subject: sample.subject,
          receipt: `${sample.reference} · ${stars} stars${tipSuffix}`,
        },
      },
      facts: {
        ...receipt(
          sample.subject,
          sample.reference,
          sample.reviewer,
          sample.host,
          "received",
          `${stars} of 5 stars${tipSuffix}. ${sub}`,
        ),
        ...facts([
          ["Reference", sample.reference],
          ["Rating", `${stars} of 5 stars`],
          ...(tipNum > 0 ? [["Tip", `$${tipNum.toFixed(2)}`] as const] : []),
        ]),
      },
    },
    next: "inbox",
  };
}

export const reviewRate = {
  data: sample,
  options: {
    double_blind: "14-day double-blind seal",
    moderation_queue: "24-48h moderation hold",
    subcategory_ratings: "Subcategory star ratings",
    private_note: "Split public review and private note",
    post_service_tip: "Bundled post-service tip",
    upload_error: "Photo upload fails once",
    window_expired: "14-day review window closed",
  },
  resolveLink: ({ screen, data, address, goto, option, get }) => {
    if (screen.id === "prompt") {
      const picked = Number(get("prompt/highlight/$value") ?? data.rating ?? 0);
      if (picked < 1) {
        return {
          inspect: "refusal",
          copy: {
            ...data,
            refusal_reason: "Select a 1 to 5 star rating before continuing.",
            recovery: "prompt",
          },
        };
      }
      const tagPrompt = picked <= 3 ? "What could be better?" : "What went well?";
      return { data: { ...data, rating: String(picked), tag_prompt: tagPrompt } };
    }
    if (screen.id === "tags") {
      const updated = get("tags/highlight/$value");
      const rating = Number(updated ?? data.rating ?? "5");
      const chipLabels = rating <= 3 ? issueChips : positiveChips;
      const choiceList = rating <= 3 ? issueChoices : positiveChoices;
      const collection = screen.components.find(({ id }) => id === "collection");
      const picked =
        collection?.c === "Chips"
          ? chipLabels.filter((_, i) => (get(`tags/collection/r${i + 1}`) ?? i === 0) === true)
          : choiceList
              .filter((_, i) => (get(`tags/collection/r${i + 1}`) ?? i === 0) === true)
              .map((c) => c.title);
      return {
        data: {
          ...data,
          rating: String(rating),
          tag_prompt: rating <= 3 ? "What could be better?" : "What went well?",
          tags: picked.join(", "),
        },
      };
    }
    if (screen.id === "write") {
      const fieldAddress = "write/collection/field";
      const raw = String(get(`${fieldAddress}/$draft`) ?? get(fieldAddress) ?? data.draft ?? "");
      const draft = raw.trim();
      if (option === "window_expired" && goto !== "write") {
        return {
          data: { ...data, draft },
          inspect: "refusal",
          copy: {
            ...data,
            draft,
            refusal_reason:
              "The 14-day review window for this stay has closed. Contact trip support if you need help.",
            recovery: "write",
          },
        };
      }
      if (option === "upload_error" && !data.upload_retried && goto !== "write") {
        return {
          data: { ...data, draft, upload_retried: "yes" },
          inspect: "error",
          copy: {
            ...data,
            draft,
            error_title: "Photo upload failed",
            error_action: "Return to draft",
            retry_step: "write",
          },
        };
      }
      if (goto && goto !== "private_note" && goto !== "write") {
        return { data: { ...data, draft, review_submitted: "yes" } };
      }
      return { data: { ...data, draft } };
    }
    if (screen.id === "private_note") {
      const fieldAddress = "private_note/collection/field";
      const raw = String(get(`${fieldAddress}/$draft`) ?? get(fieldAddress) ?? data.private_draft ?? "");
      return { data: { ...data, private_draft: raw.trim(), review_submitted: "yes" } };
    }
    if (screen.id === "add_tip") {
      if (goto === "custom_tip") return undefined;
      const collection = screen.components.find(({ id }) => id === "collection");
      const idx =
        collection?.c === "Chips"
          ? tipPresets.findIndex((_, i) => get(`add_tip/collection/r${i + 1}`) === true)
          : Number(get("add_tip/collection/$at") ?? 0);
      const picked = tipPresets[idx >= 0 ? idx : 0]!;
      return {
        data: {
          ...data,
          tip_choice: picked.id,
          tip_amount: picked.amount.toFixed(2),
        },
      };
    }
    if (screen.id === "custom_tip" && address === "custom_tip/actions") {
      const fieldAddress = "custom_tip/collection/field";
      const raw = String(get(`${fieldAddress}/$draft`) ?? get(fieldAddress) ?? "").trim();
      const parsed = Number(raw);
      if (!raw || !Number.isFinite(parsed) || parsed <= 0 || parsed > 200) {
        const message = "Enter a tip between $1 and $200.";
        return {
          inspect: "error",
          copy: {
            ...data,
            error_title: "Custom tip not saved",
            error_action: "Edit tip",
            retry_step: "custom_tip",
            field_error: message,
          },
          fieldError: { address: fieldAddress, message },
        };
      }
      return { data: { ...data, tip_choice: "custom", tip_amount: parsed.toFixed(2) } };
    }
    if (screen.id === "reply" && address === "reply/actions") {
      const fieldAddress = "reply/collection/field";
      const raw = String(get(`${fieldAddress}/$draft`) ?? get(fieldAddress) ?? data.reply_draft ?? "").trim();
      if (!raw) {
        const message = "Enter a public reply before posting.";
        return {
          inspect: "error",
          copy: {
            ...data,
            error_title: "Reply not posted",
            error_action: "Return to reply",
            retry_step: "reply",
            field_error: message,
          },
          fieldError: { address: fieldAddress, message },
        };
      }
      return { data: { ...data, reply_draft: raw } };
    }
    return undefined;
  },
  steps: (current, option) => {
    const ratingNum = Number(current.rating || "0");
    const shownRating = ratingNum > 0 ? ratingNum : 5;
    const isLow = shownRating <= 3;
    const chipLabels = isLow ? issueChips : positiveChips;
    const choiceList = isLow ? issueChoices : positiveChoices;
    const afterPrompt = nextAfterPrompt(option);
    const afterTags = nextAfterTags(option);
    const afterWrite = nextAfterWrite(option);
    const outcome = selectedOutcomeStep(option);
    const draftHeadline = current.draft ? clipOneLine(current.draft, 40) : undefined;
    const replyHeadline = current.reply_draft ? clipOneLine(current.reply_draft, 40) : undefined;
    const reviewBody = current.draft || "Bright, quiet loft and smooth check-in.";
    return {
      prompt: {
        slots: {
          summary: {
            Card: {
              title: sample.subject,
              body: `${sample.stay_dates} · Hosted by ${sample.host}`,
              meta: sample.reference,
              photo: "lib:fern_shelf",
            },
            Profile: {
              name: sample.host,
              meta: `Host · ${sample.subject} · ${sample.stay_dates}`,
              photo: "lib:avatar_host",
            },
            Steps: { style: "numbered", count: 3, at: 1, label: "Rate your stay" },
          },
          highlight: {
            Scale: { style: "stars", label: "Overall rating", value: ratingNum },
          },
          context: {
            ...banner("14 days left to leave your review"),
            Timer: { style: "until", label: "Review window ends", until: "2026-12-16", at: "14:00" },
          },
        },
        next: afterPrompt,
      },
      tags: {
        slots: {
          summary: {
            Steps: { style: "numbered", count: 3, at: 2, label: "Choose highlights" },
            ...note(`${shownRating} of 5 stars for ${sample.subject}`),
          },
          highlight: {
            Scale: { style: "stars", label: "Overall rating", value: shownRating },
          },
          collection: {
            Chips: {
              style: "filter",
              items: chipLabels.map((label, index) => ({
                label,
                icon: isLow ? "alert" : "star",
                on: index === 0,
              })),
            },
            Choice: {
              multi: true,
              question: isLow ? "What could be better?" : "What went well?",
              options: choiceList.map((entry, index) => ({ ...entry, on: index === 0 })),
            },
          },
          actions: actions(["Skip tags", "chevron_right", afterTags], ["Edit score", "undo", "prompt"]),
        },
        next: afterTags,
      },
      sub_ratings: {
        slots: {
          summary: {
            Steps: { style: "numbered", count: 4, at: 2, label: "Rate categories" },
            ...note(`Overall score: ${shownRating} of 5 stars`),
          },
          collection: {
            Scale: { style: "stars", label: "Cleanliness", value: 5 },
            Choice: {
              question: "Cleanliness & comfort",
              options: [
                { title: "Spotless", sub: "Freshly prepared for arrival" },
                { title: "Good", sub: "Minor items only" },
                { title: "Needs care", sub: "Cleaning missed before arrival" },
              ],
              at: 0,
            },
          },
        },
        next: "tags",
      },
      write: {
        slots: {
          summary: {
            Card: {
              title: sample.subject,
              body: `${shownRating} stars${current.tags ? ` · ${current.tags}` : ""}`,
              meta: sample.reference,
            },
            Steps: { style: "numbered", count: 3, at: 3, label: "Write your review" },
          },
          collection: {
            Composer: {
              style: "entry",
              label: "Public review",
              hint: "Share what helped or stood out...",
              max: 600,
              attach: true,
              ...(current.draft ? { value: current.draft } : {}),
            },
            Field: {
              label: "Review headline",
              hint: "Summarize your stay",
              ...(draftHeadline ? { value: draftHeadline } : {}),
            },
          },
          related: {
            FileList: {
              files: [
                {
                  fileRef: "stay_photo_1",
                  name: "harbor-balcony.jpg",
                  ext: "other",
                  sizeBytes: 420000,
                  status: "ready",
                },
              ],
            },
            Gallery: {
              photos: [
                { photo: "lib:fern_shelf", caption: "Sunlit reading nook" },
                { photo: "lib:window_pots", caption: "Kitchen herbs" },
              ],
            },
          },
          context: {
            ...banner("Public reviews follow community guidelines (no personal info)."),
            ...note("Tip: mention check-in, comfort, and neighborhood access."),
          },
          actions: actions(
            ["Submit review", "check", afterWrite],
            ["Add private note", "message", "private_note"],
          ),
        },
        next: afterWrite,
      },
      private_note: {
        slots: {
          summary: note(`Private note goes only to ${sample.host} and stays off the public listing.`),
          collection: {
            Composer: {
              style: "entry",
              label: "Private note (optional)",
              hint: "Constructive feedback for your host...",
              max: 600,
              ...(current.private_draft ? { value: current.private_draft } : {}),
            },
            Field: {
              label: "Private note",
              hint: "Visible only to host",
              ...(current.private_draft ? { value: clipOneLine(current.private_draft, 40) } : {}),
            },
          },
          actions: actions(["Submit review", "check", outcome], ["Skip note", "chevron_right", outcome]),
        },
        next: outcome,
      },
      add_tip: {
        slots: {
          summary: {
            Profile: {
              name: sample.host,
              meta: "Driver · 4.95 rating · $48.00 trip",
              photo: "lib:avatar_host",
            },
            Card: {
              title: sample.subject,
              body: `Trip subtotal $48.00 · ${shownRating} stars`,
              meta: sample.reference,
            },
          },
          collection: {
            Chips: {
              style: "choose",
              items: tipPresets.map((preset) => ({
                label: preset.chip,
                on: current.tip_choice === preset.id,
              })),
            },
            Choice: {
              question: "Add a tip for Sam Patel",
              options: tipPresets.map(({ title, sub }) => ({ title, sub })),
              at: Math.max(
                0,
                tipPresets.findIndex((p) => p.id === current.tip_choice),
              ),
            },
          },
          related: { List: { rows: [{ title: "Custom tip", goto: "custom_tip" }] } },
          actions: actions(["Continue", "check", "write"], ["Custom tip", "wallet", "custom_tip"]),
        },
        next: "write",
      },
      custom_tip: {
        slots: {
          facts: facts([
            ["Reference", sample.reference],
            ["Subtotal", "$48.00"],
          ]),
          collection: { Field: { kind: "number", label: "Custom tip ($)", hint: "e.g. 8" } },
        },
        next: "write",
      },
      published: settledOutcome(current, "Review posted", "Your review is live for other guests.", "inbox"),
      blind_hold: {
        settled: true,
        handoff: "inbox",
        slots: {
          highlight: receipt(
            sample.subject,
            sample.reference,
            sample.reviewer,
            sample.host,
            "received",
            `Sealed until ${sample.host} submits or 14 days pass.`,
          ),
          facts: {
            Timer: { style: "until", label: "Blind reveal deadline", until: "2026-12-16", at: "14:00" },
            ...facts([
              ["Reference", sample.reference],
              ["Rating", `${shownRating} of 5 stars`],
              ["Visibility", "Double-blind seal"],
            ]),
          },
        },
        next: "inbox",
      },
      moderation_hold: {
        handoff: "inbox",
        slots: {
          highlight: {
            ...receipt(
              sample.subject,
              sample.reference,
              sample.reviewer,
              sample.host,
              "waiting",
              "Checking content guidelines. Most reviews appear within 48 hours.",
            ),
            Success: {
              ...result("Submitted for review", "Most reviews appear within 48 hours.", "clock").Success,
              outcome: "pending" as const,
              owner: "Moderation team",
              next: "Publishes within 48 hours",
            },
          },
          facts: facts([
            ["Reference", sample.reference],
            ["Status", "In moderation (24-48h)"],
          ]),
        },
        next: "inbox",
      },
      inbox: {
        slots: {
          summary: {
            Review: { style: "summary", average: 4.9, count: 148, bars: [1, 2, 5, 18, 122] },
            Stats: {
              period: "Last 90 days",
              tiles: [
                { label: "Average", value: "4.9" },
                { label: "Reviews", value: "148" },
                { label: "Replied", value: "96%" },
              ],
            },
          },
          context: {
            ...banner(
              current.review_submitted === "yes"
                ? `1 new review received on ${sample.reference}.`
                : `Double-blind window open for ${sample.reference}.`,
            ),
            Chips: {
              style: "filter",
              items: [
                { label: "All", on: true },
                { label: "5 stars", on: false },
                { label: "Needs reply", on: false },
              ],
            },
          },
          collection: {
            Review: {
              style: "list",
              reviews: [
                {
                  stars: shownRating,
                  name: sample.reviewer,
                  date: "2026-12-02",
                  text: reviewBody,
                  ...(current.reply_draft ? { reply: current.reply_draft } : {}),
                  verified: true,
                },
                {
                  stars: 5,
                  name: "Noah Kim",
                  date: "2026-11-24",
                  text: "Clean space and responsive host.",
                  reply: "Thank you for visiting, Noah.",
                  verified: true,
                },
              ],
            },
            List: {
              rows: [
                {
                  title: `${sample.reviewer} · ${shownRating} stars`,
                  meta: `2 Dec 2026 · ${sample.reference}`,
                  fact: current.reply_draft ? "Replied" : "Awaiting reply",
                  badge: current.reply_draft ? "Replied" : "New",
                  goto: "reply",
                },
              ],
            },
          },
        },
        next: "reply",
      },
      reply: {
        slots: {
          summary: {
            Review: {
              style: "list",
              reviews: [
                {
                  stars: shownRating,
                  name: sample.reviewer,
                  date: "2026-12-02",
                  text: reviewBody,
                  verified: true,
                },
              ],
            },
            Card: {
              title: `${sample.reviewer} · ${shownRating} stars`,
              body: reviewBody,
              meta: sample.reference,
            },
          },
          context: {
            ...note(
              current.private_draft
                ? `Private note (host only): ${current.private_draft}`
                : "Host-only note: none left for this stay.",
            ),
            ...banner("Public replies appear immediately under the guest's review."),
          },
          collection: {
            Composer: {
              style: "entry",
              label: "Public reply",
              hint: "Thank your guest or address feedback...",
              max: 600,
              ...(current.reply_draft ? { value: current.reply_draft } : {}),
            },
            Field: {
              label: "Quick reply",
              hint: "Write a short public response",
              ...(replyHeadline ? { value: replyHeadline } : {}),
            },
          },
        },
        next: "reply_posted",
      },
      reply_posted: {
        settled: true,
        slots: {
          highlight: {
            Success: {
              ...result("Reply posted", `Visible under ${sample.reviewer}'s review.`, "circle_check").Success,
              outcome: "done" as const,
              subject: sample.subject,
              receipt: `${sample.reference} · Public reply`,
            },
          },
          facts: {
            ...receipt(
              sample.subject,
              sample.reference,
              sample.host,
              sample.reviewer,
              "received",
              "Public reply published under original review.",
            ),
            ...facts([
              ["Reference", sample.reference],
              ["Status", "Reply live"],
            ]),
          },
        },
        next: "inbox",
      },
    };
  },
  states: (current) => ({
    empty: { next: "inbox" },
    waiting: {
      slots: {
        summary: {
          ...receipt(
            sample.subject,
            sample.reference,
            sample.reviewer,
            sample.host,
            "waiting",
            current.waiting_line ?? sample.waiting_line,
          ),
          ...banner("Reviews stay sealed until both submit or the 14-day window ends."),
        },
        facts: {
          Timer: { style: "until", label: "Release deadline", until: "2026-12-16", at: "14:00" },
          ...facts([
            ["Reference", sample.reference],
            ["Status", "Sealed pending reveal"],
          ]),
        },
      },
    },
    error: {
      slots: {
        facts: facts([
          ["Reference", sample.reference],
          ["Draft", current.draft ? "Saved locally" : "Rating retained"],
        ]),
        context: banner(
          current.field_error ?? "Photo upload failed. Your stars and drafted text are preserved.",
        ),
        related: {
          FileList: {
            files: [
              {
                fileRef: "stay_photo_1",
                name: "harbor-balcony.jpg",
                ext: "other",
                sizeBytes: 420000,
                status: "failed",
              },
            ],
          },
        },
      },
      next: current.retry_step ?? "write",
    },
    refusal: {
      slots: {
        summary: {
          ...note(current.refusal_reason ?? "The 14-day review window for this stay has closed."),
          ...banner(current.refusal_reason ?? "This review cannot be submitted here."),
        },
        facts: facts([
          ["Reference", sample.reference],
          ["Rule", "Review eligibility / policy"],
        ]),
      },
      next: current.recovery ?? "prompt",
    },
    success: settledOutcome(current, "Review posted", "Your review is live for other guests."),
  }),
} satisfies FlowFixture;
