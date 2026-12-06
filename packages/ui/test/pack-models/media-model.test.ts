import { describe, expect, it } from "vitest";
import {
  bindProps,
  components,
  packModels,
  sampleRecords,
  shownRecord,
  type PackModel,
} from "@lmthing/ui/catalog";
import { modelToday } from "./model-today";

const model: PackModel = packModels.media;
const fixture = sampleRecords(model, modelToday);

describe("media model", () => {
  it("gives every saved show a playlist whose listened time agrees with the library", () => {
    const library = model.uses.find(({ component }) => component === "Library")!;
    const playlist = model.uses.find(({ component }) => component === "Playlist")!;
    const { items } = components.Library.props.parse(bindProps(model, fixture, library));

    for (const [index, show] of items.entries()) {
      const { items: episodes } = components.Playlist.props.parse(bindProps(model, fixture, playlist, index));
      const total = episodes.reduce((seconds, episode) => seconds + episode.seconds, 0);
      const played = episodes.reduce((seconds, episode) => seconds + episode.seconds * episode.played, 0);
      expect(show.progress).toBeCloseTo(played / total, 3);
      expect(new Set(episodes.map(({ title }) => title)).size).toBe(episodes.length);
    }
  });

  it("only places chapters on a recording with a complete index inside its duration", () => {
    const use = model.uses.find(({ component }) => component === "ChapterList")!;
    const episode = shownRecord(fixture, use);
    expect(episode?.values.title).toBe("A window for your fern");
    expect(shownRecord(fixture, use, 1)).toBeUndefined();

    const { chapters } = components.ChapterList.props.parse(bindProps(model, fixture, use));
    expect(chapters[0]?.at).toBe(0);
    expect(chapters.at(-1)?.at).toBeLessThan(Number(episode?.values.seconds));
  });
});
