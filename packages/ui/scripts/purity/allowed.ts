import { pointTables } from "../../src/catalog/points";

/**
 * Everything a looks-only part may name. Anything not listed here fails the check.
 * How an allowed import may be used:
 * - "call": only called, `name(...)`.
 * - "tag": only drawn as a JSX tag, `<Name ... />`.
 * - "value": a plain value (schemas); members except the forbidden names.
 * - members list: only `name.member` for the listed members (namespaces and objects); `call: true` also allows `name(...)`.
 * A namespace import (`import * as kit`) may only be read as `kit.Name`, and `kit.Name` then follows Name's use.
 */
export type Use = "call" | "tag" | "value" | { members: readonly string[]; call?: true };

/**
 * Every component's points (`<name>Points`, trial parts T6b), read from the generated table, so an extension can
 * take its point's props and no component's points need a line here.
 */
const pointValues = Object.fromEntries(
  pointTables.map(({ component }) => [`${component[0]!.toLowerCase()}${component.slice(1)}Points`, "value"]),
) as Record<string, "value">;

export const allowedModules = {
  zod: {
    z: {
      members: [
        "strictObject",
        "object",
        "string",
        "number",
        "int",
        "boolean",
        "enum",
        "literal",
        "array",
        "union",
        "iso",
      ],
    },
  },
  catalog: {
    text: "call",
    icon: "value",
    screenId: "value",
    photo: "value",
    isoDate: "value",
    clock: "value",
    variantProps: "call",
    itemVariantProps: "call",
    probesFor: "call",
    thingOf: "call",
    titleOf: "call",
    detailOf: "call",
    itemsOf: "call",
    placeholderTitle: "call",
    clip: "call",
    numberLine: "call",
    searchLine: "call",
    localeOf: "call",
    wordsFor: "call",
    placeholderValue: "value",
    subjectKinds: "value",
    photoOrImage: "call",
    imageSlotFor: "call",
    photoVisible: "call",
    emptyLine: "call",
    moreLine: "call",
    totalLine: "call",
    goalLine: "call",
    stepLine: "call",
    streakLine: "call",
    clockLine: "call",
    leftLine: "call",
    trendWord: "call",
    appointmentDate: "call",
    ...pointValues,
  },
  kit: {
    KitText: "tag",
    KitIcon: "tag",
    KitPhoto: "tag",
    KitCard: "tag",
    KitRow: "tag",
    KitItem: "tag",
    KitBlock: "tag",
    KitContent: "tag",
    KitGrid: "tag",
    KitStrip: "tag",
    KitTile: "tag",
    KitEmpty: "tag",
    KitSkeleton: "tag",
    KitState: "tag",
    KitTrail: "tag",
    KitHeader: "tag",
    KitLayoutText: "tag",
    KitMetaLine: "tag",
    KitFigure: "tag",
    KitRowGroup: "tag",
    KitActionFooter: "tag",
    KitAction: "tag",
    KitMeter: "tag",
    KitBars: "tag",
    KitShare: "tag",
    KitRing: "tag",
    KitSpark: "tag",
    KitWeekStrip: "tag",
    KitStepsTrack: "tag",
    KitRouteStop: "tag",
    KitBubble: "tag",
    KitActionDivider: "tag",
    KitSwitch: "tag",
  },
  prompt: { prompt: { members: ["purpose", "pick", "writeHints"] } },
  react: {},
} satisfies Record<string, Record<string, Use>>;
export type ModuleKey = keyof typeof allowedModules;

/** The kit's one read of the theme: only these fields, read straight off the call (`useKit().density`). */
export const kitHook = { name: "useKit", fields: ["density", "motion", "lang", "style"] } as const;

/**
 * Contained state (trial parts T6, behaviour tier 2): the one kit hook that holds a value inside a part, and the one
 * tag and attribute its handle may reach (`walk/local-state.ts`). Timers, effects, network, storage and globals stay
 * refused; the value never reaches records or the host.
 */
export const kitState = { name: "useKitState", tag: "KitSwitch", attribute: "local" } as const;

/** Globals a part may name. Same uses as imports; "call" here also allows passing the function as a value. */
export const allowedGlobals: Record<string, Use> = {
  undefined: "value",
  NaN: "value",
  Infinity: "value",
  String: "call",
  Number: { call: true, members: ["isFinite", "isInteger", "isNaN", "parseFloat", "parseInt"] },
  Boolean: "call",
  Math: {
    members: [
      "min",
      "max",
      "round",
      "floor",
      "ceil",
      "abs",
      "sign",
      "trunc",
      "pow",
      "sqrt",
      "hypot",
      "log10",
      "PI",
    ],
  },
  Object: { members: ["keys", "hasOwn"] },
  Array: { members: ["isArray", "from", "of"] },
  JSON: { members: ["stringify"] },
  Date: { members: ["UTC", "now", "parse"] },
};

/** Constructors a part may call with `new`. */
export const allowedNew: readonly string[] = [
  "Date",
  "Set",
  "Map",
  "Intl.NumberFormat",
  "Intl.DateTimeFormat",
];

/** Property names that reach the realm: the Function constructor, prototypes and accessor machinery. */
export const forbiddenMembers: readonly string[] = [
  "constructor",
  "prototype",
  "__proto__",
  "__defineGetter__",
  "__defineSetter__",
  "__lookupGetter__",
  "__lookupSetter__",
  "caller",
  "callee",
  "arguments",
];
/** Names that are not plain identifiers or start like internals (`_zod`, `$type`, `~standard`). */
export const forbiddenMemberPattern = /^[_$]|[^\w$]/;
/** Object keys may also hold dots, slashes and dashes (`"detail.brief"`), never an internal-looking start. */
export const forbiddenKeyPattern = /^[_$~]/;

/** Methods that change their receiver; allowed only on a value the part made in the same function. */
export const mutatingMethods: readonly string[] = [
  "push",
  "pop",
  "shift",
  "unshift",
  "splice",
  "sort",
  "reverse",
  "fill",
  "copyWithin",
  "set",
  "add",
  "delete",
  "clear",
  "compile",
];

/**
 * Attribute names a kit tag may take: the names today's core components pass to the allowed tags, less refs and
 * handlers. Local component tags take any name except the banned ones.
 */
export const allowedAttributes: readonly string[] = [
  "a11y",
  "action",
  "addressed",
  "align",
  "amount",
  "announce",
  "arrange",
  "artwork",
  "aspect",
  "at",
  "badgeTone",
  "breakLongWords",
  "caption",
  "centerContent",
  "centered",
  "children",
  "clip",
  "columns",
  "content",
  "contentGap",
  "contentParts",
  "copiedLabel",
  "count",
  "days",
  "decorative",
  "decorativeIcon",
  "density",
  "disabled",
  "divided",
  "emphasis",
  "error",
  "exactAmount",
  "expanded",
  "fill",
  "fitContent",
  "fitLast",
  "from",
  "full",
  "fullPages",
  "goto",
  "group",
  "grouped",
  "groups",
  "hidden",
  "highlight",
  "icon",
  "iconAfter",
  "initials",
  "inline",
  "inset",
  "item",
  "items",
  "key",
  "keyColumn",
  "kind",
  "label",
  "layout",
  "lead",
  "leading",
  "leadingAlign",
  "leadingWidth",
  "line",
  "lineRole",
  "lines",
  "list",
  "listRowGap",
  "live",
  "loading",
  "look",
  "mark",
  "media",
  "message",
  "meta",
  "monogram",
  "name",
  "numberScale",
  "of",
  "overflow",
  "padded",
  "pages",
  "part",
  "pendingLabel",
  "percentOf",
  "photo",
  "playback",
  "points",
  "position",
  "prominence",
  "question",
  "ratio",
  "retain",
  "rhythm",
  "ring",
  "role",
  "rowAlign",
  "rows",
  "scale",
  "selected",
  "separatorInset",
  "separators",
  "shape",
  "share",
  "slim",
  "spacing",
  "split",
  "strike",
  "style",
  "sub",
  "surface",
  "swatch",
  "tabular",
  "text",
  "title",
  "tone",
  "trailing",
  "value",
];
export const bannedAttributes: readonly string[] = ["ref", "dangerouslySetInnerHTML"];
/** Kit attributes that pick a named treatment: a fixed word or a value passed along, never an object or built string. */
export const wordAttributes: readonly string[] = ["style"];
export const wordLiteral = /^[a-z][a-zA-Z]{0,31}$/;

/** Attributes that make the kit or host load or open something; values must be fixed or straight from props. */
export const sinkAttributes: readonly string[] = [
  "photo",
  "avatar",
  "image",
  "src",
  "href",
  "uri",
  "source",
  "url",
  "goto",
];
export const sinkLiteral = /^(?:lib:[a-z0-9_-]{1,60}|local:[1-9]\d{0,5}|[a-z][a-z0-9_]{0,63})$/;

/** `meta` fields that make the kit run live machinery for a component: clocks, media, draws, counters, drivers. */
export const liveMetaKeys: readonly string[] = [
  "clocks",
  "media",
  "sequence",
  "adjust",
  "draw",
  "buzz",
  "drives",
];
