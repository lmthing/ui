export const words = {
  loans: {
    way: { lent: "Lent to ", borrowed: "Borrowed from " },
    since: (date: string) => `Since ${date}`,
    due: (date: string) => `Due back ${date}`,
    condition_out: (note: string) => `At checkout: ${note}`,
    condition_in: (note: string) => `On return: ${note}`,
    overdue: "Overdue",
    dueGap: "\u00a0\u00a0\u00a0",
    returned: "Mark returned",
    returnedOn: (date: string) => `Returned ${date}`,
    remind: { lent: (person: string) => `Remind ${person}`, borrowed: () => "Remind me" },
    reading: (fields: string[]) => fields.join(" · "),
  },
};
