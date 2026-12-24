// Quick check of the main flow. Start the server first, then run: node check.js
const BASE = "http://localhost:5001/api";

async function call(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

function check(name, passed) {
  console.log(passed ? "PASS" : "FAIL", "-", name);
}

async function main() {
  const current = { id: 101, total: 499, phone: "9000000000" };
  const name = `Demo Orders API ${Date.now()}`;
  const api = (await call("POST", "/apis", { name, response: JSON.stringify(current) })).data;
  check("API saved", api._id && api.currentVersion === 1);
  check("invalid JSON is rejected", (await call("POST", "/apis", { name: "x", response: "{bad" })).status === 400);

  const addConsumer = (body) => call("POST", `/apis/${api._id}/consumers`, body);
  await addConsumer({ name: "Delivery app", owner: "Ravi", fields: ["phone"] });
  await addConsumer({ name: "Billing app", owner: "Asha", fields: ["id", "total"] });
  const typo = await addConsumer({ name: "Typo app", owner: "Sam", fields: ["fone"] });
  check("unknown field is rejected", typo.status === 400);

  const propose = (summary, response) =>
    call("POST", `/apis/${api._id}/releases`, { summary, response: JSON.stringify(response) });
  const rename = (await propose("Rename phone to mobile", { id: 101, total: 499, mobile: "9000000000" })).data;
  const addOnly = (await propose("Add a coupon field", { ...current, coupon: "NEW10" })).data;

  check("only the Delivery app breaks", rename.impacts?.length === 1 && rename.impacts[0].name === "Delivery app");
  check("adding a field is safe", addOnly.status === "ready");

  const publish = (release) => call("POST", `/releases/${release._id}/publish`);
  check("release is blocked before approval", (await publish(rename)).status === 409);

  const approved = await call("PATCH", `/releases/${rename._id}/impacts/${rename.impacts[0]._id}`, { decision: "approved" });
  check("owner approval makes it ready", approved.data.status === "ready");
  check("release works after approval", (await publish(rename)).status === 200);

  const page = (await call("GET", `/apis/${api._id}`)).data;
  check("API is now version 2 with the new field", page.api.currentVersion === 2 && page.fields.includes("mobile"));
  check("the older proposal is marked outdated", page.releases.find((r) => r._id === addOnly._id).status === "outdated");
}

main().catch((err) => console.error("Could not run:", err.message));
