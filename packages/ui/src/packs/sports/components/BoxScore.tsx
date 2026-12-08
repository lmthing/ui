import { z } from "zod";
import * as c from "../../../catalog";
import * as kit from "../../../kit";
import { boxScoreReading, boxScoreTotals } from "../copy";
import { sportsWordsFor } from "../lang";
import { prompt } from "../../../entry/prompt-BoxScore.generated";

// Core first: Stats/default gives independent figures, not a period line score and switchable player tables.
const sides = ["home", "away"] as const;
export const meta = {
  id: "BoxScore",
  status: "ready",
  group: "data",
  purpose: prompt.purpose,
  pick: prompt.pick,
  writeHints: prompt.writeHints,
  region: "body",
  weight: 3,
  dense: true,
  tier: "phone",
  realPath:
    "Player stat sheets are entered on the scorekeeper's phone or fetched from a league stats service.",
  variants: { detail: ["full", "brief"] },
  variantParts: { "detail.brief": { hides: ["position"] } },
  parts: ["root", "title", "total", "line_score", "team", "players", "empty"],
  items: {
    key: "players",
    parts: ["root", "name", "position"],
    addressedWhen: { hasPlayers: true },
    visibleWhen: { visible: true },
  },
  states: ["filled", "empty", "loading"],
  select: { prop: "team", choices: { team: { prop: "teamChoices" } } },
  actions: {
    parts: { team: ["select"] },
    items: { root: ["press"] },
    when: { team: { hasPlayers: true }, root: { playerLinks: true, linked: true } },
  },
  localState: c.defineLocalState({
    schema: z.strictObject({ team: z.enum(sides) }),
    initial: (input) => ({ team: z.enum(sides).parse(input.team) }),
    events: ["team.select"],
    reduce: (state, { value }) => {
      const team = z.enum(sides).safeParse(value);
      return { state: team.success ? { team: team.data } : state };
    },
    project: ({ team }) => ({ team }),
  }),
  live: {
    derive: (input) => ({
      players: (input.players as { visible: boolean }[]).map((row, index) => ({
        ...row,
        visible: input.hasPlayers === true &&
          (index < (input.homePlayers as unknown[]).length ? input.team === "home" : input.team === "away"),
      })),
    }),
  },
  read: (input, state, lang): string[] =>
    state === "empty"
      ? [sportsWordsFor(lang).boxScore.empty]
      : boxScoreReading(input as Parameters<typeof boxScoreReading>[0], lang),
} as const satisfies c.Meta;

const periodScore = z.number().min(0).max(999);
const player = z.strictObject({
  name: c.text(20),
  pos: c.text(4).optional(),
  stats: z.array(c.text(8)).min(3).max(8),
  goto: c.screenId.optional(),
});
const players = z.array(player).min(1).max(16);
const schema = z
  .strictObject({
    ...c.variantProps(meta.variants),
    home: c.text(20),
    away: c.text(20),
    periods: z
      .array(z.strictObject({ label: c.text(6), home: periodScore, away: periodScore }))
      .min(1)
      .max(9),
    columns: z.array(c.text(8)).min(3).max(8),
    homePlayers: players,
    awayPlayers: players,
    team: z.enum(sides).default("home"),
    playerLinks: z.boolean().default(true),
    style: z.enum(["players", "linescore"]).default("players"),
  })
  .refine(
    ({ columns, homePlayers, awayPlayers }) =>
      [...homePlayers, ...awayPlayers].every(({ stats }) => stats.length === columns.length),
    { path: ["columns"], message: "Provide one stat per column for each player" },
  );

function withPlayers(input: z.output<typeof schema>) {
  const hasPlayers = input.style !== "linescore";
  const rows = (side: (typeof sides)[number]) =>
    (side === "home" ? input.homePlayers : input.awayPlayers).map((row) => ({
      ...row,
      pos: input.detail === "brief" ? undefined : row.pos,
      linked: input.playerLinks && !!row.goto,
      visible: hasPlayers && input.team === side,
    }));
  return {
    ...input,
    hasPlayers,
    totals: boxScoreTotals(input.periods),
    teamChoices: sides.map((value) => ({ value, label: input[value] })),
    players: sides.flatMap(rows),
  };
}

export const props = schema.overwrite(withPlayers) as typeof schema &
  z.ZodType<ReturnType<typeof withPlayers>, z.input<typeof schema>>;

export function fallback({ cast, lang }: c.FallbackInput): z.input<typeof props> {
  const items = c.itemsOf(cast, 4);
  const thing = c.thingOf(cast);
  const name = (index: number) =>
    (items[index] && c.titleOf(items[index], 20, thing)) || c.clip(c.placeholderTitle(index, lang), 20);
  const copy = sportsWordsFor(lang).boxScore;
  const row = (index: number) => ({ name: name(index), stats: [0, 0, 0].map((n) => c.numberLine(n, lang)) });
  return {
    home: name(0),
    away: name(1),
    periods: [{ label: copy.period, home: 0, away: 0 }],
    columns: [...copy.columns],
    homePlayers: [row(2)],
    awayPlayers: [row(3)],
  };
}

export const examples = [
  {
    home: "Ledge Lions",
    away: "Fern House",
    periods: [
      { label: "Q1", home: 20, away: 18 },
      { label: "Q2", home: 17, away: 24 },
      { label: "Q3", home: 26, away: 19 },
      { label: "Q4", home: 18, away: 16 },
    ],
    columns: ["MIN", "PTS", "REB", "AST"],
    homePlayers: [
      { name: "Amara Field", pos: "PG", stats: ["34", "23", "4", "8"], goto: "amara_field" },
      { name: "Noah Reed", pos: "C", stats: ["29", "16", "11", "2"] },
      { name: "Ella Woods", pos: "SG", stats: ["27", "14", "3", "4"] },
    ],
    awayPlayers: [{ name: "Sam Banks", pos: "SF", stats: ["36", "26", "8", "5"], goto: "sam_banks" }],
  },
  {
    home: "Trot Town",
    away: "Canal Club",
    team: "away",
    style: "linescore",
    periods: [
      { label: "Set 1", home: 20, away: 25 },
      { label: "Set 2", home: 27, away: 25 },
    ],
    columns: ["K", "A", "D"],
    homePlayers: [{ name: "Maya Lane", stats: ["12", "1", "9"] }],
    awayPlayers: [{ name: "Alex Park", stats: ["10", "4", "11"] }],
  },
] satisfies z.input<typeof props>[];

const { choose, write, read } = c.probesFor("BoxScore");
const probeScore = {
  style: "players",
  home: "Lions",
  away: "Fern",
  periods: [
    { label: "Q1", home: 18, away: 20 },
    { label: "Q2", home: 22, away: 19 },
  ],
  columns: ["PTS", "REB", "AST"],
} as const;
export const probes = [
  choose(
    "Give me both teams' points in each basketball quarter and a switch between their players' minutes, points, rebounds and assists.",
  ),
  choose(
    "Put three independent headline figures side by side: total walks, active clients and new enquiries. No time breakdown or individual rows.",
    "Stats",
  ),
  {
    ...write(
      "I want the switchable player-stat view, not just the quarter scores. Use Lions as home and Fern as away: Q1 18–20, Q2 22–19. Use PTS, REB, AST: Amara Field for Lions 12, 4, 3; Sam Banks for Fern 10, 5, 1.",
    ),
    expectProps: {
      ...probeScore,
      homePlayers: [{ name: "Amara Field", stats: ["12", "4", "3"] }],
      awayPlayers: [{ name: "Sam Banks", stats: ["10", "5", "1"] }],
    },
  },
  {
    ...write(
      'Keep the team switch and the player tables. Copy these exact names: home team "Lions" and away team "Fern". Q1 Lions 18, Fern 20; Q2 Lions 22, Fern 19. Use PTS, REB, AST: Lions’ PG Amara Field 12, 4, 3; Fern’s SF Sam Banks 10, 5, 1. Keep PG and SF in the data, but don’t print the positions.',
    ),
    variant: { axis: "detail", value: "brief" },
    expectProps: {
      ...probeScore,
      homePlayers: [{ name: "Amara Field", pos: "PG", stats: ["12", "4", "3"] }],
      awayPlayers: [{ name: "Sam Banks", pos: "SF", stats: ["10", "5", "1"] }],
    },
  },
  read("Switch the player table to Fern House.", { address: "c1/team", action: "select" }),
  read("Open Amara Field's player profile.", { address: "c1/r1", action: "press" }),
] satisfies c.Probe[];

type BoxScoreProps = c.Props<typeof props, typeof meta>;
type BoxScoreView = { input: BoxScoreProps; density: c.ThemeDensity; loading: boolean };

function TableHeader(text: string, index: number, density: BoxScoreView["density"]) {
  return {
    id: String(index),
    label: text,
    header: <kit.KitLayoutText line={{ text, role: "meta", tone: "muted" }} align="end" density={density} />,
  };
}

function LineScore({ input, density }: Omit<BoxScoreView, "loading">) {
  const {
    words: { boxScore: words },
    lang,
  } = kit.useWords(sportsWordsFor);
  const columns = input.periods.map(({ label }, index) => TableHeader(label, index, density));
  const rows = sides.map((side) => ({
    id: side,
    label: input[side],
    heading: <kit.KitLayoutText line={{ text: input[side] }} density={density} />,
    cells: input.periods.map((period, index) => ({
      id: String(index),
      content: (
        <kit.KitLayoutText
          line={{ text: c.numberLine(period[side], lang), tabular: true }}
          align="end"
          density={density}
        />
      ),
    })),
  }));
  return (
    <kit.KitTable
      part="line_score"
      fitColumns
      {...{ rows, columns }}
      corner={
        <kit.KitLayoutText line={{ text: words.team, role: "meta", tone: "muted" }} density={density} />
      }
    />
  );
}

function PlayerTable({ input, density, loading }: BoxScoreView) {
  const {
    words: { boxScore: words },
  } = kit.useWords(sportsWordsFor);
  // Longer readings need the scrollable kit columns rather than the narrower fitted cells.
  const short = (value: string) => value.length <= 4;
  const fitColumns = input.columns.every(short) && input.players.every(({ stats }) => stats.every(short));
  const columns = input.columns.map((label, index) => TableHeader(label, index, density));
  const rows = input.players
    .filter((row) => row.visible)
    .map((row) => ({
      id: row.id,
      label: row.name,
      ...(row.linked && !loading ? { target: { item: row.id, part: "root" } } : {}),
      heading: (
        <>
          <kit.KitLayoutText
            line={{ text: row.name, part: row.linked ? "name" : "root" }}
            density={density}
          />
          <kit.KitLayoutText
            line={{ text: row.pos, part: "position", role: "caption", tone: "muted" }}
            density={density}
          />
        </>
      ),
      cells: row.stats.map((stat, index) => ({
        id: String(index),
        content: <kit.KitLayoutText line={{ text: stat, tabular: true }} align="end" density={density} />,
      })),
    }));
  return (
    <kit.KitTable
      part="players"
      fitColumns={fitColumns}
      {...{ rows, columns }}
      corner={
        <kit.KitLayoutText line={{ text: words.players, role: "meta", tone: "muted" }} density={density} />
      }
    />
  );
}

function ScoreHeader({ input, density }: Omit<BoxScoreView, "loading">) {
  const {
    words: { boxScore: words },
    lang,
  } = kit.useWords(sportsWordsFor);
  const score = words.scorePair(c.numberLine(input.totals.home, lang), c.numberLine(input.totals.away, lang));
  return (
    <kit.KitContent density={density}>
      <kit.KitHeader
        title={{ text: words.title, part: "title", role: "meta", tone: "muted" }}
        density={density}
      />
      <kit.KitFigure
        value={{ text: score, part: "total" }}
        caption={
          <kit.KitLayoutText
            line={{ text: words.teams(input.home, input.away), role: "meta" }}
            density={density}
          />
        }
        density={density}
      />
    </kit.KitContent>
  );
}

export function BoxScore(input: BoxScoreProps) {
  const {
    words: { boxScore: words },
  } = kit.useWords(sportsWordsFor);
  const state = kit.useComponentState();
  const density = kit.useKit().density;
  const loading = state === "loading";
  const live = kit.useLiveControls(meta, input) as BoxScoreProps;
  const view = { input: live, density, loading };
  const body = (
    <>
      <ScoreHeader {...view} />
      <LineScore {...view} />
      {live.hasPlayers && (
        <kit.KitContent group="response" density={density}>
          <kit.KitTrack part="team" role="radiogroup" look="segments" label={words.switchTeam}>
            {live.teamChoices.map(({ value, label }) => (
              <kit.KitChip
                key={value}
                item={null}
                role="radio"
                look="segment"
                label={label}
                value={value}
                on={live.team === value}
                disabled={loading ? false : undefined}
              />
            ))}
          </kit.KitTrack>
          <PlayerTable {...view} />
        </kit.KitContent>
      )}
    </>
  );
  return (
    <kit.KitCard part="root" padded clip density={density}>
      <kit.KitState part="empty" message={words.empty} density={density} loading={body}>
        {body}
      </kit.KitState>
    </kit.KitCard>
  );
}
