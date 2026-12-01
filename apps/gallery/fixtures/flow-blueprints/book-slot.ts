import { actions, banner, facts, note, receipt, result, type FlowFixture, type PreviewFrame } from "./frames";

const data = {
  service: "Consultation",
  guest: "Mina",
  host: "Booking team",
  reference: "BK-204",
  date: "Tue, 8 Dec",
  unavailable_date: "Wed, 9 Dec",
  time: "10:00",
  change_date: "Thu, 10 Dec",
  change_time: "14:30",
};
const durationAndZone = "30 min · GMT";
const chipTimes = ["10:00", "11:30", "14:30"];
const alternateDays = {
  8: ["Tue, 8 Dec", "10:00"],
  10: ["Thu, 10 Dec", "14:30"],
  15: ["Tue, 15 Dec", "11:30"],
} as const;

function picker(date: string, time: string, next: string, change: boolean, original: string): PreviewFrame {
  return {
    next,
    captions: {
      Chips: `${date} · ${durationAndZone}`,
      List: date,
      Calendar: "Marked dates have an open time",
    },
    slots: {
      ...(change ? { summary: note(`Your original booking stays active: ${original}.`) } : {}),
      collection: {
        Chips: { style: "choose", items: chipTimes.map((label) => ({ label, on: label === time })) },
        Calendar: {
          style: "month",
          month: "December 2026",
          start: 2,
          days: 31,
          selected: Number(date.match(/\d+/)?.[0]),
          marked: Object.keys(alternateDays).map((day) => ({ day: Number(day), tone: "good" })),
        },
        List: {
          rows: chipTimes.map((title) => ({
            title,
            meta: durationAndZone,
            ...(title === time ? { badge: "Selected" } : {}),
            goto: change ? "change_time" : "availability",
          })),
        },
      },
    },
  };
}

const forGuest = (summary?: string) =>
  receipt(data.service, data.reference, data.host, data.guest, "received", summary);
const waiting = (summary?: string) =>
  receipt(data.service, data.reference, data.guest, data.host, "waiting", summary);
const details = (date: string, time: string) =>
  facts([
    ["Service", data.service],
    ["Local time", `${date} at ${time}`],
    ["Appointment", durationAndZone],
    ["Reference", data.reference],
  ]);
const done = (title: string, sub: string) => ({
  slots: { highlight: result(title, sub), facts: forGuest() },
});

export const bookSlot = {
  data,
  options: { request_confirm: "Request and confirm" },
  resolveLink: ({ screen, data, address, get }) => {
    if (screen.id !== "availability" && screen.id !== "change_time") return;
    const scope = `${screen.id}/collection`;
    const changing = screen.id === "change_time";
    const dateKey = changing ? "change_date" : "date";
    const timeKey = changing ? "change_time" : "time";
    const layout = screen.components.find(({ id }) => id === "collection")!.c;
    if (layout === "Calendar") {
      const day = Number(get(`${scope}/$selected`));
      if (!day) return;
      const selected = alternateDays[day as keyof typeof alternateDays];
      return selected
        ? { data: { ...data, [dateKey]: selected[0], [timeKey]: selected[1] } }
        : { inspect: "empty", copy: { ...data, unavailable_date: `${day} Dec` } };
    }
    const index =
      layout === "List"
        ? Number(address.match(/\/r([0-9]+)/)?.[1]) - 1
        : chipTimes.findIndex((_, index) => get(`${scope}/r${index + 1}`) === true);
    const time = chipTimes[index];
    return time === undefined ? undefined : { data: { ...data, [timeKey]: time } };
  },
  steps: (
    { date = data.date, time = data.time, change_date = data.change_date, change_time = data.change_time },
    option,
  ) => {
    const detail = details(date, time);
    const original = `${date} at ${time} GMT`;
    return {
      availability: picker(
        date,
        time,
        option === "request_confirm" ? "request_review" : "review",
        false,
        original,
      ),
      review: { slots: { facts: detail }, next: "confirmed" },
      request_review: { slots: { facts: detail }, next: "awaiting_host" },
      awaiting_host: {
        slots: { summary: waiting("The booking team still needs to accept this time.") },
        next: "host_review",
      },
      host_review: { slots: { facts: detail }, next: "confirmed" },
      confirmed: {
        slots: {
          facts: forGuest(`${original} · 30 min`),
          actions: actions(
            ["Reschedule", "calendar", "change_time"],
            ["Cancel booking", "close", "review_cancel"],
          ),
        },
      },
      change_time: picker(change_date, change_time, "review_change", true, original),
      review_change: {
        slots: {
          facts: facts([
            ["Current time", `${date} at ${time}`],
            ["New time", `${change_date} at ${change_time}`],
            ["Appointment", durationAndZone],
            ["Reference", data.reference],
          ]),
        },
        next: "rescheduled",
      },
      rescheduled: done("New time reserved", `${change_date} at ${change_time} GMT.`),
      review_cancel: { slots: { facts: detail }, next: "cancelled" },
      cancelled: done("Time released", "Your consultation won't take place."),
    };
  },
  states: {
    empty: { next: "availability" },
    waiting: { slots: { summary: waiting() } },
    error: {
      slots: {
        facts: details(data.date, data.time),
        context: banner("Someone reserved this time. Nothing was booked."),
      },
      next: "availability",
    },
    refusal: {
      slots: {
        facts: details(data.date, data.time),
        context: note("The host couldn't take this consultation. No time was reserved."),
      },
    },
    success: done("Time reserved", "Tue, 8 Dec at 10:00 GMT."),
  },
} satisfies FlowFixture;
