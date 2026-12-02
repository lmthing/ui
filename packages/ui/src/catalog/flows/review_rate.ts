import { prompt } from "../../entry/flow-review_rate.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, screen, step, facts, field, handoff, error } = screenParts("airbnb");
const reviewer = step("reviewer");
const subject = step("subject");

const itemContext = [
  ...alt(
    "Card",
    "Show a compact summary of the completed stay, order, or place before rating.",
    { emphasis: ["normal", "quiet"], media: ["thumb", "none"], detail: ["brief", "full"] },
    "airbnb",
    "amazon",
    "google_maps",
  ),
  ...alt(
    "Profile",
    "Show the driver, host, or provider avatar and name when rating a person-led service.",
    { media: ["thumb", "none"], detail: ["brief", "full"] },
    "uber",
    "airbnb",
  ),
  ...alt(
    "Steps",
    "Indicate progress when the review spans multiple guided steps.",
    { detail: ["brief", "full"] },
    "airbnb",
  ),
];
const overallScale = alt(
  "Scale",
  "Lead with an immediate 1-5 star rating so tapping a score starts the review.",
  { emphasis: ["hero", "normal"], detail: ["brief", "full"] },
  "uber",
  "google_maps",
  "amazon",
  "airbnb",
);
const stepProgress = [
  ...alt(
    "Steps",
    "Show current step position in a multi-screen guided review.",
    { detail: ["full", "brief"] },
    "airbnb",
  ),
  ...alt(
    "Note",
    "Recap the selected item and score when the review flows in a single sequence.",
    { tone: ["neutral"], media: ["none"] },
    "uber",
    "google_maps",
  ),
];
const tagChoice = [
  ...alt(
    "Chips",
    "Offer quick compliment badges on high scores or issue tags on low scores and quick place attributes.",
    { lead: ["icon", "none"] },
    "uber",
    "google_maps",
  ),
  ...alt(
    "Choice",
    "Use structured labelled rows when attribute prompts or issue reasons need brief explanation.",
    { detail: ["brief", "full"] },
    "google_maps",
    "uber",
  ),
];
const textEntry = [
  ...alt(
    "Composer",
    "Provide a multi-line review or reply box with character guidance and optional photo attachment.",
    { detail: ["full", "brief"] },
    "airbnb",
    "google_maps",
    "amazon",
  ),
  ...alt(
    "Field",
    "Use a concise single-line input for a review headline or short focused comment.",
    { detail: ["full", "brief"] },
    "amazon",
  ),
];
const mediaRelated = [
  ...alt(
    "FileList",
    "Show attached photos or clips with upload status and removal controls before or after submission.",
    { detail: ["full", "brief"] },
    "amazon",
    "google_maps",
  ),
  ...alt(
    "Gallery",
    "Preview attached review photos in a compact horizontal strip or grid.",
    { arrange: ["strip", "grid"], aspect: ["wide", "auto"], detail: ["brief", "full"] },
    "google_maps",
    "amazon",
  ),
];
const submitActions = [
  ...alt(
    "Button",
    "Use one clear primary submit action.",
    { emphasis: ["normal"] },
    "airbnb",
    "google_maps",
    "amazon",
  ),
  ...alt(
    "Actions",
    "Pair Skip or Save draft beside Submit when written commentary is optional.",
    { arrange: ["rows", "grid"] },
    "uber",
    "airbnb",
  ),
];
const settledHighlight = alt(
  "Success",
  "Confirm submission immediately while stating whether the review is live, queued, or sealed.",
  { detail: ["full", "brief"] },
  "google_maps",
  "uber",
  "amazon",
);
const settledFacts = [
  ...handoff,
  ...alt(
    "KeyValue",
    "Show compact receipt facts when no role hand-off card is needed.",
    { arrange: ["rows"] },
    "google_maps",
    "amazon",
  ),
];
const publishedScreen = screen(
  "success",
  "Review posted",
  { highlight: settledHighlight, facts: settledFacts },
  "Done",
  "record_arrive",
);
const baseError = error("Review not posted", "Return to draft");

export const reviewRate: FlowBlueprint<"review_rate"> = {
  ...prompt,
  id: "review_rate",
  title: "Review and rate",
  roles: ["reviewer", "subject"],
  references: {
    airbnb: {
      app: "Airbnb",
      url: "https://www.airbnb.com/help/article/13",
      observation:
        "Double-blind 14-day review window, subcategory star ratings, split public review and private note, and immediate host replies.",
    },
    uber: {
      app: "Uber",
      url: "https://www.uber.com/gr/en/drive/basics/how-ratings-work/",
      observation:
        "Post-ride 1-5 star rating branching into compliment badges or issue reasons, optional tipping, and rolling aggregate scores.",
    },
    google_maps: {
      app: "Google Maps",
      url: "https://support.google.com/maps/answer/6230175?hl=en&co=GENIE.Platform%3DDesktop",
      observation:
        "Single-sheet rating, structured place attributes, optional photo attachments, immediate publish, and owner responses.",
    },
    amazon: {
      app: "Amazon",
      url: "https://www.aboutamazon.com/news/retail/amazon-customer-reviews-star-ratings",
      observation:
        "Order-linked overall stars plus feature ratings, headline and written review, photo upload, and 24-48h moderation hold.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation:
        "Confirm settled submissions clearly while keeping form input recoverable on upload or validation failure.",
    },
  },
  steps: {
    prompt: reviewer(
      "form",
      "Rate {subject}",
      {
        summary: itemContext,
        highlight: overallScale,
        context: [
          ...alt(
            "Banner",
            "Show deadline or eligibility guidance when the review window is time-bounded.",
            { tone: ["warn", "neutral"], media: ["icon", "none"] },
            "airbnb",
          ),
          ...alt(
            "Timer",
            "Count down remaining time before a blind review window closes.",
            { figures: ["short", "exact"] },
            "airbnb",
          ),
        ],
      },
      "Continue",
    ),
    tags: reviewer(
      "form",
      "{tag_prompt}",
      { summary: stepProgress, highlight: overallScale, collection: tagChoice, actions: submitActions },
      "Continue",
    ),
    sub_ratings: reviewer(
      "form",
      "Rate {subcategory}",
      {
        summary: stepProgress,
        collection: [
          ...alt(
            "Scale",
            "Stack subcategory star ratings such as cleanliness, communication, or value.",
            { emphasis: ["normal", "quiet"], detail: ["brief", "full"] },
            "airbnb",
            "amazon",
          ),
          ...alt(
            "Choice",
            "Use structured rating choices when attributes map to fixed qualitative levels.",
            { detail: ["brief", "full"] },
            "google_maps",
          ),
        ],
      },
      "Next",
    ),
    write: reviewer(
      "form",
      "Write a review",
      {
        summary: [
          ...alt(
            "Card",
            "Recap the item, selected score, and tags above the review box.",
            { emphasis: ["normal", "quiet"], media: ["none", "thumb"], detail: ["full", "brief"] },
            "airbnb",
            "amazon",
            "google_maps",
          ),
          itemContext[2]!,
        ],
        collection: textEntry,
        related: mediaRelated,
        context: [
          ...alt(
            "Banner",
            "Remind reviewers of public visibility and content guidelines before posting.",
            { tone: ["neutral"], media: ["icon", "none"] },
            "amazon",
            "google_maps",
          ),
          ...alt(
            "Note",
            "Give brief writing prompts or character guidance beside the review box.",
            { tone: ["neutral"], media: ["none"] },
            "airbnb",
          ),
        ],
        actions: submitActions,
      },
      "Submit review",
    ),
    private_note: reviewer(
      "form",
      "Add a private note",
      {
        summary: alt(
          "Note",
          "State clearly that the private note goes only to the subject and stays off the public listing.",
          { tone: ["neutral"], media: ["icon", "none"] },
          "airbnb",
        ),
        collection: textEntry,
        actions: submitActions,
      },
      "Submit review",
    ),
    add_tip: reviewer(
      "form",
      "Add a tip",
      {
        summary: [itemContext[1]!, itemContext[0]!],
        // TipSelector (docs/flows/components/TipSelector.md) is proposed for subtotal-calculated tip presets, inline custom entry, and No tip. Until then use Chips or Choice for presets and Field for a custom tip.
        collection: [
          ...alt("Chips", "Offer preset gratuity amounts with a No tip option.", { lead: ["none"] }, "uber"),
          ...alt(
            "Choice",
            "List preset tips with a Custom tip row when labels need detail.",
            { detail: ["brief"] },
            "uber",
          ),
        ],
        related: alt(
          "List",
          "Offer a dedicated Custom tip row that opens a numeric entry screen.",
          { arrange: ["rows"], lead: ["none"], trail: ["chevron"] },
          "uber",
        ),
        actions: submitActions,
      },
      "Submit rating",
    ),
    custom_tip: reviewer("form", "Custom tip", { facts, collection: field }, "Submit rating"),
    published: { role: "reviewer", ...publishedScreen },
    blind_hold: reviewer(
      "detail",
      "Review sealed",
      {
        highlight: handoff,
        facts: [
          ...alt(
            "Timer",
            "Show the countdown until the 14-day blind window closes and publishes the review.",
            { figures: ["short", "exact"] },
            "airbnb",
          ),
          ...facts,
        ],
      },
      "Done",
      "record_arrive",
    ),
    moderation_hold: reviewer(
      "detail",
      "Submitted for review",
      {
        highlight: [
          ...handoff,
          ...alt(
            "Success",
            "Acknowledge receipt while clarifying that automated or human moderation runs before publication.",
            { detail: ["full", "brief"] },
            "amazon",
          ),
        ],
        facts,
      },
      "Done",
    ),
    inbox: subject(
      "list",
      "Reviews",
      {
        summary: [
          ...alt(
            "Review",
            "Show aggregate average score, total count, and 5-bar rating distribution above customer reviews.",
            { detail: ["full", "brief"] },
            "amazon",
            "google_maps",
            "airbnb",
          ),
          ...alt(
            "Stats",
            "Show rolling rating average, trip/stay count, and compliment totals when histograms are withheld.",
            { arrange: ["grid", "rows"] },
            "uber",
            "airbnb",
          ),
        ],
        context: [
          ...alt(
            "Banner",
            "Surface pending blind reviews or protected-rating notices above the inbox.",
            { tone: ["neutral", "warn"], media: ["icon", "none"] },
            "airbnb",
            "uber",
          ),
          ...alt(
            "Chips",
            "Filter received reviews by star level, photo presence, or awaiting reply.",
            { lead: ["none", "icon"] },
            "google_maps",
            "amazon",
          ),
        ],
        collection: [
          ...alt(
            "Review",
            "Render received reviews with star scores, dates, verified status, photos, and threaded replies.",
            { detail: ["full", "brief"] },
            "airbnb",
            "google_maps",
            "amazon",
          ),
          ...alt(
            "List",
            "Use compact rows when scanning many short feedback items before opening a reply.",
            {
              arrange: ["rows"],
              lead: ["none", "icon"],
              trail: ["chevron", "badge"],
              detail: ["full", "brief"],
            },
            "uber",
            "airbnb",
          ),
        ],
      },
      "Reply to review",
      "count_up",
    ),
    reply: subject(
      "form",
      "Reply to {reviewer}",
      {
        summary: [
          ...alt(
            "Review",
            "Keep the original public review visible above the reply composer.",
            { detail: ["full", "brief"] },
            "airbnb",
            "google_maps",
          ),
          ...alt(
            "Card",
            "Recap the review headline, score, and date when replying from a compact inbox row.",
            { emphasis: ["normal"], media: ["none", "thumb"], detail: ["full"] },
            "google_maps",
          ),
        ],
        context: [
          ...alt(
            "Note",
            "Show any confidential private note clearly marked as host-only alongside policy guidance.",
            { tone: ["neutral"], media: ["icon", "none"] },
            "airbnb",
          ),
          ...alt(
            "Banner",
            "Remind the subject that replies publish immediately and are visible to everyone.",
            { tone: ["neutral"], media: ["icon", "none"] },
            "airbnb",
            "google_maps",
          ),
        ],
        collection: textEntry,
      },
      "Post reply",
    ),
    reply_posted: {
      role: "subject",
      ...screen(
        "success",
        "Reply posted",
        { highlight: settledHighlight, facts: settledFacts },
        "Back to reviews",
        "record_arrive",
      ),
    },
  },
  states: {
    empty: {
      ...screen(
        "list",
        "{empty_title}",
        {
          highlight: alt(
            "Empty",
            "Explain when no eligible completed items or received reviews exist yet, and offer a browse exit.",
            { detail: ["full", "brief"] },
            "airbnb",
            "uber",
          ),
        },
        "View past reviews",
      ),
      copy: { title: "{empty_title}", primaryAction: "View past reviews", empty: "{empty_line}" },
    },
    waiting: {
      ...screen("detail", "Review pending", {
        summary: [
          ...handoff,
          ...alt(
            "Banner",
            "Explain the moderation or double-blind release condition while waiting.",
            { tone: ["neutral"], media: ["icon", "none"] },
            "amazon",
            "airbnb",
          ),
        ],
        facts: [
          ...alt(
            "Timer",
            "Show time remaining until blind release.",
            { figures: ["short", "exact"] },
            "airbnb",
          ),
          ...facts,
        ],
      }),
      copy: { title: "Review pending", waiting: "{waiting_line}" },
    },
    error: {
      ...baseError,
      slots: {
        ...baseError.slots,
        related: alt(
          "FileList",
          "Flag failed photo uploads for retry or removal without wiping drafted stars or text.",
          { detail: ["full"] },
          "amazon",
          "google_maps",
        ),
      },
    },
    refusal: screen(
      "detail",
      "Review not accepted",
      {
        summary: [
          ...alt(
            "Note",
            "Explain why the submission or edit was refused (expired window, policy, or locked review) and name the right support route.",
            { tone: ["neutral"], media: ["icon", "none"] },
            "airbnb",
            "amazon",
          ),
          ...alt(
            "Banner",
            "Highlight the blocking rule or expired window beside the retained reference.",
            { tone: ["warn", "bad"], media: ["icon", "none"] },
            "airbnb",
            "google_maps",
          ),
        ],
        facts,
        actions: alt(
          "Button",
          "Offer a quiet exit or routing action without promising a blind retry.",
          { emphasis: ["quiet", "normal"] },
          "hig",
        ),
      },
      "Back to review",
    ),
    success: publishedScreen,
  },
  options: {
    double_blind: {
      when: "Use instead of immediate publish when both parties rate each other and reviews stay sealed until both submit or the window closes.",
      steps: ["blind_hold"],
    },
    moderation_queue: {
      when: "Use instead of immediate publish when automated or human moderation holds reviews before listing them publicly.",
      steps: ["moderation_hold"],
    },
    subcategory_ratings: {
      when: "Include structured subcategory star rows alongside the overall rating for multi-dimensional stays or products.",
      steps: ["sub_ratings"],
    },
    private_note: {
      when: "Add a confidential note step visible only to the subject alongside the public review.",
      steps: ["private_note"],
    },
    post_service_tip: {
      when: "Bundle optional gratuity presets and custom tip entry with a post-service rating.",
      steps: ["add_tip", "custom_tip"],
    },
  },
};
