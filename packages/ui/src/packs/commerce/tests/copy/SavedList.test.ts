import { expect, it } from "vitest";
import { savedItemCopy, savedListReading } from "../../copy";

const item = { name: "Planter", price: 10.01, saved_price: 10.1, target_price: 10 };

it("formats the original and current prices, the cent-exact drop, and the target", () => {
  expect(savedItemCopy(item, "en-GB", "GBP")).toEqual({
    current: "£10.01",
    previous: "Was £10.10",
    target: "£10",
    badge: { tone: "good", text: "£0.09 less" },
  });
});

it("flags stock first, without treating unknown stock, price rises or ties as discounts", () => {
  expect(savedItemCopy({ ...item, stock: 0 }).badge?.text).toBe("Sold out");
  expect(savedItemCopy({ ...item, stock: 3 }).badge?.text).toBe("Only 3 left");
  expect(savedItemCopy({ ...item, stock: 4 }).badge?.tone).toBe("good");
  for (const saved_price of [undefined, 10, 10.01]) {
    expect(savedItemCopy({ ...item, saved_price }).badge).toBeUndefined();
  }
});

it("does not suggest moving sold-out items", () => {
  const row = { id: "r1", ...item, stock: 0 };
  expect(savedListReading({ items: [row], shared: false }, "filled").join("\n")).not.toMatch(
    /\/move|To basket/,
  );
});
