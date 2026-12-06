import { describe, expect, it } from "vitest";
import { promoteSummary } from "./promote-summary";

const count = `import { z } from "zod";
import { text, type Meta, type Props } from "../catalog";
import { KitCard, KitText } from "../kit";

export const meta = {
  id: "ThirstyCount",
  group: "data",
  region: "body",
  weight: 1,
  tier: "phone",
  realPath: "How many plants are thirsty.",
  parts: ["root", "count"],
  states: ["filled"],
} as const satisfies Meta;

export const props = z.strictObject({
  thirsty: z.int(),
  caption: text(30),
});

export function ThirstyCount({ thirsty, caption }: Props<typeof props, Meta>) {
  return (
    <KitCard part="root">
      <KitText part="count" role="title">{String(thirsty)}</KitText>
      <KitText role="caption">{caption}</KitText>
    </KitCard>
  );
}
`;

describe("promoteSummary", () => {
  it("declares the bound prop as the summary and gives written props defaults", () => {
    const out = promoteSummary(count, {
      key: "thirsty",
      summary: "count",
      defaults: { caption: "plants need water" },
    });
    expect(out).toContain('parts: ["root", "count"],\n  summary: { key: "thirsty", aggregate: "count" },');
    expect(out).toContain("const trialProps = z.strictObject({");
    expect(out).toContain(
      'export const props = trialProps.extend({ caption: trialProps.shape.caption.default("plants need water") });',
    );
    expect(out).toContain("export function ThirstyCount({ thirsty, caption }: Props<typeof props, Meta>)");
  });
  it("refuses a prop the part does not have", () => {
    expect(() => promoteSummary(count, { key: "total", summary: "total", defaults: {} })).toThrow(
      /no prop total/u,
    );
  });
});
