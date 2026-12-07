import type { LDMLPluralRule } from "../../../../catalog";

export const words = {
  roster: {
    status: { booked: "Booked", checked_in: "Checked in", no_show: "Missed" },
    paid: "Paid",
    unpaid: "Unpaid",
    walkin: "Book on the spot",
    promote: "Promote next",
    here: "Here",
    noshow: "Mark missed",
    checkin: (name: string) => `Check-in for ${name}`,
    noShowFor: (name: string) => `Mark ${name} as absent`,
    attendance: "checked in",
    spaces: (form: LDMLPluralRule) => `${form === "one" ? "spot" : "spots"} left`,
    waiting: "waiting",
    metric: (count: string, label: string) => `${count} ${label}`,
    dateTime: (date: string, time: string) => `${date} · ${time}`,
    empty: "No attendees yet",
    success: "Attendance updated",
    full: "No spots left",
    error: "Couldn’t save attendance",
  },
};
