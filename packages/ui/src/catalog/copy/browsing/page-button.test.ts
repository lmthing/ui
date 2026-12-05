import { describe, expect, it } from "vitest";
import { pageButton } from "./page-button";

describe("List page buttons", () => {
  it("keeps the words alone by default and for words", () => {
    expect(pageButton(undefined, "next")).toEqual({ label: "Next", emphasis: "quiet" });
    expect(pageButton("words", "previous")).toEqual({ label: "Previous", emphasis: "quiet" });
  });

  it("adds each direction's arrow for arrows", () => {
    expect(pageButton("arrows", "previous")).toEqual({
      label: "Previous",
      emphasis: "quiet",
      icon: "chevron_left",
    });
    expect(pageButton("arrows", "next")).toMatchObject({ label: "Next", icon: "chevron_right" });
  });
});
