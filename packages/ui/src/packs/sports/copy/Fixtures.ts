import { appointmentDate, localeOf, numberLine, timeOfDayLine } from "../../../catalog";
import { sportsWordsFor } from "../lang";

type Fixture = {
  opponent: string;
  date: string;
  time: string;
  home: boolean;
  venue?: string | undefined;
  us?: number | undefined;
  them?: number | undefined;
  meet?: string | undefined;
  kit?: string | undefined;
  live?: boolean | undefined;
  clock?: string | undefined;
};

export function fixtureCopy(row: Fixture, lang?: string) {
  const words = sportsWordsFor(lang);
  const { us, them } = row;
  const outcome =
    us === undefined || them === undefined ? undefined : us > them ? "win" : us === them ? "draw" : "loss";
  const initials = row.opponent
    .split(/\s+/u)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("");
  const side = row.home ? words.fixtureHome : words.fixtureAway;
  const venue = row.venue?.trim();
  const generic = venue && (venue.toLowerCase() === side.toLowerCase() || /^(?:home|away) (?:ground|field|stadium|venue)$/iu.test(venue));
  return {
    venue: generic ? undefined : venue,
    initials: initials.toLocaleUpperCase(localeOf(lang)),
    date: appointmentDate(row.date, lang),
    time: timeOfDayLine(row.time, lang),
    side,
    meet: row.meet && words.fixtureMeet(timeOfDayLine(row.meet, lang)),
    clothing: row.kit && words.fixtureKit(row.kit),
    score:
      us === undefined || them === undefined
        ? undefined
        : words.fixtureScore(numberLine(us, lang), numberLine(them, lang)),
    result:
      outcome && !row.live
        ? {
            label: words.fixtureResults[outcome],
            tone:
              outcome === "win"
                ? ("good" as const)
                : outcome === "loss"
                  ? ("bad" as const)
                  : ("muted" as const),
          }
        : undefined,
  };
}

export function fixtureReading(rows: readonly (Fixture & { id?: string })[], lang?: string): string[] {
  const words = sportsWordsFor(lang);
  return rows.map((row) => {
    const copy = fixtureCopy(row, lang);
    return [
      row.id,
      row.opponent,
      copy.initials,
      copy.date,
      copy.time,
      copy.side,
      copy.venue,
      copy.score,
      copy.result?.label,
      row.live && words.fixtureLive,
      row.clock,
      copy.meet,
      copy.clothing,
    ]
      .filter(Boolean)
      .join(words.fixtureSeparator);
  });
}
