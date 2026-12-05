import { fileURLToPath, URL } from "node:url";
import { describe, expect, it } from "vitest";
import { survey } from "./survey";

const root = fileURLToPath(new URL("../../", import.meta.url));

describe("survey of today's core components", () => {
  it("passes exactly the looks-only ones", async () => {
    const rows = (await survey(root)).filter((row) => row.file.startsWith("src/components/"));
    const passed = rows
      .filter((row) => !row.findings.length)
      .map((row) => row.file.replace("src/components/", ""));
    expect(rows.length).toBeGreaterThanOrEqual(45);
    expect(passed).toEqual([
      "Actions.tsx",
      "Button.tsx",
      "Canvas.tsx",
      "Counter.tsx",
      "Header.tsx",
      "Note.tsx",
      "Profile.tsx",
      "RollupRows.tsx",
      "SectionTitle.tsx",
      "Sparkline.tsx",
      "Steps.tsx",
      "Streak.tsx",
      "Success.tsx",
    ]);
  }, 60_000);
});
