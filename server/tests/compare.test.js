const { findChanges, findBrokenFields } = require("../services/compare");

const order = { id: 101, total: 499, customer: { phone: "9000000000" }, items: [{ price: 50 }] };

test("finds a renamed field as one removed and one added", () => {
  const changes = findChanges({ phone: "9" }, { mobile: "9" });
  expect(changes).toEqual([
    { field: "phone", kind: "removed", from: "string" },
    { field: "mobile", kind: "added", to: "string" },
  ]);
});

test("finds a changed type inside a list", () => {
  const changes = findChanges(order, { ...order, items: [{ price: "50" }] });
  expect(changes).toEqual([
    { field: "items[].price", kind: "type-changed", from: "number", to: "string" },
  ]);
});

test("reports nothing when only values change", () => {
  expect(findChanges(order, { ...order, id: 102, total: 10 })).toEqual([]);
});

test("breaks only the consumers that use the changed field", () => {
  const changes = findChanges(order, { ...order, customer: {} });
  expect(findBrokenFields(["customer.phone"], changes)).toEqual(["customer.phone"]);
  expect(findBrokenFields(["customer"], changes)).toEqual(["customer"]);
  expect(findBrokenFields(["id", "total"], changes)).toEqual([]);
});
