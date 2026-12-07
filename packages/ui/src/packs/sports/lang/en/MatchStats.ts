export const words = {
  matchStats: {
    title: "Match stats",
    period: "Match period",
    empty: "Match stats are unavailable.",
    selectedPeriod: (period: string) => `Selected period: ${period}`,
    comparison: (metric: string, home: string, home_value: string, away: string, away_value: string) =>
      `${metric}: ${home} ${home_value}, ${away} ${away_value}`,
  },
};
