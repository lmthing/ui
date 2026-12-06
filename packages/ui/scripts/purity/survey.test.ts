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
    // T4: the kit hooks the phone never gives a trial part (`useWords`, `useComponentState`, `usePartContext`,
    // `useVariant`) left the allowed list, so the core components that read them no longer pass as trial parts.
    // T6b: Actions now asks the point registry for its tile point (`usePoint`), which a trial part may not, so a
    // component that hosts extensions is no longer a looks-only part.
    expect(passed).toEqual(["Canvas.tsx", "Note.tsx", "SectionTitle.tsx", "Streak.tsx"]);
  }, 60_000);
});
