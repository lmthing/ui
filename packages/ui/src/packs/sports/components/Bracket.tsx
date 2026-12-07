import { z } from "zod";
import * as c from "../../../catalog";
import * as kit from "../../../kit";
import { bracketDrawing, bracketReading } from "../copy";
import { sportsWordsFor } from "../lang";
import { prompt } from "../../../entry/prompt-Bracket.generated";

// Core first: List/lead:number orders entrants, not head-to-head ties and winners advancing across rounds.
export const meta = {
  id: "Bracket",
  status: "ready",
  group: "data",
  purpose: prompt.purpose,
  pick: prompt.pick,
  writeHints: prompt.writeHints,
  region: "body",
  weight: 3,
  dense: true,
  tier: "phone",
  partTiers: { root: "people" },
  realPath: "The organiser records results on one phone; others follow the cup in a shared app.",
  variants: {
    detail: ["full", "brief"],
  },
  variantParts: { "detail.brief": { hides: ["a_score", "b_score"] } },
  parts: ["root", "title", "bracket"],
  items: { key: "ties", parts: ["root", "round", "a", "b", "a_score", "b_score"] },
  states: ["filled", "loading"],
  actions: { items: { root: ["press"] } },
  emptyActions: [],
  read: (input, _state, lang): string[] => [
    sportsWordsFor(lang).bracket.title,
    ...bracketReading(input as BracketProps, lang),
  ],
} as const satisfies c.Meta;

const score = z.int().nonnegative().optional();
const tie = z.strictObject({ a: c.text(16), b: c.text(16), aScore: score, bScore: score });
const flatTie = z.strictObject({
  round: c.text(16),
  a: c.text(16),
  b: c.text(16),
  a_score: score,
  b_score: score,
});
const schema = z.strictObject({
  ...c.variantProps(meta.variants),
  rounds: z
    .array(z.strictObject({ label: c.text(16), ties: z.array(tie).min(1).max(8) }))
    .min(1)
    .max(4)
    .optional(),
  ties: z.array(flatTie).max(32).optional(),
  mine: c.text(16).optional(),
});

// One addressed item per tie, in round-major order, without a second Writer field.
function withTies(input: z.output<typeof schema>) {
  if (input.ties) {
    const groups = new Map<string, { a: string; b: string }[]>();
    for (const row of input.ties) {
      const group = groups.get(row.round) ?? [];
      group.push(row);
      groups.set(row.round, group);
    }
    return {
      ...input,
      rounds: [...groups].map(([label, ties]) => ({ label, ties })),
      ties: [...groups.keys()].flatMap((round) =>
        input
          .ties!.filter((tie) => tie.round === round)
          .map(({ a_score, b_score, ...tie }) => ({ ...tie, aScore: a_score, bScore: b_score })),
      ),
    };
  }
  return {
    ...input,
    rounds: input.rounds ?? [],
    ties: (input.rounds ?? []).flatMap(({ label, ties }) => ties.map((row) => ({ ...row, round: label }))),
  };
}
export const props = schema
  .refine(({ rounds, ties }) => (rounds === undefined) !== (ties === undefined), { path: ["ties"] })
  .overwrite(withTies) as typeof schema & z.ZodType<ReturnType<typeof withTies>, z.input<typeof schema>>;

export function fallback({
  cast,
  lang,
}: c.FallbackInput): z.input<typeof props> & Required<Pick<z.input<typeof props>, "rounds">> {
  const thing = c.thingOf(cast);
  const entrants = c.itemsOf(cast, 2);
  const label = (index: number) =>
    (entrants[index] && c.titleOf(entrants[index], 16, thing)) || c.placeholderTitle(index, lang);
  return { rounds: [{ label: c.placeholderTitle(2, lang), ties: [{ a: label(0), b: label(1) }] }] };
}

export const examples = [
  {
    mine: "Ledge Rovers",
    rounds: [
      {
        label: "Semifinals",
        ties: [
          { a: "Ledge Rovers", b: "Fern House", aScore: 3, bScore: 1 },
          { a: "Garden Crew", b: "Oakfield", aScore: 0, bScore: 2 },
        ],
      },
      { label: "Final", ties: [{ a: "Ledge Rovers", b: "Oakfield" }] },
    ],
  },
  {
    rounds: [{ label: "Final", ties: [{ a: "Trot Town", b: "River Rovers", aScore: 2, bScore: 4 }] }],
  },
] satisfies z.input<typeof props>[];

const { choose, write, read } = c.probesFor("Bracket");
export const probes = [
  choose(
    "Show our knockout cup with each two-team tie, the score and the winners moving from semifinals to the final.",
  ),
  choose(
    "Rank cup scorers by their total goals, one row per player and one value each; no rounds, pairings or advancement.",
    "List",
  ),
  write(
    "Show the semifinal results Ledge Rovers 3–1 Fern House and Garden Crew 0–2 Oakfield, then the unplayed final Ledge Rovers versus Oakfield. Highlight Ledge Rovers.",
  ),
  {
    ...write(
      "Show the cup final, Trot Town 2 to River Rovers 4. Keep the result so you can mark the winner, but show the team names and winner marker without printing the score numbers.",
    ),
    variant: { axis: "detail", value: "brief" },
  },
  read("Open the final tie between Ledge Rovers and Oakfield", { address: "b1/r3", action: "press" }),
] satisfies c.Probe[];

type BracketProps = c.Props<typeof props, typeof meta>;

export function Bracket(input: BracketProps) {
  const { lang, words } = kit.useWords(sportsWordsFor);
  const state = kit.useComponentState();
  const density = kit.useKit().density;
  const surface = "card";
  const detail = kit.useVariant("detail", meta.variants.detail, input.detail);
  return (
    <kit.KitCard part="root" padded {...{ density, surface }}>
      {state === "loading" ? (
        <kit.KitSkeleton
          shape="figure"
          inset="none"
          density={density}
          emphasis="quiet"
          content={[["heading", words.bracket.title]]}
        />
      ) : (
        <kit.KitText part="title" role="heading" emphasis="quiet" tone="muted" density={density}>
          {words.bracket.title}
        </kit.KitText>
      )}
      <kit.KitBracket
        part="bracket"
        loading={state === "loading"}
        {...bracketDrawing({ ...input, detail }, lang)}
      />
    </kit.KitCard>
  );
}
