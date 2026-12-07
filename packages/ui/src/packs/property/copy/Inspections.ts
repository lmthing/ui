import {
  appointmentDate,
  numberLine,
  pluralForm,
  timeOfDayLine,
  type StateName,
  type Values,
} from "../../../catalog";
import { propertyWordsFor, type PropertyWords } from "../lang";

type Words = PropertyWords["inspections"];
export const inspectionConditions = ["unrecorded", "good", "worn", "damaged", "not_applicable"] as const;
export const inspectionNoteLimit = 100;
export const inspectionPhotoParts = ["evidence_one", "evidence_two", "evidence_three"] as const;
export const inspectionChoices = inspectionConditions.map((value) => ({
  value,
  label: propertyWordsFor().inspections.condition[value],
}));

type Check = {
  check_ref: string;
  title: string;
  condition: (typeof inspectionConditions)[number];
  note?: string | undefined;
  photos: readonly string[];
  tenantSignoff?: "pending" | "signed" | undefined;
  disputeComment?: string | undefined;
};
type Room = { room_ref: string; title: string; checks: readonly Check[] };
type Report = {
  unit: string;
  date: string;
  kind: keyof Words["kind"];
  rooms: readonly Room[];
  style: "rooms" | "report";
  detail: "full" | "brief";
  finalisedAt?: string | undefined;
  previousRef?: string | undefined;
};

export function inspectionProgress({ rooms }: Pick<Report, "rooms">) {
  const checks = rooms.flatMap(({ checks }) => checks);
  const recorded = checks.filter(({ condition }) => condition !== "unrecorded").length;
  return { recorded, total: checks.length, complete: recorded === checks.length };
}

export function inspectionEditPath(item: Readonly<Values>, wire: Readonly<Values>) {
  const rooms = wire.rooms as Room[];
  const room = rooms.findIndex(({ room_ref }) => room_ref === item.room_ref);
  const check = rooms[room]?.checks.findIndex(({ check_ref }) => check_ref === item.check_ref);
  return check !== undefined && check >= 0 ? ["rooms", room, "checks", check] : undefined;
}

export function inspectionEntries(input: Report) {
  const editable = input.style === "rooms" && !input.finalisedAt;
  return input.rooms.flatMap(({ room_ref, title, checks }) => [
    { room_ref, title, entryKind: "room", visible: true } as const,
    ...checks.map((check) => ({
      ...check,
      room_ref,
      entryKind: "check" as const,
      visible: input.style === "report" || room_ref === input.rooms[0]?.room_ref,
      editable: editable && check.tenantSignoff !== "signed",
      note: check.note ?? "",
      hasPhoto: check.photos.length > 0,
      canAddPhoto: check.photos.length < inspectionPhotoParts.length,
      canDispute: editable && check.tenantSignoff === "pending",
      canSign:
        editable &&
        check.tenantSignoff === "pending" &&
        check.condition !== "unrecorded" &&
        !check.disputeComment,
    })),
  ]);
}

export function inspectionDisplay(input: Values): Values {
  const { style, rooms, room_ref, entries } = input as Report & {
    room_ref?: string;
    entries: ReturnType<typeof inspectionEntries>;
  };
  const selected = rooms.find((room) => room.room_ref === room_ref)?.room_ref ?? rooms[0]?.room_ref;
  return {
    room_ref: selected,
    entries: entries.map((row) => ({
      ...row,
      visible: row.entryKind === "room" || style === "report" || row.room_ref === selected,
    })),
  };
}

export function inspectionSummary(input: Report, lang?: string) {
  const { inspections: words } = propertyWordsFor(lang);
  const { recorded, total } = inspectionProgress(input);
  const at = input.finalisedAt;
  return {
    date: appointmentDate(input.date, lang),
    kind: words.kind[input.kind],
    completion: words.completion(
      numberLine(recorded, lang),
      numberLine(total, lang),
      pluralForm(total, lang),
    ),
    previous: input.detail === "full" && input.previousRef ? words.previous : undefined,
    signed: at
      ? words.signedOff(
          words.dateTime(appointmentDate(at.slice(0, 10), lang), timeOfDayLine(at.slice(11, 16), lang)),
        )
      : undefined,
  };
}

export function readInspection(raw: unknown, state: StateName, lang?: string): string[] {
  if (state !== "filled" && state !== "success") return [];
  const input = raw as Report & {
    entries: (ReturnType<typeof inspectionEntries>[number] & { id: string })[];
    canFinalise: boolean;
  };
  const { inspections: words } = propertyWordsFor(lang);
  const { date, kind, completion, previous, signed } = inspectionSummary(input, lang);
  return [
    ...(state === "success" || input.finalisedAt ? [words.finalised] : []),
    date,
    kind,
    `${completion.count} ${completion.label}`,
    ...(previous ? [previous] : []),
    ...(signed ? [signed] : []),
    ...(input.finalisedAt ? [input.finalisedAt] : []),
    ...input.entries.map((row) =>
      row.entryKind === "room"
        ? `${row.id} ${row.title}`
        : [
            row.id,
            row.title,
            words.condition[row.condition],
            row.note,
            ...row.photos,
            row.tenantSignoff === "signed" && words.coSigned,
            row.tenantSignoff === "pending" &&
              (state === "success" || !row.canDispute) &&
              words.coSignPending,
            row.disputeComment && words.disputeReading(row.disputeComment),
            state === "filled" && row.canDispute && !row.disputeComment && words.dispute,
            state === "filled" && row.canSign && words.coSign,
            state === "filled" && row.editable && row.canAddPhoto && words.addPhoto,
            state === "filled" && row.editable && row.hasPhoto && words.removePhoto,
          ]
            .filter(Boolean)
            .join(" · "),
    ),
    ...(state === "filled" && input.canFinalise ? [words.finalise] : []),
  ];
}
