# Message & Reply (message_reply)

Job: Exchange asynchronous or real-time messages between two or more people or between a customer and a support/host team, keeping conversation context, delivery state, and replies clear. Roles: Sender/Participant (peer, teammate, customer, guest), Recipient/Responder (peer, teammate, support agent, host).

## References

| App | Platform | Source URL | What we looked at |
| --- | --- | --- | --- |
| WhatsApp | iOS, Android, Web | https://faq.whatsapp.com/iphone/security-and-privacy/how-to-check-read-receipts?locale=ml_IN&lang=pl , https://faq.whatsapp.com/424198503229937/?locale=tl_PH&cms_platform=web , and https://apps.apple.com/app/whatsapp-messenger/id310633997 | 1:1 and group thread layout, delivery/read check marks (pending clock, sent, delivered, read, voice-played), quoted inline replies, single-per-user emoji reactions, and native iOS bubble/toolbar chrome. |
| Slack | iOS, Android, Desktop, Web | https://slack.com/help/articles/115000769927-Use-threads-to-organize-discussions and https://apps.apple.com/app/slack/id618783545 | Channel and DM inbox with unread/mention badges, side-panel threaded replies ("Also send to channel" option), multi-emoji reactions, rich composer, and jump-to-unread navigation. |
| Intercom | iOS, Android, Web | https://www.intercom.com/help/en/articles/732436-share-your-expected-response-time , https://www.intercom.com/help/en/articles/9634546-ask-customers-for-a-conversation-rating , and https://apps.apple.com/us/app/intercom-conversations/id1124903310 | Embedded customer messenger, dynamic expected reply time and queue position indicators, open/snoozed/closed conversation lifecycle, mobile agent triage inbox, auto-reopen on customer reply, and post-close CSAT rating handoff. |
| Airbnb Messaging | iOS, Android, Web | https://www.airbnb.com/help/article/2898 and https://apps.apple.com/app/airbnb/id401626263 | Guest-host conversation thread tied to a reservation context card, host quick-reply templates with booking placeholders, AI-suggested replies, and automatic cross-language message translation. |
| Refero & Mobbin (Chat & Messages patterns) | iOS, Web | https://refero.design and https://mobbin.com | Cross-app comparison of mobile bubble streams vs. desktop sidebar-plus-drawer thread layouts, sticky attachment toolbars, and empty-inbox states across WhatsApp, Slack, Intercom, and conversational assistants. |
| 60fps.design & Godly (Messaging motion) | iOS, Web | https://60fps.design and https://godly.website | Real-product motion patterns for bubble scale-in arrival, staggered typing-indicator dots, swipe-to-reply spring resistance, and expandable thread slide-over drawers. |

## Common flow

### Role: Sender / Participant (peer, teammate, customer, guest)

1. **Inbox / Conversation list**
   - Shows top to bottom: header with search and filter controls (All, Unread, Archived/Closed), optional pinned or active status banner, and a reverse-chronological list of conversations with participant avatar, name/channel, latest message preview, timestamp, and unread count or mention badge.
   - Primary action: Tap a conversation row to open it, or tap "New message" to start one.
   - Next: Opens the conversation thread scrolled to the latest message or the first unread divider.
2. **Conversation thread & reply**
   - Shows top to bottom: header with counterpart name/avatar and presence or response-time cue (e.g., "Typically replies in under 10 minutes" on Intercom), optional contextual header card (reservation summary on Airbnb, pinned topic on Slack), chronological message stream grouped by date with delivery/read ticks (WhatsApp) and inline reactions, and a bottom reply composer with attachment/voice/emoji triggers.
   - Primary action: Type a reply (or quote a specific message / start a sub-thread) and tap "Send".
   - Next: Appends the outgoing message optimistically with a pending state, transitions to sent/delivered/read as acknowledgments arrive, and clears the composer.
3. **Contextual reply / Thread detail (optional branch)**
   - Shows top to bottom: parent message anchored at the top, nested replies below it (Slack side/detail thread) or quoted snippet pinned above the composer (WhatsApp), optional "Also send to channel" toggle (Slack), and the reply composer.
   - Primary action: "Send reply".
   - Next: Posts into the thread and updates the reply count badge on the parent message.

### Role: Recipient / Responder (support agent, host, teammate)

1. **Triage / Agent inbox**
   - Shows top to bottom: segmented queue views (Mine, Unassigned, Snoozed, Closed on Intercom; All, Unread, Reservations on Airbnb), search/filter bar, and conversation queue rows showing customer/guest identity, SLA or wait-time badge, and last snippet.
   - Primary action: Open the highest-priority conversation.
   - Next: Opens the responder thread view with context panel.
2. **Respond & resolve**
   - Shows top to bottom: customer/booking context facts (reservation dates on Airbnb, account/ticket state on Intercom), message stream (with automatic translation toggle on Airbnb when languages differ), suggested or saved quick-reply templates (`CannedReplies` on Airbnb/Intercom), reply composer, and conversation state controls (Snooze, Close/Resolve).
   - Primary action: Insert/edit a reply and tap "Send" (or "Send & close").
   - Next: Delivers the message to the participant; if closed, marks the conversation resolved and optionally queues a delayed post-conversation CSAT prompt (Intercom).

## States

- **Empty**
  - Participant: No conversations yet — shows a friendly empty state with a primary "Start a conversation" button or suggested contacts/help articles (Intercom self-service search before chat).
  - Responder: Inbox zero — shows a calm "All caught up" state with a link to view snoozed or recently closed threads.
- **Waiting**
  - Participant: Message queued offline shows a pending clock icon (WhatsApp) and an offline banner; waiting for a support team shows dynamic expected response time or live queue position ("#3 in queue" on Intercom); active peer response shows a subtle typing indicator.
  - Responder: Waiting on customer reply — thread sits in "Snoozed" or "Waiting on customer" state and automatically reopens to the active inbox if the customer writes back.
- **Error**
  - Failed send (dropped connection, attachment too large, server timeout) keeps the unsent bubble inline with a bad-tone failure indicator and a one-tap "Retry" / "Delete" action, never silently discarding the text.
- **Refusal**
  - Blocked recipient, archived/read-only channel (Slack), closed conversation that disallows reopening (Intercom workflow lock), or messaging outside policy — disables the composer and replaces it with a clear explanatory banner ("This channel is archived" / "You can no longer reply to this conversation") and a valid next step (e.g., "Start a new conversation").
- **Success**
  - Outgoing bubble settles immediately with delivery/read ticks (single check sent, double check delivered, highlighted double check read on WhatsApp); closing a support thread shows a resolved banner and optional satisfaction rating handoff (Intercom).

## Where apps differ and why

- **Threading model — OPTION**: A: Inline quoted replies inside a single linear stream (WhatsApp), fits 1:1 and small group chats where chronological flow is paramount; B: Dedicated side-panel sub-threads per message with optional "Also send to channel" broadcast (Slack), fits busy multi-topic work channels to prevent cross-talk; C: Flat ticket/reservation stream with lifecycle status (Intercom, Airbnb), fits goal-oriented support or booking threads that reach resolution.
- **Read receipts & presence — OPTION**: A: Per-message sent/delivered/read ticks with reciprocal privacy toggle (WhatsApp), fits personal messaging where sender certainty matters; B: Expected reply time and live queue number (Intercom), fits asynchronous support queues where individual read ticks create pressure; C: Unread dividers and channel-level mention badges without per-message read ticks (Slack), fits team workspaces where asynchronous reading is expected.
- **Responder accelerators — OPTION**: A: Saved quick replies with dynamic placeholders and AI suggestions plus auto-translation (Airbnb, Intercom), fits repetitive hospitality and support workflows; B: Freeform rich composer with formatting, `@mentions`, and emoji reactions (Slack, WhatsApp), fits open-ended peer collaboration.
- **Inbox row layout — SLOT (`collection`)**: A: Compact avatar + name + snippet + unread badge list (WhatsApp, Slack), fits high-density personal/team chats; B: Structured queue rows with status/SLA/booking tags (Intercom, Airbnb host inbox), fits operational triage.
- **Post-resolution follow-up — OPTION**: A: Automated delayed CSAT rating prompt after closing a conversation, cancelled if the user replies within the grace window (Intercom), fits customer support quality tracking; B: No closure state — conversations remain open indefinitely (WhatsApp, Slack), fits ongoing relationships.

## Slot alternatives (mapped to our catalog)

### Step 1: Inbox / Conversation list
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`) — inbox title and primary compose trigger (all).
  - `Search` (`emphasis: quiet`, `detail: brief`) — quick search across people, channels, and message text (WhatsApp, Slack, Airbnb).
- `context`
  - `Segmented` (`emphasis: quiet`, `labels: key`) — switch between 2–4 inbox views (e.g., All / Unread / Archived, or Open / Snoozed / Closed) (Intercom, Airbnb).
  - `FilterBar` (`emphasis: quiet`, `overflow: peek`) — multi-facet inbox filtering by channel, assignee, or status (Slack, Intercom).
  - `Chips` (`arrange: strip`, `overflow: peek`, `emphasis: quiet`) — lightweight quick filters like Unread, Mentions, Groups (WhatsApp, Slack).
- `collection`
  - `List` (`arrange: rows`, `group: none`, `lead: avatar`, `trail: badge`, `mark: new`) — standard peer/DM conversation list with unread counts (WhatsApp, Slack).
  - `WorkQueueRow` (`arrange: rows`, `detail: full`, `lead: avatar`, `trail: badge`, `tone: warn`) — operational queue rows showing SLA/wait state and assignee for support/host triage (Intercom, Airbnb).
  - `requests:RequestQueue` (`detail: full`, `group: sections`) — pack-specialized support/request queue when triage states and SLA indicators are first-class (Intercom).
- `actions`
  - `Button` (`emphasis: hero`) — "New message" compose CTA (all).
  - `TabBar` (`labels: key`) — switch between Chats, Threads/Updates, and Profile/Settings with live unread count badges (WhatsApp, Slack, Airbnb).

### Step 2: Conversation thread & reply
- `header`
  - `Header` (`emphasis: normal`, `detail: brief`, `lead: avatar`) — counterpart name, avatar, and online/channel status (WhatsApp, Slack, Airbnb).
  - `Profile` (`emphasis: quiet`, `detail: brief`, `lead: avatar`) — compact participant/agent header card with role or availability (Intercom, Airbnb).
- `context`
  - `Banner` (`emphasis: quiet`, `tone: neutral`, `detail: brief`) — expected response time / queue position (Intercom), auto-translation notice with "View original" toggle (Airbnb), or offline/read-only warning (WhatsApp, Slack).
  - `Card` (`emphasis: quiet`, `media: thumb`, `detail: brief`) — pinned booking, order, or ticket context anchored above the thread (Airbnb, Intercom).
  - `requests:SlaPolicy` (`emphasis: quiet`, `tone: warn`) — visible response-time SLA indicator for support responders (Intercom).
- `collection`
  - `Bubbles` (`arrange: rows`, `group: dates`, `detail: full`) — chronological chat bubbles with sender alignment, timestamps, and delivery state (WhatsApp, Slack, Airbnb).
  - `requests:RequestThread` (`detail: full`, `group: dates`) — support/ticket thread with internal notes vs. customer-visible replies and status events (Intercom).
  - `Player` (`emphasis: quiet`, `aspect: wide`) — inline audio/voice message playback inside or linked from a thread (WhatsApp, Slack).
  - `Gallery` (`arrange: strip`, `aspect: square`, `overflow: peek`) or `FileList` (`arrange: rows`, `lead: icon`) — shared photos and file attachments within the conversation (WhatsApp, Slack, Intercom).
- `related` (Responder accelerators & post-close)
  - `requests:CannedReplies` (`arrange: strip`, `overflow: peek`, `emphasis: quiet`) — one-tap saved/AI-suggested quick replies above the composer (Airbnb, Intercom).
  - `Chips` (`arrange: strip`, `overflow: peek`, `emphasis: quiet`) — quick-reply suggestion chips for simple guest/customer responses (Intercom, Airbnb).
  - `Scale` (`emphasis: normal`, `labels: all`) — inline CSAT rating prompt sent after conversation closure (Intercom).
- `actions`
  - `Composer` (`emphasis: normal`, `detail: full`, `labels: none`) — multi-line reply bar with disabled send when empty and inline attachment/voice triggers; stays pinned above the keyboard on mobile or anchored to the bottom of a side drawer on desktop (all, Refero Chat & Messages).
  - `Sheet` (`emphasis: normal`, `detail: brief`) — attachment picker, message action menu (Reply, React, Copy, Forward, Mark unread), or quick-reply manager; desktop web apps often pair this with an expandable side-panel thread drawer rather than a full-screen push (WhatsApp, Slack, Airbnb, Refero).
  - `requests:RequestResolution` (`emphasis: quiet`, `tone: good`) — responder close/snooze/resolve controls (Intercom).

## Motion

- **New message arrival**: Incoming or newly sent bubble scales up smoothly from the bottom edge as the conversation list reorders seamlessly to make room (`record_arrive` fits a new message landing in the thread; observed on 60fps.design and Godly chat patterns).
- **Presence & typing feedback**: Live counterpart activity uses staggered bouncing or pulsing dots inside a compact bubble placeholder to reduce perceived latency while waiting (`none` — subtle ambient loop, not a data-viz signature).
- **Quick-reply / reaction confirm**: Submitting a CSAT rating or closing a resolved conversation uses a brief checkmark completion burst (`check_burst` fits the resolved/rated confirmation; lightweight emoji reaction toggles use a quick pop/scale micro-interaction with `none`).
- **Unread jump, swipe-to-reply & thread drawers**: Dragging a bubble horizontally to quote-reply (WhatsApp) uses tactile spring resistance that snaps back on release, while opening a sub-thread or attachment sheet slides over with a subtle backdrop blur and spring curve (`card_swipe` is for deck swiping, so `none`).
- **Refusal / failed send**: Inline error tint and retry control appear in place without disruptive animation (`none`).

## Copy patterns

- **Titles**: "Messages", "Inbox", "Thread", "#design-review".
- **Primary action labels**: "Send", "Reply", "Reply in thread", "Mark resolved", "Start a conversation".
- **Composer placeholders**: "Write a message…", "Reply to thread…", "Add a quick reply…".
- **Empty lines**: "No messages yet. Say hello to get things started.", "You're all caught up. No open conversations right now."
- **Waiting lines**: "Usually replies in under 15 minutes", "You're #3 in line—we'll notify you here as soon as an agent joins.", "Waiting to send—will deliver when you're back online."
- **Refusal lines**: "This conversation is closed. Start a new thread if you still need help.", "This channel is archived and read-only."

## Edge cases

- **Offline queuing & ordering**: Outgoing messages written offline must queue locally with a clear pending clock indicator and preserve send order when connectivity returns.
- **Read-receipt reciprocity & group exception**: Turning off read receipts hides both outgoing and incoming read status in 1:1 chats, while group chats still track delivery/read per member (WhatsApp).
- **Cross-language auto-translation**: Auto-translated messages must indicate that translation is active and offer a one-tap toggle to inspect the original text (Airbnb) to avoid misunderstandings over addresses or numbers.
- **Reopening closed support threads**: A customer replying to a closed thread should either automatically reopen it and cancel any pending CSAT survey (Intercom 10-second grace window) or clearly explain that a new thread is required.
- **Thread broadcast vs. quiet reply**: In team chat, replying inside a sub-thread should stay out of the main channel unless the sender explicitly opts into "Also send to channel" (Slack).
- **Duplicate taps & empty sends**: The send control stays disabled when the composer contains only whitespace, and rapid taps must be deduplicated against a client message ID.

## Catalog synthesis (U25)

The source observations above remain the research input. The executable blueprint uses the current catalog contract rather than treating illustrative variant names as supported API:

- `Bubbles` (`collection`) and `Composer` (`actions`) support `detail: full | brief`; `Composer` (`style: "reply"`) disables sending when empty or whitespace-only.
- `List` uses `lead: thumb | icon | none`, `trail: badge | chevron`, `group: none | sections`, and `arrange: rows` for inbox lists; `WorkQueueRow` supports `detail: full | brief` for responder triage queues.
- `Profile` (`header`, `detail: full | brief`, `media: thumb | none`), `Search`, `Segmented`, `FilterBar` (`detail: full | brief`), `Chips` (`lead: none | icon`), `Card`, `Banner`, `Note`, `FileList`, `Stats`, `Scale` (`emphasis: normal | hero`, `detail: full | brief`), `KeyValue`, `HandoffReceipt`, `Success`, `Empty`, `Actions`, and `Button` compose the bounded core blueprint.
- Pack-only components (`requests:RequestQueue`, `requests:RequestThread`, `requests:CannedReplies`, `requests:SlaPolicy`, `requests:RequestResolution`) stay outside the bounded core flow registry.
- `record_arrive` applies only to settled `HandoffReceipt` outcomes (`resolved`, `rating_saved`, `states.success`), never to plain message bubbles, queue waits, snoozed holds, offline queues, errors, or refusals.
- [Played gallery flow at 390 px](../evidence/message_reply-390.png) (calm light, simulated records).
