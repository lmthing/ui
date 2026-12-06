import { expect, it } from "vitest";
import { bookLabel, servicePrice, serviceReading } from "../../copy";

it("keeps the booking cue unchanged", () => {
  expect(bookLabel).toBe("Book");
});

it("prices a service in the app currency (packs are used, round 4)", () => {
  expect(servicePrice(26, "en", "EUR")).toBe("€26");
  expect(serviceReading([{ minutes: 60, price: 26, deposit: 5 }], "en", "EUR").join(" ")).not.toContain("$");
});
