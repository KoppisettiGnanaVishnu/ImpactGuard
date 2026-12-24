// Compares two API responses and finds which consumers a change affects.
// Plain functions with no database, so they are easy to test.

function typeOf(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

// Turns a response into a list of field paths and their types.
// { user: { id: 1 }, tags: ["a"] } becomes
// user: object, user.id: number, tags: array, tags[]: string
function listFields(value, path = "", fields = new Map()) {
  const type = typeOf(value);

  if (path) {
    if (!fields.has(path)) fields.set(path, new Set());
    fields.get(path).add(type);
  }

  if (type === "array") {
    value.forEach((item) => listFields(item, `${path}[]`, fields));
  } else if (type === "object") {
    Object.entries(value).forEach(([key, child]) =>
      listFields(child, path ? `${path}.${key}` : key, fields)
    );
  }
  return fields;
}

const typeNames = (types) => [...types].sort().join(" or ");

// Returns every removed field, changed type and added field.
function findChanges(oldResponse, newResponse) {
  const before = listFields(oldResponse);
  const after = listFields(newResponse);
  const changes = [];

  for (const [field, oldTypes] of before) {
    const newTypes = after.get(field);

    if (!newTypes) {
      changes.push({ field, kind: "removed", from: typeNames(oldTypes) });
      continue;
    }

    // A sample that was only null never told us the real type.
    const typeWasKnown = typeNames(oldTypes) !== "null";
    const hasNewType = [...newTypes].some((type) => !oldTypes.has(type));
    if (typeWasKnown && hasNewType) {
      changes.push({
        field,
        kind: "type-changed",
        from: typeNames(oldTypes),
        to: typeNames(newTypes),
      });
    }
  }

  for (const [field, types] of after) {
    if (!before.has(field)) changes.push({ field, kind: "added", to: typeNames(types) });
  }
  return changes;
}

// Returns the fields a consumer uses that this change would break.
// Using "customer" means using everything inside it, so losing
// "customer.phone" breaks it too. Added fields are always safe.
function findBrokenFields(usedFields, changes) {
  const breaking = changes.filter((change) => change.kind !== "added");

  return usedFields.filter((used) =>
    breaking.some(
      ({ field }) =>
        field === used || field.startsWith(`${used}.`) || field.startsWith(`${used}[]`)
    )
  );
}

module.exports = { listFields, findChanges, findBrokenFields };
