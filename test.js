import assert from "node:assert/strict";
const run = Date.now();
function client(name) {
  let cookie = "";
  const account = {
    name,
    email: name + run + "@example.test",
    password: "LocalTest123",
    company: name + " Studio",
  };
  async function call(
    path,
    body,
    method = body ? "POST" : "GET",
    expected = 200,
  ) {
    const response = await fetch("http://127.0.0.1:4000/api/" + path, {
      method,
      headers: {
        cookie,
        "Content-Type": "application/json",
        "X-TenantOS": "1",
      },
      body: JSON.stringify(body),
    });
    const result = await response.json();
    assert.equal(
      response.status,
      expected,
      path + " " + (result.error || response.status),
    );
    if (response.headers.has("set-cookie"))
      cookie = response.headers.get("set-cookie").split(";")[0];
    return result;
  }
  call.account = account;
  return call;
}
const a = client("Owner"),
  b = client("Other"),
  m = client("Member");
await a("signup", a.account);
await b("signup", b.account);
const p = await a("projects", { name: "Launch" });
await a("projects/" + p.id, { name: "Launch 2" }, "PUT");
const token = (await a("invites", {})).token;
await m("signup", { ...m.account, invite: token });
const id = (await m("workspace")).me.userId;
await b("login", { ...b.account, invite: token }, "POST", 400);
assert.equal((await b("workspace")).projects.length, 0);
await m("projects", { name: "Design" }, "POST", 403);
await m("invites", {}, "POST", 403);
const task = {
  name: "Review",
  projectId: p.id,
  assigneeId: id,
  due: "2027-01-03",
};
const t = await m("tasks", task);
await m("tasks/" + t.id, { ...task, status: "Done" }, "PUT");
assert.equal((await a("workspace")).tasks[0].status, "Done");
await m("tasks/" + t.id, {}, "DELETE", 403);
await a("members/" + id, { role: "Admin" }, "PATCH");
await m("projects", { name: "New project" });
await m("company", { name: "Other" }, "PATCH", 403);
await a("company", { name: "Renamed" }, "PATCH");
await a("projects/" + p.id, {}, "DELETE");
assert.equal((await m("workspace")).tasks.length, 0);
await m("logout", {});
await m("workspace", undefined, "GET", 401);
await m("login", m.account);
assert.equal((await m("workspace")).me.role, "Admin");
console.log("TenantOS integration checks passed.");
