import { TOTP } from "otpauth";
import bcrypt from "bcrypt";
import sharp from "sharp";
import { promisify } from "node:util";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { chromium } from "@playwright/test";
import { spawn, execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import http from "node:http";
import { once } from "node:events";
import { mkdirSync } from "node:fs";
const db = await MongoMemoryServer.create({
  instance: { args: ["--nounixsocket"] },
  binary: { version: "7.0.24" },
});
const env = {
  ...process.env,
  MONGO_BASE: db.getUri(),
  JWT_SECRET: randomBytes(40).toString("hex"),
  PORT: "4198",
  BASE_DOMAIN: "localhost",
  NODE_ENV: "test",
};
const pass = randomBytes(15).toString("hex");
env.SUPER_ADMIN_EMAIL = "platform@example.test";
env.SUPER_ADMIN_HASH = await bcrypt.hash(pass, 10);
const contrastProblems = [];
let server, browser;
try {
  const accounts = (
    await promisify(execFile)("node", ["setup.js"], { env, encoding: "utf8" })
  ).stdout
    .trim()
    .split("\n")
    .map((x) => x.split(" "));
  server = spawn("node", ["server.js"], {
    env,
    stdio: ["ignore", "pipe", "inherit"],
  });
  await once(server.stdout, "data");
  const api = (
    slug,
    path,
    status,
    body,
    cookie = "",
    method = body ? "POST" : "GET",
  ) =>
    new Promise((resolve, reject) => {
      const r = http.request(
        {
          hostname: "127.0.0.1",
          port: 4198,
          path: "/api/" + path,
          method,
          headers: {
            Host: slug + ".localhost:4198",
            Cookie: cookie,
            "X-TenantOS": "1",
            "Content-Type": "application/json",
          },
        },
        (res) => {
          let raw = "";
          res.on("data", (b) => (raw += b));
          res.on("end", () => {
            try {
              const data = JSON.parse(raw);
              console.log(
                slug,
                method,
                path,
                res.statusCode,
                data.error || "OK",
              );
              assert.equal(res.statusCode, status);
              resolve({
                ...data,
                cookie: res.headers["set-cookie"]?.[0].split(";")[0],
              });
            } catch (e) {
              reject(e);
            }
          });
        },
      );
      r.on("error", reject);
      r.end(body ? JSON.stringify(body) : undefined);
    });
  const [a, b] = accounts.map((x) => x[0]);
  const [A, B] = await Promise.all(
    accounts.map(
      async ([slug, email, password]) =>
        (await api(slug, "login", 200, { email, password })).cookie,
    ),
  );
  await api("unknown", "brand", 404);
  await api(a, "projects", 200, { name: "Summit" }, A);
  await api(b, "projects", 200, { name: "Moon" }, B);
  for (const [slug, cookie, name] of [
    [a, A, "Summit"],
    [b, B, "Moon"],
  ]) {
    const w = await api(slug, "workspace", 200, null, cookie);
    assert.deepEqual(
      w.projects.map((p) => p.name),
      [name],
    );
    assert.equal(
      (await api(slug, "workspace", 403, null, slug === a ? B : A)).error,
      "Tenant mismatch.",
    );
  }
  await api(b, "projects", 403, { name: "Rejected" }, A);
  assert.equal((await api(b, "workspace", 200, null, B)).projects.length, 1);
  const { token } = await api(a, "invites", 200, {}, A);
  const empPass = randomBytes(16).toString("hex");
  await api(a, "signup", 200, {
    invite: token,
    name: "Demo",
    email: "demo@example.test",
    password: empPass,
  });
  const member = await api(a, "login", 200, {
    email: "demo@example.test",
    password: empPass,
  });

  await api(a, "projects", 403, { name: "Denied" }, member.cookie);
  const id = (await api(a, "workspace", 200, null, member.cookie)).me.userId;
  const pid = (await api(a, "workspace", 200, null, A)).projects[0].id;
  for (const assigneeId of [id, null]) {
    const t = await api(
      a,
      "tasks",
      200,
      { name: "Private task", projectId: pid, assigneeId },
      A,
    );
    assert.equal(
      (await api(a, "workspace", 200, null, member.cookie)).tasks.length,
      assigneeId ? 1 : 0,
    );
    await api(
      a,
      "tasks/" + t.id,
      assigneeId ? 200 : 403,
      { status: "Done" },
      member.cookie,
      "PUT",
    );
    await api(a, "tasks/" + t.id, 200, null, A, "DELETE");
  }
  await api(a, "members/" + id, 200, { role: "Admin" }, A, "PATCH");
  await api(a, "projects", 200, { name: "Approved" }, member.cookie);
  await api(a, "company", 403, { name: "Denied" }, member.cookie, "PATCH");
  await api(a, "invites", 403, { role: "Admin" }, member.cookie);
  await api(a, "invites", 200, { role: "Member" }, member.cookie);
  await api(
    a,
    "members/" + id,
    403,
    { disabled: true },
    member.cookie,
    "PATCH",
  );
  await api(a, "platform/applications", 403, null, A);
  const demoAccounts = [];
  for (const role of ["Member", "Admin"]) {
    const credentials = {
      email: role.toLowerCase() + "@example.test",
      password: randomBytes(16).toString("hex"),
    };
    const inv = await api(
      a,
      "invites",
      200,
      { role },
      role === "Admin" ? A : member.cookie,
    );
    await api(a, "signup", 200, {
      ...credentials,
      invite: inv.token,
      name: "Test " + role,
      role: "Owner",
    });
    const { cookie } = await api(a, "login", 200, credentials);
    const { me } = await api(a, "workspace", 200, null, cookie);
    assert.equal(me.role, role);
    if (role === "Member") {
      await api(
        a,
        "members/" + me.userId,
        200,
        { disabled: true },
        member.cookie,
        "PATCH",
      );
      await api(a, "workspace", 403, null, cookie);
      await api(
        a,
        "members/" + me.userId,
        200,
        { disabled: false },
        member.cookie,
        "PATCH",
      );
    }
    demoAccounts.push({ role, ...credentials, uid: me.userId, cookie });
  }
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ["--no-proxy-server"],
  });
  mkdirSync("evidence", { recursive: true });
  const context = await browser.newContext({
    timezoneId: "Asia/Kolkata",
    viewport: { width: 1360, height: 820 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4500);
  page.on("pageerror", (e) => console.log(e.message));
  let script;
  const start = "http://localhost:4198";
  await page.goto(start);
  await page.getByText("Register a company", { exact: true }).waitFor();
  await modes(page, "Portal");
  await page.screenshot({ path: "evidence/portal.png", fullPage: true });
  await page.getByText("Register a company", { exact: true }).click();
  const pw = randomBytes(15).toString("hex");
  for (const [key, val] of Object.entries({
    company: "Harbor Labs",
    name: "Riya Shah",
    email: "owner@harbor.test",
    password: pw,
  }))
    await page.locator("[name=" + key + "]").fill(val);
  await page.locator("#confirm").fill("not-equal");
  await page.getByText("Passwords do not match").waitFor();
  await page.getByLabel("Show password").click();
  assert.equal(await page.locator("#pw").getAttribute("type"), "text");
  await page.getByLabel("Hide password").click();
  await page.locator("#confirm").fill(pw);
  await page.getByText("Violet", { exact: true }).click();
  const icon = await sharp(
    Buffer.from(
      '<svg width="200" height="200" xmlns="http://www.w3.org/2000/svg"><path d="M25 24h40v62l70-35V24h40v150h-40V95l-70 35v44H25Z" fill="#482695"/><circle cx="100" cy="43" r="17" fill="#fa8739"/></svg>',
    ),
  )
    .png()
    .toBuffer();
  const upload = page.locator("input[type=file]");
  const sample = { name: "harbor.png", mimeType: "image/png", buffer: icon };
  await upload.setInputFiles({ ...sample, buffer: Buffer.from("invalid") });
  await page.getByRole("alert").waitFor();
  await upload.setInputFiles(sample);
  await page.locator(".preview .customLogo").waitFor();
  await page.getByText("Remove", { exact: true }).click();
  await upload.setInputFiles(sample);
  await page.locator(".preview .customLogo").waitFor();
  await modes(page, "Registration");
  await page.screenshot({ path: "evidence/registration.png", fullPage: true });
  assert.equal(await page.locator("[name=slug]").inputValue(), "harbor-labs");
  await page.setViewportSize({ width: 390, height: 844 });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.setViewportSize({ width: 1360, height: 900 });
  await page.getByText("Submit for approval", { exact: true }).click();
  await page.waitForURL("http://harbor-labs.localhost:4198/login");
  await page.getByText("Application pending").waitFor();
  await api("harbor-labs", "login", 403, {
    email: "owner@harbor.test",
    password: pw,
  });
  const admin = await context.newPage();
  admin.setDefaultTimeout(5000);
  assert.equal(
    (await admin.request.get(start + "/api/platform/applications")).status(),
    401,
  );
  assert.equal(
    (
      await admin.request.post(start + "/api/register", {
        headers: { "X-TenantOS": "1" },
        data: {
          company: "Example Co",
          name: "Alex Chen",
          slug: "example-co",
          email: "alex@example.test",
          password: pw,
        },
      })
    ).status(),
    200,
  );
  await admin.goto(start + "/super-admin");
  await admin.locator("[name=email]").fill(env.SUPER_ADMIN_EMAIL);
  await admin.locator("[name=password]").fill(pass);
  await admin.locator("form button:not([type=button])").click();
  await admin.locator("article").first().waitFor();
  await modes(admin, "SuperAdmin");
  await admin.screenshot({ path: "evidence/review.png" });
  admin.on("dialog", (d) => d.accept());
  for (const [name, action] of [
    ["Example Co", "Reject"],
    ["Harbor Labs", "Approve"],
  ]) {
    const row = admin.locator("article").filter({ hasText: name });
    await row.getByRole("button", { name: action, exact: true }).click();
    await row.waitFor({ state: "detached" });
  }
  assert.equal((await api("example-co", "brand", 200)).state, "Rejected");
  await api("example-co", "workspace", 403);
  const platformCall = async (path, body) => {
    const r = await context.request.fetch(start + "/api/platform/" + path, {
      method: body ? "PATCH" : "GET",
      headers: { "X-TenantOS": "1" },
      data: body,
    });
    assert.equal(r.status(), 200);
    return r.json();
  };
  const tenant = (await platformCall("applications")).find((t) => t.slug === a);
  assert(tenant._id && !tenant.uri);
  await admin.close();
  await page.reload();
  await page.locator(".auth .customLogo").waitFor();
  assert.equal(
    await page.evaluate(async () => (await fetch("/api/workspace")).status),
    401,
  );
  const logoSrc = await page.locator(".auth .customLogo").getAttribute("src");
  assert(logoSrc.startsWith("data:image/webp;base64,"));
  await page.reload();
  await page.locator(".auth .customLogo").waitFor();
  await modes(page, "Login");
  await page.screenshot({ path: "evidence/company-login.png", fullPage: true });
  await page.locator("[name=email]").fill("owner@harbor.test");
  await page.locator("[name=password]").fill(pw);
  await page.locator("form button:not([type=button])").click();
  await page.locator("aside .customLogo").waitFor();
  assert.equal(
    await page.locator("aside .customLogo").getAttribute("src"),
    logoSrc,
  );
  console.log(
    "Invalid logo rejected in browser, preview and removal passed, persisted logo on login and dashboard, pre-login access blocked",
  );

  await page.locator(".shell").waitFor();
  assert.equal(await page.locator(".identity").innerText(), "Harbor Labs");
  assert.equal(await page.locator("footer strong").innerText(), "Riya Shah");
  assert.equal(await page.locator("footer p").innerText(), "Owner");
  assert.equal(await page.locator(".c0 b").innerText(), "0");
  await page.getByText("← Company dashboard").click();
  await page.locator(".saved a").waitFor();
  await page.getByText("Register a company", { exact: true }).click();
  for (const [key, val] of Object.entries({
    company: "Harbor Labs",
    name: "Riya Shah",
    email: "owner@harbor.test",
    password: pw,
  }))
    await page.locator("[name=" + key + "]").fill(val);
  await page.locator("#confirm").fill(pw);
  await page.getByText("Submit for approval", { exact: true }).click();
  await page.getByText(/address is taken/).waitFor();
  await page.goto(start);
  await page.locator(".domain input").fill("tenant-a");
  await page.getByText("Continue", { exact: true }).click();
  await page.waitForURL("http://tenant-a.localhost:4198/login");
  console.log(
    "Company registration, mobile width, explicit company login, shortcut, duplicate slug and existing company route passed",
  );
  for (const [slug, email, password] of accounts) {
    await page.goto("http://" + slug + ".localhost:4198/login");
    await page.locator(".identity").waitFor();
    const branding = await page.evaluate(() => [
      document.querySelector(".identity").innerText,
      getComputedStyle(document.documentElement).getPropertyValue("--primary"),
      getComputedStyle(document.querySelector(".identity i")).backgroundImage,
      document.querySelector("script[type=module]").getAttribute("src"),
    ]);
    console.log(slug, ...branding);
    assert.equal(branding[0], slug === a ? "Alpine Studio" : "Orbit Works");
    assert.equal(branding[1], slug === a ? "#006457" : "#51219a");
    assert(branding[2].includes(slug === a ? "ridge.svg" : "orbit.svg"));
    script ??= branding[3];
    assert.equal(branding[3], script);
    await page.screenshot({ path: "evidence/" + slug + ".png" });
    await page.locator("[name=email]").fill(email);
    await page.locator("[name=password]").fill(password);
    await page.locator("form button:not([type=button])").click();
    await page.locator(".shell").waitFor();
    console.log(slug, "dashboard opened");
    await page.locator(".online").waitFor();
    if (slug === a) {
      const observer = await page.context().newPage();
      await observer.goto("http://tenant-a.localhost:4198/");
      await observer.locator(".online").waitFor();
      const project = await api(
        a,
        "projects",
        200,
        { name: "Website redesign" },
        A,
      );
      const tasks = [];
      for (const [i, name] of [
        "Review onboarding flow",
        "Prepare release notes",
        "Design mobile navigation",
        "Check access roles",
        "Approve colour palette",
        "Publish style guide",
      ].entries()) {
        const body = {
          projectId: project.id,
          name,
          status: i < 2 ? "Active" : i === 2 ? "Todo" : "Done",
          priority: ["High", "Medium", "Urgent"][i % 3],
          due: new Date(Date.now() + 19800000 + i * 86400000)
            .toISOString()
            .slice(0, 10),
        };
        const task = await api(a, "tasks", 200, body, A);
        tasks.push({ ...body, id: task.id });
      }
      for (const tab of [page, observer]) {
        await tab
          .locator(".c3 b")
          .getByText("50%", { exact: true })
          .or(tab.locator(".c3 b", { hasText: "50%" }))
          .first()
          .waitFor();
        assert.equal(await tab.locator(".c0 em").innerText(), "+50%");
      }
      await observer.getByText("Reset comparison").click();
      await api(
        a,
        "tasks/" + tasks[0].id,
        200,
        { ...tasks[0], status: "Done" },
        A,
        "PUT",
      );
      await observer.locator(".c3 b", { hasText: "67%" }).waitFor();
      assert.equal(await observer.locator(".c1 em").innerText(), "-50%");
      assert.equal(await observer.locator(".c3 em").innerText(), "+17 pp");
      await observer.waitForFunction(
        () => document.getAnimations().length === 0,
      );
      await observer.screenshot({
        path: "evidence/dashboard.png",
        fullPage: true,
      });
      for (const tab of ["Tasks", "Kanban", "Calendar"]) {
        await observer.locator("nav").getByText(tab, { exact: true }).click();
        for (const mode of ["light", "dark"]) {
          const selector = {
            Tasks: ".task-v2 strong,.task-v2 small,.priority-badge-sm",
            Kanban: ".kanban-card h4,.priority-badge",
            Calendar: ".calendar-task,.calendar-date,.calendar-day-header",
          }[tab];
          await observer.waitForTimeout(350);
          assert.equal(
            await observer.evaluate(() =>
              document.documentElement.classList.contains("dark"),
            ),
            mode === "dark",
          );
          if (tab === "Calendar")
            await observer
              .locator(".calendar-task")
              .first()
              .waitFor({ timeout: 3000 });
          const ratios = await observer.locator(selector).evaluateAll((items) =>
            items.map((el) => {
              const rgb = (c) => {
                const ctx = document.createElement("canvas").getContext("2d");
                ctx.fillStyle = c;
                ctx.fillRect(0, 0, 1, 1);
                return Array.from(ctx.getImageData(0, 0, 1, 1).data);
              };
              const lum = (c) =>
                rgb(c)
                  .slice(0, 3)
                  .map((v) => v / 255)
                  .map((v) =>
                    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4,
                  )
                  .reduce(
                    (a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i],
                    0.05,
                  );
              let bg = el;
              while (
                getComputedStyle(bg).backgroundColor === "rgba(0, 0, 0, 0)"
              )
                bg = bg.parentElement;
              const l =
                lum(getComputedStyle(el).color) /
                lum(getComputedStyle(bg).backgroundColor);
              return Math.max(l, 1 / l);
            }),
          );
          console.log(tab, mode, ratios.length, Math.min(...ratios));
          await observer.screenshot({
            path: "evidence/" + tab + "-" + mode + ".png",
            fullPage: true,
          });
          assert(ratios.length && Math.min(...ratios) >= 4.5);
          await observer.getByLabel("Toggle theme").first().click();
        }
      }
      await observer
        .locator("nav")
        .getByText("Dashboard", { exact: true })
        .click();
      await observer.locator(".c1").click();
      assert.equal(
        await observer.getByLabel("Filter status").inputValue(),
        "Active",
      );
      observer.setDefaultTimeout(5000);
      await observer.getByLabel("Notifications").click();
      await observer.getByText("Recent updates", { exact: true }).waitFor();
      await observer.getByLabel("Notifications").click();
      await observer.getByLabel("Global search").click();
      await observer.getByLabel("Search workspace").fill("review onboarding");
      await observer.locator("dialog .workline").first().click();
      await observer.locator("[role=dialog] [name=name]").waitFor();
      await observer
        .getByRole("button", { name: "Close", exact: true })
        .click();
      await observer.locator("nav").getByText("Billing").click();
      await observer.getByText("Request Pro", { exact: true }).click();
      await observer.getByText("Pending review", { exact: true }).waitFor();
      await observer.screenshot({
        path: "evidence/billing.png",
        fullPage: true,
      });
      await platformCall("tenants/" + tenant._id, {
        decision: "Approve",
        plan: "Pro",
      });
      await observer
        .locator(".chosen")
        .getByText("Pro", { exact: true })
        .waitFor();
      await platformCall("tenants/" + tenant._id, {
        feature: "Calendar",
        enabled: false,
      });
      await page
        .locator("nav")
        .getByText("Calendar")
        .waitFor({ state: "detached" });
      await platformCall("tenants/" + tenant._id, {
        feature: "Calendar",
        enabled: true,
      });
      await page.locator("nav").getByText("Calendar").waitFor();
      await observer.locator("nav").getByText("Audit log").click();
      await observer.locator(".ledger .entry").first().waitFor();
      await observer.screenshot({ path: "evidence/audit.png", fullPage: true });
      await observer.locator("nav").getByText("Settings").click();
      await observer.getByText("Company branding", { exact: true }).waitFor();
      await observer.screenshot({
        path: "evidence/settings.png",
        fullPage: true,
      });
      assert.equal(await observer.getByText("Switch company").count(), 0);
      await observer.locator("nav").getByText("Group chat").click();
      await observer.getByText("Start the conversation").waitFor();
      await api(
        a,
        "chat",
        201,
        { text: "The mobile layout is ready for review.", name: "Wrong name" },
        member.cookie,
      );
      await observer
        .getByText("The mobile layout is ready for review.")
        .waitFor();
      assert.equal(
        await observer.locator(".byline b").first().innerText(),
        "Demo",
      );
      await observer
        .getByLabel("Message your company")
        .fill("Thanks! I’ll check it before the team meeting.");
      await observer.getByLabel("Message your company").press("Enter");
      await observer.locator(".mine .bubble").waitFor();
      const other = await browser.newPage({
        viewport: { width: 390, height: 844 },
      });
      other.setDefaultTimeout(6000);
      await other.goto("http://tenant-a.localhost:4198/login");
      await other.locator("[name=email]").fill(demoAccounts[0].email);
      await other.locator("[name=password]").fill(demoAccounts[0].password);
      await other.locator("form button:not([type=button])").click();
      await other.getByLabel("Menu", { exact: true }).click();
      await other.locator("nav").getByText("Group chat").click();
      await other
        .getByText("Thanks! I’ll check it before the team meeting.")
        .waitFor();
      await other
        .getByLabel("Message your company")
        .fill("I’ve added the new calendar screenshots too.");
      await other.getByRole("button", { name: "Send", exact: true }).click();
      await observer
        .getByText("I’ve added the new calendar screenshots too.")
        .waitFor();
      assert(
        await other.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await other.screenshot({
        path: "evidence/chat-mobile.png",
        fullPage: true,
      });
      await other.setViewportSize({ width: 1320, height: 820 });
      await other.locator("nav").getByText("Projects", { exact: true }).click();
      await other.getByText("No projects assigned to you yet.").waitFor();
      const added = await api(
        a,
        "projects",
        200,
        { name: "infotact", description: "all" },
        A,
      );
      const hiddenTask = await api(
        a,
        "tasks",
        200,
        { projectId: added.id, name: "Private work", assigneeId: id },
        A,
      );
      await observer
        .locator("nav")
        .getByText("Projects", { exact: true })
        .click();
      const card = observer.locator("article").filter({ hasText: "infotact" });
      await card.getByRole("button", {name:"Assign members"}).click();
      await observer.getByRole("checkbox", { name: /Test Member/ }).check();
      await observer.screenshot({ path: "evidence/assign-project.png" });
      await observer.getByRole("button", { name: "Save changes" }).click();
      const visibleCard = other
        .locator("article")
        .filter({ hasText: "infotact" });
      await visibleCard.getByText("Assigned to you", {exact:true}).waitFor();
      await other.screenshot({ path: "evidence/member-project.png" });
      const userAccount = demoAccounts[0];
      const check = await api(a, "workspace", 200, null, userAccount.cookie);
      assert.equal(check.tasks.length, 0);
      assert.equal(check.projects.length, 1);
      assert(!check.projects[0].memberIds);
      await api(
        a,
        "projects/" + added.id,
        403,
        { name: "Denied", memberIds: [] },
        userAccount.cookie,
        "PUT",
      );
      await api(
        a,
        "projects/" + added.id,
        400,
        {
          name: "Denied",
          memberIds: [(await api(b, "workspace", 200, null, B)).me.userId],
        },
        A,
        "PUT",
      );
      const change = (memberIds) =>
        api(
          a,
          "projects/" + added.id,
          200,
          { name: "infotact", memberIds },
          member.cookie,
          "PUT",
        );
      await change([]);
      await visibleCard.waitFor({ state: "detached" });
      await change([userAccount.uid]);
      await other.reload();
      await other.locator("nav").getByText("Projects", { exact: true }).click();
      await visibleCard.getByText("Assigned to you", {exact:true}).waitFor();
      await change([]);
      await visibleCard.waitFor({ state: "detached" });
      await api(
        a,
        "tasks/" + hiddenTask.id,
        200,
        { name: "Your task", projectId: added.id, assigneeId: userAccount.uid },
        member.cookie,
        "PUT",
      );
      await visibleCard.getByText("Access through your tasks").waitFor();
      await api(a, "projects/" + added.id, 200, null, A, "DELETE");
      await visibleCard.waitFor({ state: "detached" });
      console.log(
        "PASS: owner edit, admin assignment and removal, private tasks, tenant checks and task-only access, all live without reload",
      );
      await other.close();
      console.log(
        "Member and owner chat, persistence, sender identity and mobile width verified",
      );
      for (const name of [
        "Group chat",
        "Dashboard",
        "Analytics",
        "Members",
        "Projects",
        "Audit log",
        "Billing",
        "Settings",
        "Calendar",
        "Kanban",
        "Tasks",
      ]) {
        await observer.locator("nav").getByText(name, { exact: true }).click();
        await observer.waitForTimeout(200);
        for (const theme of ["light", "dark"]) {
          await observer.waitForTimeout(270);
          await scan(observer, name, theme);
          if (name === "Group chat" || name === "Dashboard")
            await observer.screenshot({
              path: "evidence/" + name.replace(" ", "-") + "-" + theme + ".png",
              fullPage: true,
            });
          await observer.getByLabel("Toggle theme").first().click();
        }
      }
      await observer.locator(".task-v2").first().click();
      await observer.getByRole("dialog").waitFor();
      await scan(observer, "Edit task", "light");
      await observer.evaluate(() =>
        document.documentElement.classList.add("dark"),
      );
      await observer.waitForTimeout(300);
      await scan(observer, "Edit task", "dark");
      await observer.close();
      await page.getByLabel("Toggle theme").first().click();
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: "evidence/mobile.png", fullPage: true });
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      await page.setViewportSize({ width: 1360, height: 820 });
      await page.getByLabel("Toggle theme").first().click();
      await api(a, "tasks/" + tasks[0].id, 200, null, A, "DELETE");
      await page.locator(".c3 b", { hasText: "60%" }).waitFor();
      console.log(
        "Live two-tab updates, growth, decrease, reset, task filter, mobile width and deletion verified",
      );
    } else {
      assert.equal(await page.locator(".c0 b").innerText(), "1");
      assert.equal(await page.locator(".c2 b").innerText(), "0");
      await page
        .getByRole("button", { name: "Analytics", exact: true })
        .click();
      await page.getByText("Team Performance").waitFor();
      const download = page.waitForEvent("download");
      await page.getByText("Export CSV").click();
      assert.match((await download).suggestedFilename(), /performance-.*csv/);
      console.log("Team report download verified");
    }
  }
  for (const emp of demoAccounts) {
    const p = await browser.newPage();
    p.setDefaultTimeout(5000);
    await p.goto("http://tenant-a.localhost:4198/login");
    await p.locator("[name=email]").fill(emp.email);
    await p.locator("[name=password]").fill(emp.password);
    await p.locator("form button:not([type=button])").click();
    await p.getByText(emp.role + " dashboard", { exact: true }).waitFor();
    await modes(p, emp.role);
    if (emp.role === "Admin") {
      await p.locator("nav").getByText("Usage").click();
      await p.getByText("Usage overview").waitFor();
      await modes(p, "Usage");
      await p.locator("nav").getByText("Members").click();
      await p.getByText("Invite member", { exact: true }).waitFor();
      assert.equal(
        await p.getByText("Invite admin", { exact: true }).count(),
        0,
      );
    } else assert.equal(await p.locator("nav").getByText("Members").count(), 0);
    console.log(emp.role, "dashboard and role controls verified");
    await p.close();
  }
  await api(a, "links", 404, null, A);
  await api(a, "links", 404, { issue: true }, A);
  await api(a, "chat", 401);
  await api(b, "chat", 403, null, A);
  await api(b, "chat", 403, { text: "Other company" }, A);
  assert.equal((await api(b, "chat", 200, null, B)).messages.length, 0);
  await api(a, "chat", 400, { text: " " }, A);
  await api(a, "chat", 400, { text: "a".repeat(2001) }, A);
  console.log(
    "Group chat isolation, input checks and removal of pairing routes passed",
  );
  const usage = await api(a, "usage", 200, null, A);
  assert(usage.bytes > 0 && usage.counts[0].count > 0 && usage.active > 0);
  assert.equal((await api(a, "workspace", 200, null, A)).plan, "Pro");
  await api(a, "plan", 403, { plan: "Enterprise" }, member.cookie);
  await api(a, "branding", 403, {}, member.cookie, "PATCH");
  await api(
    a,
    "branding",
    200,
    {
      name: "New Alpine",
      font: "Georgia",
      primary: "#283254",
      accent: "#bbffaa",
    },
    A,
    "PATCH",
  );
  assert.equal((await api(a, "brand", 200)).font, "Georgia");
  for (let i = 0; i < 4; i++)
    await api(b, "projects", 200, { name: "test " + i }, B);
  await api(b, "projects", 409, { name: "Over limit" }, B);
  const ps = accounts[0][2];
  const options = { password: ps, email: accounts[0][1] };
  const auth = await api(
    a,
    "security",
    200,
    { action: "start", password: ps },
    A,
  );
  assert(auth.qr.startsWith("data:image/png"));
  const otp = new TOTP({ secret: auth.manual });
  const code = otp.generate({
    timestamp: Math.floor(Date.now() / 30000) * 30000 - 30000,
  });
  await api(a, "security", 200, { action: "enable", password: ps, code }, A);
  await api(a, "workspace", 401, null, A);
  assert((await api(a, "login", 200, options)).challenge);
  await api(a, "login", 400, { ...options, code });
  const fresh = otp.generate({ timestamp: Date.now() });
  const signed = await api(a, "login", 200, { ...options, code: fresh });
  assert(signed.cookie);
  await api(a, "login", 400, { ...options, code: fresh });
  await api(a, "workspace", 200, null, signed.cookie);
  console.log(
    "Plan approvals, audit, flags, branding, usage, search, OTP and replay tests passed",
  );
  assert.equal(contrastProblems.length, 0, JSON.stringify(contrastProblems));
  console.log("PASS");
} finally {
  await browser?.close();
  server?.kill();
  await db.stop();
}

async function modes(tab, name) {
  for (const mode of ["light", "dark"]) {
    await tab.waitForTimeout(300);
    await scan(tab, name, mode);
    if (mode === "dark")
      await tab.screenshot({
        path: "evidence/" + name + "-dark.png",
        fullPage: true,
      });
    await tab.getByLabel("Toggle theme").first().click();
  }
}
async function scan(tab, name, theme) {
  await tab.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled(document.getAnimations().map((a) => a.finished));
  });
  const out = await tab.evaluate(() => {
    const canvas = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true });
    function color(x) {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = x;
      canvas.fillRect(0, 0, 1, 1);
      return Array.from(canvas.getImageData(0, 0, 1, 1).data);
    }
    const lum = (c) =>
      c
        .slice(0, 3)
        .map((v) => v / 255)
        .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
        .reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0.05);
    let count = 0,
      low = new Set();
    for (const el of document.querySelectorAll("body *")) {
      if (
        !el.getClientRects().length ||
        !el.offsetWidth ||
        !el.offsetHeight ||
        el.closest("svg,dialog:not([open])") ||
        getComputedStyle(el).visibility === "hidden"
      )
        continue;
      const label = Array.from(el.childNodes).some(
        (n) => n.nodeType === 3 && n.textContent.trim(),
      );
      const input = el.matches(
        "input:not([type=file],[type=checkbox],[type=color]),select,textarea",
      );
      if (!label && !input) continue;
      let bg = el;
      while (
        bg &&
        getComputedStyle(bg).backgroundColor === "rgba(0, 0, 0, 0)" &&
        getComputedStyle(bg).backgroundImage === "none"
      )
        bg = bg.parentElement;
      if (!bg || getComputedStyle(bg).backgroundImage !== "none") continue;
      const base = color(getComputedStyle(bg).backgroundColor);
      if (base[3] !== 255) continue;
      for (const mode of input && el.placeholder
        ? ["", "::placeholder"]
        : [""]) {
        const css = getComputedStyle(el, mode || null);
        const r = lum(color(css.color)) / lum(base),
          contrast = Math.max(r, 1 / r);
        count++;
        if (contrast < 4.5)
          low.add(
            el.tagName +
              "." +
              el.className +
              " " +
              mode +
              " " +
              contrast.toFixed(2) +
              " " +
              (input ? "field" : el.innerText.slice(0, 16)),
          );
      }
    }
    return {
      count,
      low: [...low],
      dark: document.documentElement.classList.contains("dark"),
    };
  });
  assert.equal(out.dark, theme === "dark");
  if (out.low.length) contrastProblems.push([name, theme, out.low]);
  console.log(
    "Contrast",
    name,
    theme,
    out.count,
    JSON.stringify(out.low.slice(0, 10)),
  );
}



