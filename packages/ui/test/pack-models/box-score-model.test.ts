import { expect, it } from "vitest";
import { bindProps, packModels, sampleRecords, type ComponentUse } from "@lmthing/ui/catalog";
import { modelToday } from "./model-today";

const model = packModels.sports;
const uses: readonly ComponentUse[] = model.uses;
const fixture = sampleRecords(model, modelToday);

it("shows fewer minutes for the substitute than for any starter", () => {
  type Player = { name: string; stats: string[] };
  const { columns, homePlayers, awayPlayers } = bindProps(
    model,
    fixture,
    uses.find(({ component }) => component === "BoxScore")!,
  ) as { columns: string[]; homePlayers: Player[]; awayPlayers: Player[] };
  const minutes = (player: Player) => Number(player.stats[columns.indexOf("MIN")]);
  const players = [...homePlayers, ...awayPlayers];
  const moss = players.find(({ name }) => name === "Moss")!;
  expect(minutes(moss)).toBeGreaterThan(0);
  expect(
    players.filter((player) => player !== moss).every((starter) => minutes(starter) > minutes(moss)),
  ).toBe(true);
});
