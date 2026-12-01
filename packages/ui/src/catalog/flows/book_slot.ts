import { prompt } from "../../entry/flow-book_slot.generated";
import type { FlowBlueprint } from "./blueprint";
import { flowDesignGuidance, screenParts } from "./screens";

const { alt, step, facts, handoff, states, error, refusal, success } = screenParts("calendly");
const guest = step("guest");
const times = [
  ...alt(
    "Chips",
    "Use single-choice chips for two to six quick picks; include the date when the times span days.",
    { lead: ["none"] },
    "calendly",
  ),
  ...alt(
    "Calendar",
    "Use a month grid for dated availability across days; select a day, then show its actual times.",
    { emphasis: ["normal"] },
    "calendly",
    "material",
  ),
  ...alt(
    "List",
    "Use rows for a longer appointment list or times with duration or resource metadata, like a daily agenda.",
    { arrange: ["rows"], lead: ["none"], trail: ["badge"] },
    "google_calendar",
  ),
];
const management = alt(
  "Actions",
  "Group change and cancel on a settled reservation only; don't make cancel the primary action.",
  { arrange: ["grid"] },
  "airbnb",
);

export const bookSlot = {
  ...prompt,
  id: "book_slot" as const,
  title: "Book a slot",
  roles: ["guest", "host"],
  references: {
    calendly: {
      app: "Calendly",
      url: "https://help.calendly.com/hc/en-us/articles/4403226634647-How-to-add-times-to-an-email",
      observation:
        "An invitee can pick directly from a short set of offered times or open the broader scheduling page.",
    },
    airbnb: {
      app: "Airbnb",
      url: "https://www.airbnb.com/help/article/85",
      observation: "A stay can be booked immediately or remain a request until a host accepts it.",
    },
    google_calendar: {
      app: "Google Calendar",
      url: "https://support.google.com/calendar/answer/10729749",
      observation:
        "A booking page exposes open appointment slots for a service rather than the host's private events.",
    },
    material: {
      app: "Material 3",
      url: "https://m3.material.io/components/date-pickers/guidelines",
      observation: "A calendar shows dates in context when browsing by day matters.",
    },
    hig: {
      app: "Apple HIG",
      url: flowDesignGuidance.hig,
      observation:
        "Make a slot that became unavailable recoverable and communicate whether a booking changed.",
    },
  },
  steps: {
    availability: guest("calendar", "Choose a time", { collection: times }, "Review time"),
    review: guest("detail", "Review booking", { facts }, "Confirm booking"),
    request_review: guest("detail", "Review booking request", { facts }, "Request booking"),
    awaiting_host: guest("detail", "Awaiting confirmation", { summary: handoff }, undefined, "record_arrive"),
    host_review: step("host")(
      "detail",
      "Review booking request",
      {
        facts,
        actions: alt(
          "Actions",
          "Give a host two explicit decisions on an actual pending request.",
          {
            arrange: ["grid"],
          },
          "airbnb",
        ),
      },
      "Accept booking",
    ),
    declined: { role: "guest", ...refusal("Booking request declined") },
    confirmed: guest(
      "success",
      "Booking confirmed",
      { facts: handoff, actions: management },
      "Reschedule",
      "record_arrive",
    ),
    change_time: guest(
      "calendar",
      "Choose a new time",
      {
        summary: alt(
          "Note",
          "Show one existing reservation as context beside the picker; keep it active until a change succeeds.",
          {},
          "airbnb",
        ),
        collection: times,
      },
      "Review change",
    ),
    review_change: guest("detail", "Review change", { facts }, "Confirm change"),
    rescheduled: { role: "guest", ...success("Booking rescheduled") },
    review_cancel: guest(
      "detail",
      "Review cancellation",
      {
        facts,
        actions: alt(
          "Actions",
          "Give a safe exit and a neutral release action beside the reservation it will cancel.",
          {
            arrange: ["grid"],
          },
          "airbnb",
        ),
      },
      "Keep booking",
    ),
    cancelled: guest("detail", "Booking cancelled", { facts: handoff }),
  },
  states: states(
    "Availability",
    "No times are open on {unavailable_date}.",
    "Awaiting confirmation",
    "{date} at {time} GMT. The host hasn't confirmed this time.",
    error("Time no longer available", "Choose another time"),
    refusal("Booking request declined"),
    success("Booking confirmed"),
    "Choose another date",
  ),
  options: {
    request_confirm: {
      when: "Use this branch instead of instant review when a host must accept before a time is reserved.",
      steps: ["request_review", "awaiting_host", "host_review", "declined"],
    },
  },
} satisfies FlowBlueprint;
