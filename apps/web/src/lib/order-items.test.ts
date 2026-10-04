import { expect, it } from "vitest";
import { orderItems } from "./order-items";

it("ignores missing and repeated order IDs while retaining unlisted entries", () => {
  const items = [{ id: "a" }, { id: "b" }, { id: "c" }];
  const order = ["missing", "c", "c", "a"];
  expect(orderItems(items, order)).toEqual([items[2], items[0], items[1]]);
  expect(items.map(({ id }) => id)).toEqual(["a", "b", "c"]);
  expect(order).toEqual(["missing", "c", "c", "a"]);
});
