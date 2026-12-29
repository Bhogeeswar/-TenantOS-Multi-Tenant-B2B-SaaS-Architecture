import "dotenv/config";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
const base = process.env.MONGO_BASE;
if (!base || !/^mongodb(\+srv)?:\/\/[^/?#]+\/$/.test(base))
  throw Error("Set MONGO_BASE ending in / without database or options");
export const domain = (process.env.BASE_DOMAIN || "localhost").toLowerCase();
const opts = {
  maxPoolSize: 8,
  minPoolSize: 0,
  maxIdleTimeMS: 60000,
  serverSelectionTimeoutMS: 5000,
};
const master = await mongoose
  .createConnection(base + "tenantos_directory", opts)
  .asPromise();
export const Directory = master.model(
  "Tenant",
  new mongoose.Schema({
    slug: { type: String, unique: true },
    uri: { type: String, unique: true },
    name: String,
    brandRev: Number,
    primary: String,
    font: { type: String, default: "Inter" },
    hidden: [String],
    plan: { type: String, default: "Free" },
    requested: String,
    accent: String,
    logo: String,
    logoImage: { type: String, select: false },
    headline: String,
    ready: Boolean,
    state: String,
    ownerName: String,
    ownerEmail: String,
    pendingHash: { type: String, select: false },
  }),
);
await Directory.init();
export const Factor = master.model(
  "Factor",
  new mongoose.Schema({
    _id: String,
    active: String,
    pending: String,
    until: Date,
    last: Number,
    revision: Number,
  }),
);
export const PlatformEvent = master.model(
  "PlatformEvent",
  new mongoose.Schema(
    { actor: String, subject: String, action: String },
    { timestamps: { createdAt: "created", updatedAt: false } },
  ),
);
const cache = new Map();
export function pool(t) {
  const key = t.id;
  if (!cache.has(key)) {
    const c = mongoose.createConnection(t.uri, opts);
    const promise = c
      .asPromise()
      .then(async () => {
        const model = (name, fields) =>
          c.model(
            name,
            new mongoose.Schema(
              { _id: { type: String, default: () => randomUUID() }, ...fields },
              {
                timestamps: { createdAt: "created", updatedAt: "updated" },
                toJSON: { virtuals: true, versionKey: false },
              },
            ),
          );
        const User = model("User", {
          email: { type: String, unique: true },
          hash: { type: String, select: false },
          role: String,
          disabled: Boolean,
          name: String,
        });
        const Project = model("Project", {
          name: String,
          description: String,
          memberIds: { type: [String], index: true },
        });
        const Task = model("Task", {
          name: String,
          description: String,
          status: String,
          priority: String,
          due: Date,
          projectId: String,
          assigneeId: String,
        });
        const Invite = model("Invite", {
          digest: { type: String, unique: true },
          expires: Date,
          role: String,
        });
        await Promise.all([User.init(), Invite.init()]);
        const Event = model("Event", {
          actor: String,
          action: String,
          subject: String,
        });
        const Meter = model("Meter", { count: Number });
        const Message = c.model(
          "Message",
          new mongoose.Schema(
            { author: String, name: String, text: String },
            {
              timestamps: { createdAt: "created", updatedAt: false },
              versionKey: false,
            },
          ),
        );
        return { User, Project, Task, Invite, Event, Meter, Message };
      })
      .catch(async (e) => {
        cache.delete(key);
        await c.destroy();
        throw e;
      });
    cache.set(key, promise);
  }
  return cache.get(key);
}
export const valid = (s) =>
  typeof s === "string" && /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(s);
export async function provision(
  slug,
  name,
  email,
  hash,
  theme = {},
  ownerName = "Workspace owner",
  pending = false,
) {
  if (!valid(slug))
    throw Object.assign(Error("Invalid workspace address"), {
      publicStatus: 400,
    });
  const t = await Directory.create({
    slug,
    name,
    uri: base + "org_" + randomUUID().replaceAll("-", ""),
    primary: "#006858",
    accent: "#c6fa94",
    logo: "ridge",
    headline: "Make progress together.",
    ...theme,
    ready: false,
    state: pending ? "Pending" : "Provisioning",
    ownerName,
    ownerEmail: email,
    pendingHash: hash,
  });
  if (!pending) await activate(t);
}
export async function activate(t) {
  const { User } = await pool(t);
  await User.updateOne(
    { email: t.ownerEmail },
    { $setOnInsert: { name: t.ownerName, role: "Owner", hash: t.pendingHash } },
    { upsert: true },
  );
  t.ready = true;
  t.state = "Approved";
  t.pendingHash = undefined;
  await t.save();
}
export async function resolve(req, res, next) {
  const host = (req.headers.host || "").toLowerCase().replace(/:\d{1,5}$/, "");
  if (
    host === domain &&
    (!req.path.startsWith("/api/") ||
      req.path.startsWith("/api/platform/") ||
      ["/api/register", "/api/brand"].includes(req.path))
  ) {
    req.rootHost = true;
    return next();
  }
  const slug = host.endsWith("." + domain)
    ? host.slice(0, -domain.length - 1)
    : "";
  const t =
    valid(slug) &&
    (await Directory.findOne({ slug, ready: true }).select(
      req.path === "/api/brand" ? "+logoImage" : "",
    ));
  if (!t && valid(slug)) {
    const entry = await Directory.findOne({ slug, ready: false }).select(
      "state",
    );
    if (entry) {
      if (req.path === "/api/brand")
        return res
          .set("Cache-Control", "no-store")
          .json({ slug, domain, state: entry.state || "Pending" });
      if (!req.path.startsWith("/api/")) return next();
      return res.status(403).json({ error: "Workspace is unavailable." });
    }
  }
  if (!t)
    return res
      .status(404)
      .json({ error: "Workspace not found. Check the address." });
  req.tenant = t;
  next();
}
