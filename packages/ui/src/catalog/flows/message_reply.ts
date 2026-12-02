import { prompt } from "../../entry/flow-message_reply.generated";
import type { FlowBlueprint, FlowScreenBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, screen, step, facts, field, handoff } = screenParts("whatsapp");
const participant = step("participant");
const responder = step("responder");

const withHeader = (
  header: FlowScreenBlueprint["slots"]["header"],
  value: FlowScreenBlueprint & { role: string },
) => ({ ...value, slots: { ...value.slots, header } });

const inboxHeader = alt(
  "Header",
  "Show the inbox title and primary compose trigger cleanly at the top.",
  { emphasis: ["normal"], detail: ["brief"] },
  "whatsapp",
  "slack",
);
const threadHeader = [
  ...alt(
    "Header",
    "Show counterpart or channel name and status summary at the top of the thread.",
    { emphasis: ["normal"], detail: ["full", "brief"] },
    "whatsapp",
    "slack",
    "airbnb",
  ),
  ...alt(
    "Profile",
    "Lead with a compact counterpart card showing avatar, role, or live availability.",
    { detail: ["full", "brief"], media: ["thumb", "none"] },
    "intercom",
    "airbnb",
  ),
];
const inboxRows = [
  ...alt(
    "List",
    "Use compact rows with avatar, latest snippet, timestamp, and unread badge for personal or team chats.",
    {
      arrange: ["rows"],
      group: ["none", "sections"],
      lead: ["thumb", "icon", "none"],
      trail: ["badge", "chevron"],
      detail: ["full", "brief"],
    },
    "whatsapp",
    "slack",
  ),
  ...alt(
    "WorkQueueRow",
    "Use operational queue rows with SLA wait state, reference, and assignee for support or host triage.",
    { detail: ["full", "brief"] },
    "intercom",
    "airbnb",
  ),
];
const contextCard = alt(
  "Card",
  "Pin the related booking, ticket, or parent message above the stream without competing with replies.",
  { emphasis: ["quiet", "normal"], media: ["thumb", "none"], detail: ["brief", "full"] },
  "airbnb",
  "intercom",
  "slack",
);
const parentCard = alt(
  "Card",
  "Anchor the parent message with its sender, time, and text at the top of the sub-thread.",
  { emphasis: ["quiet", "normal"], media: ["none", "thumb"], detail: ["full", "brief"] },
  "slack",
);
const bubbles = alt(
  "Bubbles",
  "Render chronological conversation bubbles with sender alignment, timestamps, quoted replies, and delivery state.",
  { detail: ["brief", "full"] },
  "whatsapp",
  "slack",
  "airbnb",
);
const replyComposer = [
  ...alt(
    "Composer",
    "Keep a reply bar with empty-disabled send and optional attachment or voice triggers below the stream.",
    { detail: ["brief", "full"] },
    "whatsapp",
    "slack",
    "intercom",
    "airbnb",
  ),
  ...alt(
    "Actions",
    "Offer thread branching, compose, or responder close/snooze decisions alongside or instead of inline reply.",
    { arrange: ["grid", "rows"] },
    "slack",
    "intercom",
  ),
];
const quickReplies = [
  ...alt(
    "Chips",
    "Offer one-tap quick replies or suggested responses above the composer.",
    { lead: ["none", "icon"] },
    "intercom",
    "airbnb",
  ),
  ...alt(
    "List",
    "Present saved quick-reply templates with previews when responders pick among longer canned responses.",
    { arrange: ["rows"], lead: ["none", "icon"], trail: ["chevron"], detail: ["full", "brief"] },
    "airbnb",
    "intercom",
  ),
];
const settledOutcome = screen(
  "success",
  "Conversation resolved",
  {
    highlight: alt(
      "Success",
      "Confirm the resolved thread and keep the conversation reference visible.",
      { detail: ["full"] },
      "intercom",
      "hig",
    ),
    facts: [
      ...handoff,
      ...alt(
        "KeyValue",
        "Keep the settled reference, responder, and close time beside the confirmation.",
        { arrange: ["rows"] },
        "intercom",
      ),
    ],
    actions: alt(
      "Button",
      "Return to the thread or start a follow-up without silently unlocking a closed thread.",
      { emphasis: ["normal"] },
      "intercom",
    ),
  },
  "View thread",
  "record_arrive",
);

export const messageReply: FlowBlueprint<"message_reply"> = {
  ...prompt,
  id: "message_reply",
  title: "Message and reply",
  roles: ["participant", "responder"],
  references: {
    whatsapp: {
      app: "WhatsApp",
      url: "https://faq.whatsapp.com/424198503229937/",
      observation:
        "1:1 and group bubble streams with inline quoted replies, attachments, and offline pending state.",
    },
    whatsapp_receipts: {
      app: "WhatsApp",
      url: "https://faq.whatsapp.com/iphone/security-and-privacy/how-to-check-read-receipts?locale=ml_IN&lang=pl",
      observation:
        "Per-message sent, delivered, and read indicators with reciprocal 1:1 privacy and group tracking.",
    },
    slack: {
      app: "Slack",
      url: "https://slack.com/help/articles/115000769927-Use-threads-to-organize-discussions",
      observation:
        "Channel and DM inbox with unread badges, focused side sub-threads, and optional broadcast to channel.",
    },
    intercom: {
      app: "Intercom",
      url: "https://www.intercom.com/help/en/articles/732436-share-your-expected-response-time",
      observation:
        "Support messenger with expected response time, queue wait visibility, triage inbox, and open/snoozed/closed lifecycle.",
    },
    intercom_rating: {
      app: "Intercom",
      url: "https://www.intercom.com/help/en/articles/9634546-ask-customers-for-a-conversation-rating",
      observation:
        "Delayed post-resolution conversation rating prompt that cancels if the customer replies again.",
    },
    airbnb: {
      app: "Airbnb Messaging",
      url: "https://www.airbnb.com/help/article/2898",
      observation:
        "Guest-host thread anchored to a reservation context card with quick-reply templates and auto-translation toggle.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation:
        "Keep failed sends recoverable in place with retained drafts and distinguish closed threads from active ones.",
    },
  },
  steps: {
    inbox: withHeader(
      inboxHeader,
      participant(
        "list",
        "{inbox_title}",
        {
          context: [
            ...alt(
              "Search",
              "Search conversations by person, channel, or message snippet.",
              {},
              "whatsapp",
              "slack",
            ),
            ...alt(
              "Segmented",
              "Switch between All, Unread, and Closed inbox slices.",
              {},
              "intercom",
              "airbnb",
            ),
          ],
          summary: [
            ...alt(
              "Chips",
              "Filter quickly by Unread, Mentions, or Groups with compact pills.",
              { lead: ["none", "icon"] },
              "whatsapp",
              "slack",
            ),
            ...alt(
              "FilterBar",
              "Combine search and named channel or assignee filters in one bar.",
              { detail: ["brief", "full"] },
              "slack",
              "intercom",
            ),
            ...alt(
              "Banner",
              "Show an inbox-wide offline or expected reply notice above conversation rows.",
              { tone: ["neutral"], media: ["none", "icon"] },
              "intercom",
              "whatsapp",
            ),
          ],
          collection: inboxRows,
          actions: alt(
            "Button",
            "Start a new conversation from the inbox.",
            { emphasis: ["normal"] },
            "whatsapp",
          ),
        },
        "New message",
      ),
    ),
    new_message: participant(
      "form",
      "New message",
      {
        summary: alt(
          "Note",
          "Name the recipient scope or channel before writing the opening message.",
          { tone: ["neutral"], media: ["none"] },
          "slack",
          "intercom",
        ),
        collection: [
          ...alt(
            "Choice",
            "Pick an existing contact, teammate, or support topic before composing.",
            { detail: ["full", "brief"] },
            "whatsapp",
            "intercom",
          ),
          ...field,
        ],
        actions: [
          ...alt(
            "Composer",
            "Write and send the opening message directly once a recipient or topic is selected.",
            { detail: ["brief", "full"] },
            "whatsapp",
            "intercom",
          ),
          ...alt(
            "Button",
            "Confirm recipient and open the new thread before typing when setup takes its own step.",
            { emphasis: ["normal"] },
            "slack",
          ),
        ],
      },
      "Start conversation",
    ),
    thread: withHeader(
      threadHeader,
      participant(
        "chat",
        "{counterpart}",
        {
          summary: [
            ...alt(
              "Banner",
              "Surface expected reply time, auto-translation status, or offline queueing above messages.",
              { tone: ["neutral", "warn"], media: ["none", "icon"] },
              "intercom",
              "airbnb",
              "whatsapp",
            ),
            ...alt(
              "Note",
              "Show quiet response-time guidance or channel rules without interrupting reading.",
              { tone: ["neutral"], media: ["none"] },
              "intercom",
              "slack",
            ),
          ],
          highlight: contextCard,
          collection: bubbles,
          actions: replyComposer,
        },
        "Send",
      ),
    ),
    sub_thread: participant(
      "chat",
      "Thread · {thread_topic}",
      {
        summary: alt(
          "Note",
          "Remind senders that replies stay inside this sub-thread unless broadcast is enabled.",
          { tone: ["neutral"], media: ["none"] },
          "slack",
        ),
        highlight: parentCard,
        collection: bubbles,
        related: alt(
          "Chips",
          "Offer an explicit Also send to channel opt-in while keeping thread replies quiet by default.",
          { lead: ["none"] },
          "slack",
        ),
        actions: [
          ...alt(
            "Composer",
            "Compose a focused reply inside the sub-thread with the parent message pinned above.",
            { detail: ["brief", "full"] },
            "slack",
            "whatsapp",
          ),
          ...alt(
            "Button",
            "Return to the parent conversation without losing thread context.",
            { emphasis: ["normal"] },
            "slack",
          ),
        ],
      },
      "Send reply",
    ),
    thread_reply_posted: participant(
      "detail",
      "Reply posted",
      {
        summary: [
          ...alt(
            "Banner",
            "Confirm whether the sub-thread reply stayed quiet or also posted to the main channel.",
            { tone: ["good", "neutral"], media: ["icon", "none"] },
            "slack",
          ),
          ...alt(
            "Note",
            "State the updated reply count on the parent message clearly.",
            { tone: ["neutral"], media: ["none"] },
            "slack",
          ),
        ],
        facts,
        actions: alt("Button", "Return to the conversation thread.", { emphasis: ["normal"] }, "slack"),
      },
      "Back to thread",
    ),
    queue_wait: participant(
      "detail",
      "Waiting for support",
      {
        summary: [
          ...alt(
            "Stats",
            "Show queue position and typical reply time only when backed by live queue estimates.",
            { arrange: ["grid", "rows"] },
            "intercom",
          ),
          ...alt(
            "Banner",
            "Explain expected response time while the conversation awaits an available responder.",
            { tone: ["neutral"], media: ["icon", "none"] },
            "intercom",
          ),
        ],
        facts: [...handoff, ...facts],
        actions: alt(
          "Button",
          "Return to the conversation thread while waiting.",
          { emphasis: ["quiet", "normal"] },
          "intercom",
        ),
      },
      "Return to thread",
    ),
    triage: withHeader(
      inboxHeader,
      responder("list", "Triage inbox", {
        context: [
          ...alt("Segmented", "Segment queues into Mine, Unassigned, Snoozed, and Closed.", {}, "intercom"),
          ...alt("Search", "Search customer or guest threads by name, booking, or reference.", {}, "airbnb"),
        ],
        summary: [
          ...alt(
            "Chips",
            "Switch quickly between SLA-due, Unread, and Reservations queues.",
            { lead: ["none", "icon"] },
            "intercom",
            "airbnb",
          ),
          ...alt(
            "FilterBar",
            "Filter triage threads by assignee, queue status, or channel.",
            { detail: ["full", "brief"] },
            "intercom",
          ),
        ],
        collection: [
          ...alt(
            "WorkQueueRow",
            "Triage incoming conversations with SLA wait state, reference, and assignee.",
            { detail: ["full", "brief"] },
            "intercom",
            "airbnb",
          ),
          ...alt(
            "List",
            "Scan grouped responder conversations when lightweight rows fit better than SLA queues.",
            {
              arrange: ["rows"],
              group: ["sections", "none"],
              lead: ["thumb", "icon", "none"],
              trail: ["badge", "chevron"],
              detail: ["full", "brief"],
            },
            "airbnb",
            "slack",
          ),
        ],
      }),
    ),
    respond: withHeader(
      threadHeader,
      responder(
        "chat",
        "{participant_name}",
        {
          highlight: contextCard,
          facts,
          collection: bubbles,
          related: alt(
            "FileList",
            "List shared files exchanged in the thread with clear names and sizes.",
            { detail: ["full", "brief"] },
            "whatsapp",
            "slack",
          ),
          actions: replyComposer,
        },
        "Send & resolve",
      ),
    ),
    quick_reply_respond: withHeader(
      threadHeader,
      responder(
        "chat",
        "{participant_name}",
        {
          summary: [
            ...alt(
              "Banner",
              "Indicate active auto-translation and keep original wording inspectable.",
              { tone: ["neutral"], media: ["icon", "none"] },
              "airbnb",
            ),
            ...alt(
              "Note",
              "Show response SLA or placeholder context above the reply stream.",
              { tone: ["neutral"], media: ["none"] },
              "intercom",
              "airbnb",
            ),
          ],
          highlight: contextCard,
          collection: bubbles,
          related: quickReplies,
          actions: replyComposer,
        },
        "Send & resolve",
      ),
    ),
    snoozed: responder(
      "detail",
      "Waiting on {participant_name}",
      {
        summary: [
          ...handoff,
          ...alt(
            "Banner",
            "Explain that any reply from the participant automatically reopens the thread.",
            { tone: ["neutral"], media: ["icon", "none"] },
            "intercom",
          ),
        ],
        facts,
        actions: alt(
          "Button",
          "Reopen the thread manually if the responder needs to follow up first.",
          { emphasis: ["normal"] },
          "intercom",
        ),
      },
      "Reopen thread",
    ),
    resolved: { role: "responder", ...settledOutcome },
    rate_conversation: participant(
      "form",
      "Rate this conversation",
      {
        summary: [
          ...alt(
            "Banner",
            "Explain that replying again cancels the survey and reopens the conversation.",
            { tone: ["neutral"], media: ["none", "icon"] },
            "intercom_rating",
          ),
          ...alt(
            "Note",
            "Keep the closed conversation reference visible beside the satisfaction prompt.",
            { tone: ["neutral"], media: ["none"] },
            "intercom_rating",
          ),
        ],
        collection: alt(
          "Scale",
          "Collect a 1 to 5 post-resolution conversation rating cleanly.",
          { emphasis: ["normal", "hero"], detail: ["full", "brief"] },
          "intercom_rating",
        ),
        actions: [
          ...alt(
            "Actions",
            "Pair Submit rating with Reply to reopen so participants stay in control.",
            { arrange: ["grid", "rows"] },
            "intercom_rating",
          ),
          ...alt(
            "Button",
            "Submit the chosen conversation rating.",
            { emphasis: ["normal"] },
            "intercom_rating",
          ),
        ],
      },
      "Submit rating",
    ),
    rating_saved: participant(
      "success",
      "Feedback recorded",
      {
        highlight: alt(
          "Success",
          "Confirm the post-conversation rating without reopening the closed thread.",
          { detail: ["full"] },
          "intercom_rating",
          "hig",
        ),
        facts: handoff,
      },
      undefined,
      "record_arrive",
    ),
  },
  states: {
    empty: {
      ...screen(
        "list",
        "{inbox_title}",
        {
          highlight: alt(
            "Empty",
            "Distinguish an empty participant inbox from responder inbox zero.",
            { detail: ["full", "brief"] },
            "intercom",
            "whatsapp",
          ),
          context: alt(
            "Note",
            "Offer a calm next step such as starting a conversation or checking snoozed threads.",
            { tone: ["neutral"], media: ["none"] },
            "intercom",
          ),
        },
        "Start a conversation",
      ),
      copy: { title: "{inbox_title}", primaryAction: "Start a conversation", empty: "{empty_line}" },
    },
    waiting: {
      ...screen(
        "detail",
        "{waiting_title}",
        {
          summary: [
            ...alt(
              "Banner",
              "Show offline queuing or expected support wait status honestly without faking delivery ticks.",
              { tone: ["warn", "neutral"], media: ["icon", "none"] },
              "whatsapp",
              "intercom",
            ),
            ...handoff,
          ],
          facts,
        },
        "Return to thread",
      ),
      copy: { title: "{waiting_title}", primaryAction: "Return to thread", waiting: "{waiting_line}" },
    },
    error: screen(
      "detail",
      "Message not sent",
      {
        context: alt(
          "Banner",
          "Keep the unsent draft inline with a bad-tone error and one-tap Retry without discarding text.",
          { tone: ["bad"], media: ["icon", "none"] },
          "whatsapp",
          "hig",
        ),
        facts,
        actions: [
          ...alt(
            "Actions",
            "Offer Retry send beside Discard draft on an unrecoverable or failed message send.",
            { arrange: ["grid", "rows"] },
            "whatsapp",
            "hig",
          ),
          ...alt(
            "Button",
            "Return to the thread with the unsent draft preserved.",
            { emphasis: ["normal"] },
            "hig",
          ),
        ],
      },
      "Retry send",
    ),
    refusal: screen(
      "detail",
      "Replies unavailable",
      {
        facts,
        context: [
          ...alt(
            "Banner",
            "Remove the composer on archived, blocked, or locked threads and offer a valid next step.",
            { tone: ["warn", "neutral"], media: ["icon", "none"] },
            "slack",
            "intercom",
          ),
          ...alt(
            "Note",
            "Explain clearly why replies are disabled without offering a blind retry.",
            { tone: ["neutral"], media: ["none"] },
            "slack",
            "intercom",
          ),
        ],
        actions: alt(
          "Button",
          "Start a new thread or return to the inbox when this conversation cannot accept replies.",
          { emphasis: ["normal", "quiet"] },
          "intercom",
          "slack",
        ),
      },
      "Start a new conversation",
    ),
    success: settledOutcome,
  },
  options: {
    threaded_replies: {
      when: "Use dedicated side sub-threads with optional channel broadcast instead of inline quoted replies for busy multi-topic channels.",
      steps: ["sub_thread", "thread_reply_posted"],
    },
    support_queue_sla: {
      when: "Surface dynamic expected reply time and live queue wait visibility for asynchronous support or host queues.",
      steps: ["queue_wait"],
    },
    responder_accelerators: {
      when: "Add saved quick-reply templates and cross-language auto-translation toggles for hospitality or support responders.",
      steps: ["quick_reply_respond"],
    },
    post_close_rating: {
      when: "Send a delayed post-resolution CSAT rating prompt that cancels if the participant replies again.",
      steps: ["rate_conversation", "rating_saved"],
    },
  },
};
