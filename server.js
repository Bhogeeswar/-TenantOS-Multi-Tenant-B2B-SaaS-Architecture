import "dotenv/config";
import express from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import { randomBytes, createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient(),
  app = express(),
  secret = process.env.JWT_SECRET;
if (!secret || secret.length < 32)
  throw Error("Set JWT_SECRET to at least 32 random characters");
const fail = (status, message) => {
  throw Object.assign(Error(message), { publicStatus: status });
};
function field(value, max = 100) {
  if (typeof value !== "string" || !value.trim() || value.trim().length > max)
    fail(400, "Enter a valid value up to " + max + " characters.");
  return value.trim();
}
const digest = (token) =>
  createHash("sha256").update(field(token)).digest("hex");
function session(res, userId, tenantId) {
  res.cookie(
    "session",
    jwt.sign({ userId, tenantId }, secret, { expiresIn: "8h" }),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 28800000,
    },
  );
  res.json({ ok: true });
}
app.use(express.json({ limit: "16kb" }), cookieParser());
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method !== "GET" && req.get("X-TenantOS") !== "1")
    fail(403, "Invalid request");
  req.body ??= {};
  next();
});
app.use(
  ["/api/login", "/api/signup"],
  rateLimit({
    windowMs: 60000,
    limit: 30,
    message: { error: "Try again in a minute." },
  }),
);
app.post("/api/logout", (req, res) =>
  res.clearCookie("session").json({ ok: true }),
);
app.post(["/api/signup", "/api/login"], async (req, res) => {
  const { password, invite, name, company } = req.body,
    email = field(req.body.email, 254).toLowerCase();
  if (
    !/^\S+@\S+\.\S+$/.test(email) ||
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  )
    fail(
      400,
      "Check your email and password (8 characters minimum, 72 bytes maximum).",
    );
  const signup = req.path.endsWith("signup");
  let user = await db.user.findUnique({ where: { email } });
  if (signup && user) fail(409, "Email already registered. Sign in instead.");
  if (!signup && (!user || !(await bcrypt.compare(password, user.hash))))
    fail(401, "Incorrect email or password.");
  const hash = signup ? await bcrypt.hash(password, 12) : null;
  const membership = await db.$transaction(async (tx) => {
    if (signup)
      user = await tx.user.create({ data: { email, name: field(name), hash } });
    const userId = user.id;
    if (invite) {
      const link = await tx.invite
        .delete({
          where: { digest: digest(invite), expires: { gt: new Date() } },
        })
        .catch((e) => {
          if (e.code === "P2025") fail(400, "Invite expired or already used.");
          throw e;
        });
      const tenantId = link.tenantId;
      if (
        await tx.membership.findUnique({
          where: { tenantId_userId: { tenantId, userId } },
        })
      )
        fail(
          409,
          "You already belong to this company. Remove the invite link to sign in.",
        );
      return tx.membership.create({ data: { userId, tenantId } });
    }
    if (signup)
      return tx.membership.create({
        data: {
          role: "Owner",
          user: { connect: { id: userId } },
          tenant: { create: { name: field(company) } },
        },
      });
    return tx.membership.findFirstOrThrow({
      where: { userId },
      orderBy: { tenantId: "asc" },
    });
  });
  session(res, user.id, membership.tenantId);
});
app.use("/api", async (req, res, next) => {
  let claims;
  try {
    claims = jwt.verify(req.cookies.session, secret, { algorithms: ["HS256"] });
  } catch {
    fail(401, "Please sign in.");
  }
  const { userId, tenantId } = claims;
  const m = await db.membership.findUnique({
    where: { tenantId_userId: { tenantId, userId } },
  });
  if (!m) fail(403, "Membership required.");
  req.member = m;
  next();
});
const owner = (req) => {
  if (req.member.role !== "Owner") fail(403, "Owner access required.");
};
const manager = (req) => {
  if (req.member.role === "Member") fail(403, "Admin access required.");
};
app.get("/api/workspace", async (req, res) => {
  const { tenantId, userId } = req.member,
    where = { tenantId };
  const [companies, members, projects, tasks] = await db.$transaction([
    db.membership.findMany({ where: { userId }, select: { tenant: true } }),
    db.membership.findMany({
      where,
      select: {
        role: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { user: { name: "asc" } },
    }),
    db.project.findMany({ where, orderBy: { created: "desc" } }),
    db.task.findMany({ where, orderBy: { created: "desc" } }),
  ]);
  res.json({
    me: req.member,
    companies: companies.map((c) => c.tenant),
    members,
    projects,
    tasks,
  });
});
app.post("/api/switch", async (req, res) => {
  const { userId } = req.member,
    tenantId = field(req.body.tenantId);
  await db.membership.findUniqueOrThrow({
    where: { tenantId_userId: { tenantId, userId } },
  });
  session(res, userId, tenantId);
});
app.post("/api/invites", async (req, res) => {
  manager(req);
  const token = randomBytes(32).toString("hex");
  await db.invite.create({
    data: {
      tenantId: req.member.tenantId,
      digest: digest(token),
      expires: new Date(Date.now() + 86400000),
    },
  });
  res.json({ token });
});
app.patch("/api/company", async (req, res) => {
  owner(req);
  res.json(
    await db.tenant.update({
      where: { id: req.member.tenantId },
      data: { name: field(req.body.name) },
    }),
  );
});
app.patch("/api/members/:id", async (req, res) => {
  owner(req);
  const { role } = req.body;
  if (!["Member", "Admin"].includes(role)) fail(400, "Invalid role.");
  res.json(
    await db.membership.update({
      where: {
        tenantId_userId: {
          tenantId: req.member.tenantId,
          userId: req.params.id,
        },
        role: { not: "Owner" },
      },
      data: { role },
    }),
  );
});
for (const kind of ["project", "task"]) {
  const path = "/api/" + kind + "s",
    model = db[kind];
  const key = (req) => ({
    tenantId_id: { tenantId: req.member.tenantId, id: req.params.id },
  });
  async function save(req, res) {
    const { tenantId } = req.member,
      b = req.body,
      data = { name: field(b.name, 140) };
    if (kind === "project") {
      manager(req);
      data.description = b.description ? field(b.description, 1000) : "";
    } else {
      data.projectId = field(b.projectId);
      data.assigneeId = b.assigneeId ? field(b.assigneeId) : null;
      data.status = b.status ?? "Todo";
      data.priority = b.priority ?? "Medium";
      data.description = b.description ? field(b.description, 500) : "";
      if (!["Todo", "Active", "Done"].includes(data.status))
        fail(400, "Invalid status.");
      if (!["Low", "Medium", "High", "Urgent"].includes(data.priority))
        fail(400, "Invalid priority.");
      data.due = b.due ? new Date(b.due + "T00:00:00Z") : null;
      if (
        data.due &&
        (isNaN(data.due) || data.due.toISOString().slice(0, 10) !== b.due)
      )
        fail(400, "Invalid date.");
    }
    res.json(
      req.params.id
        ? await model.update({ where: key(req), data })
        : await model.create({ data: { tenantId, ...data } }),
    );
  }
  app.post(path, save);
  app.put(path + "/:id", save);
  app.delete(path + "/:id", async (req, res) => {
    manager(req);
    await model.delete({ where: key(req) });
    res.json({ ok: true });
  });
}
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Unknown route." }),
);
app.use(express.static("build-output"));
app.use((err, req, res, next) => {
  const known = {
    P2025: [404, "Record unavailable."],
    P2002: [409, "Already exists."],
    P2003: [400, "Choose a project and member from this company."],
  };
  const [status, error] =
    known[err.code] ??
    (err.publicStatus
      ? [err.publicStatus, err.message]
      : err.status === 400
        ? [400, "Invalid input."]
        : [500, "Unable to complete request."]);
  if (status === 500) console.error(err);
  res.status(status).json({ error });
});
app.listen(process.env.PORT || 4000, () => console.log("TenantOS ready"));
