import { clip, type IconName } from "@lmthing/ui/catalog";
import { actions, facts, field, note, receipt, result, type FlowFixture } from "./frames";

const banner = (text: string, icon?: IconName) => ({ Banner: { text, ...(icon ? { icon } : {}) } });

const data = {
  reference: "MSG-304",
  inbox_title: "Messages",
  counterpart: "Noor Patel",
  participant_name: "Maya Lin",
  subject: "Early check-in request",
  thread_topic: "Bag drop at 13:30",
  presence: "Typically replies in under 15 min",
  thread_banner: "Host typically replies in under 15 minutes.",
  empty_line: "No conversations yet.",
  waiting_title: "Waiting for support",
  waiting_line: "You're #3 in line—we'll notify you here as soon as an agent joins.",
  queue_wait_line: "Queue #3 · Typically replies in under 10 minutes.",
  draft: "",
  latest_reply: "",
  responder_reply: "",
  thread_reply: "",
  broadcast_status: "no",
  rating: "5",
};

const conversationFacts = (current: Readonly<Record<string, string>>, status: string) =>
  facts([
    ["Reference", current.reference!],
    ["Subject", current.subject!],
    ["Participant", current.participant_name!],
    ["Responder", current.counterpart!],
    ["Status", status],
  ]);

const threadCard = (current: Readonly<Record<string, string>>) => ({
  Card: {
    title: "Harbor Loft · Fri 15:00",
    meta: `${current.reference} · Confirmed`,
    body: "2 guests · Keybox check-in from 15:00.",
    photo: "lib:window_pots",
  },
});

const streamMessages = (current: Readonly<Record<string, string>>) => [
  {
    from: "them" as const,
    sender: current.counterpart!,
    avatar: "lib:avatar_noor",
    text: "Welcome! Let me know your arrival time on Friday.",
    time: "10:04",
  },
  {
    from: "me" as const,
    text: "We land around 13:30. Could we drop bags early?",
    time: "10:12",
    status: "read" as const,
  },
  ...(current.latest_reply
    ? [
        {
          from: "me" as const,
          text: clip(current.latest_reply, 120),
          time: "10:18",
          status: "delivered" as const,
          replyTo: "Let me know your arrival time on Friday.",
        },
      ]
    : []),
  ...(current.responder_reply
    ? [
        {
          from: "them" as const,
          sender: current.counterpart!,
          avatar: "lib:avatar_noor",
          text: clip(current.responder_reply, 120),
          time: "10:21",
        },
      ]
    : []),
];

const closedOutcome = (current: Readonly<Record<string, string>>, option: string) => ({
  settled: true,
  slots: {
    highlight: {
      Success: {
        ...result("Conversation resolved", "Reply delivered and thread marked closed.", "check").Success,
        outcome: "done",
        subject: current.subject!,
        receipt: current.reference!,
      },
    },
    facts: {
      ...receipt(
        current.subject!,
        current.reference!,
        current.counterpart!,
        current.participant_name!,
        "received",
        current.responder_reply
          ? `Resolved: "${clip(current.responder_reply, 80)}"`
          : "Resolved with arrival details confirmed.",
      ),
      ...conversationFacts(current, "Resolved"),
    },
  },
  next: "thread",
  ...(option === "post_close_rating" ? { handoff: "rate_conversation" } : {}),
});

export const messageReply = {
  data,
  options: {
    threaded_replies: "Side sub-thread with channel broadcast",
    support_queue_sla: "Support queue wait time and SLA",
    responder_accelerators: "Host quick replies and translation",
    post_close_rating: "Post-close satisfaction rating",
    send_error: "Send fails once with retained draft",
    offline_queue: "Offline queued message",
    archived_refusal: "Archived or closed read-only thread",
  },
  resolveLink: ({ screen, data: current, option, get, goto }) => {
    if (screen.id === "inbox" && goto === "thread" && option === "archived_refusal") {
      return {
        inspect: "refusal",
        copy: {
          ...current,
          problem: "This conversation is closed and locked against replies.",
        },
      };
    }
    if (screen.id === "new_message") {
      const choice = get("new_message/collection/$at");
      const topic = get("new_message/collection/field");
      const counterpart = choice === 1 ? "Guest support" : "Noor Patel";
      const subject = typeof topic === "string" && topic.trim() ? clip(topic.trim(), 36) : current.subject!;
      return { data: { ...current, counterpart, subject } };
    }
    if (screen.id === "snoozed" && goto === "respond") {
      return { data: { ...current, snoozed: "yes" } };
    }
    if (screen.id === "rate_conversation" && goto === "rating_saved") {
      const score = Number(get("rate_conversation/collection/$value") ?? 0);
      if (score < 1) {
        return {
          inspect: "error",
          copy: {
            ...current,
            problem: "Select a rating from 1 to 5 stars before submitting.",
            recovery: "rate_conversation",
          },
        };
      }
      return { data: { ...current, rating: String(score) } };
    }
  },
  resolveSend: ({ screen, data: current, text, option, get }) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (screen.id === "new_message") {
      const choice = get("new_message/collection/$at");
      const counterpart = choice === 1 ? "Guest support" : "Noor Patel";
      return {
        clear: "new_message/",
        data: { ...current, counterpart, latest_reply: clip(trimmed, 120), draft: "" },
        goto: "thread",
      };
    }
    if (screen.id === "thread") {
      if (option === "send_error" && !current.failed) {
        return {
          clear: "thread/collection/",
          set: { "thread/actions/field": text, "thread/actions/$sent": undefined },
          data: { ...current, failed: "yes", draft: text },
          inspect: "error",
          copy: {
            ...current,
            draft: text,
            problem: "Connection dropped. Your unsent draft is saved for retry.",
            recovery: "thread",
          },
          returnFocus: "thread/actions/field",
        };
      }
      if (option === "offline_queue") {
        const queued = clip(trimmed, 120);
        return {
          clear: "thread/collection/",
          set: { "thread/actions/field": "", "thread/actions/$sent": undefined },
          data: { ...current, queued_text: queued, draft: "" },
          inspect: "waiting",
          copy: {
            ...current,
            queued_text: queued,
            waiting_title: "Queued offline",
            waiting_line: "Waiting to send—will deliver in order when you're back online.",
          },
        };
      }
      return {
        clear: "thread/collection/",
        data: { ...current, latest_reply: clip(trimmed, 120), draft: "" },
      };
    }
    if (screen.id === "sub_thread") {
      const broadcast = get("sub_thread/related/r2") === true ? "yes" : "no";
      return {
        clear: "sub_thread/",
        data: { ...current, thread_reply: clip(trimmed, 120), broadcast_status: broadcast },
        goto: "thread_reply_posted",
      };
    }
    if (screen.id === "respond" || screen.id === "quick_reply_respond") {
      return {
        clear: `${screen.id}/`,
        data: { ...current, responder_reply: clip(trimmed, 120) },
        goto: "resolved",
      };
    }
  },
  steps: (current, option) => {
    const respondStep = option === "responder_accelerators" ? "quick_reply_respond" : "respond";
    const latestSnippet = current.latest_reply ? clip(current.latest_reply, 36) : "Could we drop bags early?";
    const threadActionItems =
      option === "threaded_replies"
        ? actions(["Reply in thread", "message", "sub_thread"], ["New message", "plus", "new_message"])
        : option === "support_queue_sla"
          ? actions(["Check queue wait", "clock", "queue_wait"], ["New message", "plus", "new_message"])
          : actions(["New message", "plus", "new_message"], ["Check queue wait", "clock", "queue_wait"]);

    return {
      inbox: {
        slots: {
          context: {
            Search: { hint: "Search messages or guests" },
            Segmented: { options: [{ label: "All" }, { label: "Unread" }, { label: "Closed" }], at: 0 },
          },
          summary: {
            Chips: {
              items: [
                { label: "Unread", on: false },
                { label: "Mentions", on: false },
                { label: "Groups", on: false },
              ],
            },
            FilterBar: {
              hint: "Filter inbox",
              filters: [{ label: "Status", options: ["All", "Unread", "Closed"], value: "All" }],
              sort: "Newest",
            },
            ...banner(current.thread_banner!, "clock"),
          },
          collection: {
            List: {
              rows: [
                {
                  title: current.counterpart!,
                  meta: latestSnippet,
                  fact: `${current.reference} · 10:12`,
                  section: "Active",
                  value: "1 new",
                  photo: "lib:avatar_noor",
                  mark: "highlight",
                  goto: "thread",
                },
                {
                  title: "Harbor support desk",
                  meta: "Keybox code shared for Fri",
                  fact: "MSG-289 · Yesterday",
                  section: "Recent",
                  value: "Open",
                  photo: "lib:avatar_maya",
                  goto: "thread",
                },
              ],
            },
            WorkQueueRow: {
              rows: [
                {
                  title: current.subject!,
                  recordRef: current.reference!,
                  status: current.latest_reply ? "New reply" : "Awaiting reply",
                  owner: current.counterpart!,
                  due: "Reply < 15m",
                  priority: "high",
                  action: "Open thread",
                  goto: "thread",
                },
              ],
            },
          },
        },
        next: "new_message",
      },
      new_message: {
        slots: {
          summary: note("Choose a person or support team before starting the thread."),
          collection: {
            Choice: {
              question: "Recipient",
              options: [
                { title: "Noor Patel", sub: "Host · Harbor Loft", badge: "Online" },
                { title: "Guest support", sub: "24/7 reservation help", badge: "< 15m" },
              ],
              at: 0,
            },
            ...field("Subject", current.subject!),
          },
          actions: {
            Composer: { style: "reply", hint: "Write your opening message…", label: "Opening message" },
            Button: { label: "Start conversation", goto: "thread" },
          },
        },
      },
      thread: {
        caption: current.presence!,
        slots: {
          header: {
            Profile: {
              name: current.counterpart!,
              meta: current.presence!,
              photo: "lib:avatar_noor",
            },
          },
          summary: {
            ...banner(
              option === "offline_queue"
                ? "Offline — replies will queue and keep send order."
                : current.thread_banner!,
              "clock",
            ),
            ...note(current.thread_banner!),
          },
          highlight: threadCard(current),
          collection: {
            Bubbles: {
              with: current.counterpart!,
              messages: streamMessages(current),
            },
          },
          actions: {
            Composer: {
              style: "reply",
              hint: "Write a message…",
              attach: true,
              ...(current.draft ? { value: current.draft } : {}),
            },
            ...threadActionItems,
          },
        },
        handoff: "triage",
      },
      sub_thread: {
        slots: {
          summary: note("Replies stay inside this sub-thread unless Send to channel is selected."),
          highlight: {
            Card: {
              title: "Parent message",
              meta: "Maya Lin · 10:12",
              body: "We land around 13:30. Could we drop bags early?",
            },
          },
          collection: {
            Bubbles: {
              with: "Early arrival thread",
              messages: [
                { from: "me", text: "We land around 13:30. Could we drop bags early?", time: "10:12" },
                {
                  from: "them",
                  sender: current.counterpart!,
                  text: "Bag drop is open from 12:30 in Locker B.",
                  time: "10:15",
                },
                ...(current.thread_reply
                  ? [
                      {
                        from: "me" as const,
                        text: current.thread_reply,
                        time: "10:19",
                        status: "sent" as const,
                      },
                    ]
                  : []),
              ],
            },
          },
          related: {
            Chips: {
              style: "choose",
              items: [
                { label: "Thread only", on: true },
                { label: "Send to channel", on: false },
              ],
            },
          },
          actions: {
            Composer: {
              style: "reply",
              hint: "Reply to thread…",
              replyingTo: current.thread_topic!,
            },
            Button: { label: "Back to thread", goto: "thread" },
          },
        },
      },
      thread_reply_posted: {
        slots: {
          summary: {
            ...banner(
              current.broadcast_status === "yes"
                ? "Reply added (2 replies) and also sent to channel."
                : "Reply added (2 replies). Kept in sub-thread only.",
              "check",
            ),
            ...note("Parent message updated with 2 replies."),
          },
          facts: facts([
            ["Reference", current.reference!],
            ["Parent", current.thread_topic!],
            ["Replies", "2 replies"],
            ["Visibility", current.broadcast_status === "yes" ? "Also sent to channel" : "Thread only"],
          ]),
        },
        next: "thread",
      },
      queue_wait: {
        slots: {
          summary: {
            Stats: {
              tiles: [
                { label: "Queue position", value: "3", unit: "in line" },
                { label: "Typical reply", value: "10", unit: "min" },
              ],
            },
            ...banner(current.waiting_line!, "clock"),
          },
          facts: {
            ...receipt(
              current.subject!,
              current.reference!,
              current.participant_name!,
              current.counterpart!,
              "waiting",
              "Queued for support triage; typical reply under 10 minutes.",
            ),
            ...conversationFacts(current, "In queue (#3)"),
          },
        },
        next: "thread",
      },
      triage: {
        slots: {
          context: {
            Segmented: {
              options: [
                { label: "Mine" },
                { label: "Unassigned" },
                { label: "Snoozed" },
                { label: "Closed" },
              ],
              at: 0,
            },
            Search: { hint: "Search guest or reference" },
          },
          summary: {
            FilterBar: {
              hint: "Filter queue",
              filters: [{ label: "Queue", options: ["Due soon", "All", "Snoozed"], value: "Due soon" }],
              sort: "Wait time",
            },
            Chips: {
              items: [
                { label: "Due soon", on: true },
                { label: "Reservations", on: false },
              ],
            },
          },
          collection: {
            WorkQueueRow: {
              rows: [
                {
                  title: current.subject!,
                  recordRef: current.reference!,
                  status: current.latest_reply ? "New reply" : "Needs reply",
                  owner: current.counterpart!,
                  due: "SLA < 10m",
                  priority: "high",
                  action: "Open thread",
                  goto: respondStep,
                },
              ],
            },
            List: {
              rows: [
                {
                  title: current.participant_name!,
                  meta: latestSnippet,
                  fact: `${current.reference} · SLA < 10m`,
                  section: "Mine",
                  value: "1 new",
                  photo: "lib:avatar_maya",
                  goto: respondStep,
                },
              ],
            },
          },
        },
      },
      respond: {
        caption: "Harbor Loft · Fri 15:00",
        slots: {
          header: {
            Profile: {
              name: current.participant_name!,
              meta: `Guest · ${current.reference}`,
              photo: "lib:avatar_maya",
            },
          },
          highlight: threadCard(current),
          facts: conversationFacts(current, current.snoozed === "yes" ? "Reopened" : "Open"),
          collection: {
            Bubbles: {
              with: current.participant_name!,
              messages: streamMessages(current),
            },
          },
          related: {
            FileList: {
              files: [
                {
                  fileRef: "msg_304_checkin",
                  name: "Harbor-Loft-CheckIn.pdf",
                  ext: "pdf",
                  sizeBytes: 245760,
                  status: "ready",
                },
              ],
            },
          },
          actions: {
            Composer: { style: "reply", hint: `Reply to ${current.participant_name}…`, attach: true },
            ...actions(["Send & resolve", "check", "resolved"], ["Snooze", "clock", "snoozed"]),
          },
        },
      },
      quick_reply_respond: {
        caption: "Harbor Loft · Fri 15:00",
        slots: {
          header: {
            Profile: {
              name: current.participant_name!,
              meta: `Guest · ${current.reference}`,
              photo: "lib:avatar_maya",
            },
          },
          summary: {
            ...banner("Auto-translated from Spanish · View original available.", "languages"),
            ...note("Tap a quick reply template with booking details below."),
          },
          highlight: threadCard(current),
          collection: {
            Bubbles: {
              with: current.participant_name!,
              messages: streamMessages(current),
            },
          },
          related: {
            Chips: {
              style: "choose",
              items: [
                { label: "Bag drop 12:30", icon: "check" },
                { label: "Keypad sent", icon: "key" },
                { label: "View original", icon: "eye" },
              ],
            },
            List: {
              rows: [
                {
                  title: "Bag drop ready at 12:30",
                  meta: "Inserts Locker B instructions",
                  value: "Template",
                  goto: "resolved",
                },
                {
                  title: "Send keypad check-in code",
                  meta: "Includes 15:00 arrival note",
                  value: "Template",
                  goto: "resolved",
                },
              ],
            },
          },
          actions: {
            Composer: { style: "reply", hint: "Add a quick reply…", attach: true },
            ...actions(["Send & resolve", "check", "resolved"], ["Snooze", "clock", "snoozed"]),
          },
        },
      },
      snoozed: {
        slots: {
          summary: {
            ...receipt(
              current.subject!,
              current.reference!,
              current.counterpart!,
              current.participant_name!,
              "waiting",
              "Snoozed until Maya Lin replies. Any new message reopens this thread automatically.",
            ),
            ...banner("Snoozed · auto-reopens if Maya Lin replies.", "clock"),
          },
          facts: facts([
            ["Reference", current.reference!],
            ["State", "Waiting on guest"],
            ["Auto-reopen", "On participant reply"],
          ]),
        },
        next: respondStep,
      },
      resolved: closedOutcome(current, option),
      rate_conversation: {
        slots: {
          summary: {
            ...banner("Replying again cancels this survey and reopens the thread.", "info"),
            ...note(`Thread ${current.reference} · Closed by ${current.counterpart}`),
          },
          collection: {
            Scale: {
              style: "stars",
              label: "How helpful was the reply?",
              value: 0,
              readonly: false,
            },
          },
          actions: {
            ...actions(["Submit rating", "check", "rating_saved"], ["Reply to reopen", "message", "thread"]),
            Button: { label: "Submit rating", goto: "rating_saved" },
          },
        },
      },
      rating_saved: {
        settled: true,
        slots: {
          highlight: {
            Success: {
              ...result("Feedback recorded", "Thanks for rating your conversation.", "star").Success,
              outcome: "done",
              subject: current.subject!,
              receipt: "CSAT-304",
            },
          },
          facts: receipt(
            current.subject!,
            "CSAT-304",
            current.participant_name!,
            current.counterpart!,
            "received",
            `Rated ${current.rating ?? "5"} of 5 stars.`,
          ),
        },
      },
    };
  },
  states: (current) => ({
    empty: {
      slots: {
        context: note("Start a new conversation or inspect snoozed and closed threads."),
      },
      next: "new_message",
    },
    waiting: {
      slots: {
        summary: {
          ...banner(current.waiting_line!, "clock"),
          ...receipt(
            current.subject!,
            current.reference!,
            current.participant_name!,
            current.counterpart!,
            "waiting",
            current.waiting_line!,
          ),
        },
        facts: conversationFacts(current, current.queued_text ? "Pending · offline" : "Queued (#3 in line)"),
      },
      next: "thread",
    },
    error: {
      slots: {
        context: banner(current.problem ?? "Message failed to send. Draft preserved for retry.", "alert"),
        facts: facts([
          ["Reference", current.reference!],
          ["Draft", current.draft ? clip(current.draft, 60) : "We land around 13:30…"],
          ["Delivery", "Not sent · retained inline"],
        ]),
        actions: {
          ...actions(
            ["Retry send", "undo", current.recovery ?? "thread"],
            ["Discard draft", "trash", "inbox"],
          ),
          Button: { label: "Retry send", goto: current.recovery ?? "thread" },
        },
      },
      next: current.recovery ?? "thread",
    },
    refusal: {
      slots: {
        facts: conversationFacts(current, "Closed · read-only"),
        context: {
          ...banner(
            current.problem ?? "This conversation is closed. Start a new thread if you still need help.",
            "lock",
          ),
          ...note("Replies are disabled for archived or locked conversations."),
        },
        actions: {
          Button: { label: "Start a new conversation", goto: "new_message" },
        },
      },
      next: "new_message",
    },
    success: closedOutcome(current, ""),
  }),
} satisfies FlowFixture;
