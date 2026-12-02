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
const schedule = [
  { day: 8, date: "Tue, 8 Dec", time: "10:00" },
  { day: 10, date: "Thu, 10 Dec", time: "14:30" },
  { day: 15, date: "Tue, 15 Dec", time: "11:30" },
  { day: 17, date: "Thu, 17 Dec", time: "16:00" },
];

const openSlots = (...excludedTimes: (string | undefined)[]) =>
  schedule.filter(({ time }) => !excludedTimes.includes(time));

function picker(
  time: string,
  next: string,
  change: boolean,
  original: string,
  available: typeof schedule,
  live: unknown,
): PreviewFrame {
  const selected = available.find((slot) => slot.time === time) ?? available[0]!;
  const defaultDay = selected.day;
  const day = typeof live === "number" ? live : defaultDay;
  const slot = available.find((slot) => slot.day === day);
  const calendarLine = slot ? `${slot.time} GMT` : "No open times";
  return {
    next,
    captions: {
      Chips: `${data.service} · December · GMT`,
      List: `${data.service} · December`,
      Calendar: `${data.service} · ${day} Dec · ${calendarLine}`,
    },
    slots: {
      ...(change ? { summary: note(`Your original booking stays active: ${original}.`) } : {}),
      collection: {
        Chips: {
          style: "choose",
          items: available.map(({ day, time }) => ({
            label: `${day} · ${time}`,
            on: time === selected.time,
          })),
        },
        Calendar: {
          style: "month",
          month: "December 2026",
          start: 2,
          days: 31,
          selected: defaultDay,
          marked: available.map(({ day }) => ({ day, tone: "good" })),
        },
        List: {
          rows: available.map(({ time, day }) => ({
            title: time,
            meta: `${day} Dec · ${durationAndZone}`,
            ...(time === selected.time ? { badge: "Selected" } : {}),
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
  settled: true,
  slots: { highlight: result(title, sub, "calendar"), facts: forGuest() },
});
const declined = (date: string, time: string): PreviewFrame => ({
  settled: true,
  slots: {
    facts: details(date, time),
    context: note("The host couldn't take this consultation. No time was reserved."),
  },
});

export const bookSlot = {
  data,
  options: { request_confirm: "Request and confirm", slot_loss: "Time taken before confirmation" },
  liveKey: (id) => `${id}/collection/$selected`,
  resolveLink: ({ screen, data, address, option, get }) => {
    if (screen.id === "review" && option === "slot_loss" && !data.lost_time)
      return { data: { ...data, lost_time: data.time! }, inspect: "error" };
    if (screen.id !== "availability" && screen.id !== "change_time") return;
    const scope = `${screen.id}/collection`;
    const changing = screen.id === "change_time";
    const dateKey = changing ? "change_date" : "date";
    const timeKey = changing ? "change_time" : "time";
    const collection = screen.components.find(({ id }) => id === "collection")!;
    const available = openSlots(data.lost_time, changing ? data.time : undefined);
    const select = ({ date, time }: (typeof schedule)[number]) => ({
      data: { ...data, [dateKey]: date, [timeKey]: time },
    });
    if (collection.c === "Calendar") {
      const day = Number(get(`${scope}/$selected`) ?? collection.selected);
      const selected = available.find((slot) => slot.day === day);
      return selected
        ? select(selected)
        : { inspect: "empty", copy: { ...data, unavailable_date: `${day} Dec`, retry_step: screen.id } };
    }
    const index =
      collection.c === "List"
        ? Number(address.match(/\/r([0-9]+)/)?.[1]) - 1
        : available.findIndex((_, index) => get(`${scope}/r${index + 1}`) === true);
    return select(available[index] ?? available.find(({ time }) => time === data[timeKey]) ?? available[0]!);
  },
  steps: (
    {
      date = data.date,
      time = data.time,
      change_time = data.change_time,
      change_date = data.change_date,
      lost_time,
    },
    option,
    live,
  ) => {
    const detail = details(date, time);
    const original = `${date} at ${time} GMT`;
    return {
      availability: picker(
        time,
        option === "request_confirm" ? "request_review" : "review",
        false,
        original,
        openSlots(lost_time),
        live,
      ),
      review: { slots: { facts: detail }, next: "confirmed" },
      request_review: { slots: { facts: detail }, next: "awaiting_host" },
      awaiting_host: {
        slots: {
          facts: facts([["Appointment", durationAndZone]]),
          summary: waiting(`${original}. Waiting for the booking team to accept.`),
        },
        handoff: "host_review",
      },
      host_review: {
        slots: {
          facts: detail,
          actions: actions(
            ["Accept booking", "check", "confirmed"],
            ["Decline booking", "close", "declined"],
          ),
        },
      },
      declined: declined(date, time),
      confirmed: {
        settled: true,
        slots: {
          facts: forGuest(`${original} · 30 min`),
          highlight: result("Time reserved", "Your consultation is booked.", "calendar"),
          actions: actions(
            ["Reschedule", "calendar", "change_time"],
            ["Cancel booking", "close", "review_cancel"],
          ),
        },
      },
      change_time: picker(change_time, "review_change", true, original, openSlots(lost_time, time), live),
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
      review_cancel: {
        slots: {
          facts: detail,
          actions: actions(["Keep booking", "arrow_left", "back"], ["Release time", "close", "cancelled"]),
        },
      },
      cancelled: {
        settled: true,
        slots: { facts: { ...forGuest("Time released. Your consultation won't take place."), ...detail } },
      },
    };
  },
  states: ({ date = data.date, time = data.time, retry_step }) => ({
    empty: { next: retry_step ?? "availability" },
    waiting: { slots: { facts: facts([["Appointment", durationAndZone]]), summary: waiting() } },
    error: {
      slots: {
        facts: details(date, time),
        context: banner("Someone reserved this time. Nothing was booked."),
      },
      next: "availability",
    },
    refusal: declined(date, time),
    success: done("Time reserved", `${date} at ${time} GMT.`),
  }),
} satisfies FlowFixture;
