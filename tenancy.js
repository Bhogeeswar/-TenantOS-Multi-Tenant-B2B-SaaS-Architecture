import 'dotenv/config';
import mongoose from 'mongoose';
import { randomUUID } from 'node:crypto';

const base = process.env.MONGO_BASE;
if (!base || !/^mongodb(\+srv)?:\/\/[^/?#]+\/$/.test(base)) {
  throw new Error('Set MONGO_BASE ending in / without database or options');
}

export const domain = (process.env.BASE_DOMAIN || 'localhost').toLowerCase();

const opts = {
  maxPoolSize: 50, // Shared across all tenants
  minPoolSize: 5,
  maxIdleTimeMS: 60000,
  serverSelectionTimeoutMS: 5000,
};

// Single base connection to the cluster
const rootConn = await mongoose.createConnection(base, opts).asPromise();
const masterDb = rootConn.useDb('tenantos_directory', { useCache: true });

// 1. Master Directory Models
export const Directory = masterDb.model(
  'Tenant',
  new mongoose.Schema({
    slug: { type: String, unique: true },
    dbName: { type: String, unique: true },
    name: String,
    brandRev: Number,
    primary: String,
    font: { type: String, default: 'Inter' },
    hidden: [String],
    plan: { type: String, default: 'Free' },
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
  })
);
await Directory.init();

export const Factor = masterDb.model(
  'Factor',
  new mongoose.Schema({
    _id: String,
    active: String,
    pending: String,
    until: Date,
    last: Number,
    revision: Number,
  })
);

export const PlatformEvent = masterDb.model(
  'PlatformEvent',
  new mongoose.Schema(
    { actor: String, subject: String, action: String },
    { timestamps: { createdAt: 'created', updatedAt: false } }
  )
);

// 2. Reusable Tenant Schemas
const createTenantSchema = (fields, options = {}) =>
  new mongoose.Schema(
    { _id: { type: String, default: () => randomUUID() }, ...fields },
    {
      timestamps: { createdAt: 'created', updatedAt: 'updated' },
      toJSON: { virtuals: true, versionKey: false },
      ...options,
    }
  );

const tenantSchemas = {
  User: createTenantSchema({
    email: { type: String, unique: true },
    hash: { type: String, select: false },
    role: String,
    disabled: Boolean,
    name: String,
  }),
  Project: createTenantSchema({
    name: String,
    description: String,
    memberIds: { type: [String], index: true },
  }),
  Task: createTenantSchema({
    name: String,
    description: String,
    status: String,
    priority: String,
    due: Date,
    projectId: String,
    assigneeId: String,
  }),
  Invite: createTenantSchema({
    digest: { type: String, unique: true },
    expires: Date,
    role: String,
  }),
  Event: createTenantSchema({
    actor: String,
    action: String,
    subject: String,
  }),
  Meter: createTenantSchema({ count: Number }),
  Message: new mongoose.Schema(
    { author: String, name: String, text: String },
    { timestamps: { createdAt: 'created', updatedAt: false }, versionKey: false }
  ),
};

// 3. Lightweight Tenant Model Resolver (No new sockets opened)
const initializedDbs = new Set();

export async function getTenantModels(tenant) {
  const db = rootConn.useDb(tenant.dbName, { useCache: true });

  const models = Object.fromEntries(
    Object.entries(tenantSchemas).map(([name, schema]) => [
      name,
      db.model(name, schema),
    ])
  );

  if (!initializedDbs.has(tenant.dbName)) {
    await Promise.all([models.User.init(), models.Invite.init()]);
    initializedDbs.add(tenant.dbName);
  }

  return models;
}

// 4. Provisioning & Middleware
export const valid = (s) =>
  typeof s === 'string' && /^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$/.test(s);

export async function provision(
  slug,
  name,
  email,
  hash,
  theme = {},
  ownerName = 'Workspace owner',
  pending = false
) {
  if (!valid(slug)) {
    throw Object.assign(new Error('Invalid workspace address'), {
      publicStatus: 400,
    });
  }

  const t = await Directory.create({
    slug,
    name,
    dbName: `org_${randomUUID().replaceAll('-', '')}`,
    primary: '#006858',
    accent: '#c6fa94',
    logo: 'ridge',
    headline: 'Make progress together.',
    ...theme,
    ready: false,
    state: pending ? 'Pending' : 'Provisioning',
    ownerName,
    ownerEmail: email,
    pendingHash: hash,
  });

  if (!pending) await activate(t);
  return t;
}

export async function activate(t) {
  const { User } = await getTenantModels(t);
  await User.updateOne(
    { email: t.ownerEmail },
    { $setOnInsert: { name: t.ownerName, role: 'Owner', hash: t.pendingHash } },
    { upsert: true }
  );
  t.ready = true;
  t.state = 'Approved';
  t.pendingHash = undefined;
  await t.save();
}

export async function resolve(req, res, next) {
  const host = (req.headers.host || '').toLowerCase().replace(/:\d{1,5}$/, '');
  const rootAllowed = ['/api/register', '/api/brand'];

  if (
    host === domain &&
    (!req.path.startsWith('/api/') ||
      req.path.startsWith('/api/platform/') ||
      rootAllowed.includes(req.path))
  ) {
    req.rootHost = true;
    return next();
  }

  const slug = host.endsWith(`.${domain}`)
    ? host.slice(0, -domain.length - 1)
    : '';

  if (valid(slug)) {
    const t = await Directory.findOne({ slug, ready: true }).select(
      req.path === '/api/brand' ? '+logoImage' : ''
    );
    if (t) {
      req.tenant = t;
      return next();
    }

    const entry = await Directory.findOne({ slug, ready: false }).select('state');
    if (entry) {
      if (req.path === '/api/brand') {
        return res
          .set('Cache-Control', 'no-store')
          .json({ slug, domain, state: entry.state || 'Pending' });
      }
      if (!req.path.startsWith('/api/')) return next();
      return res.status(403).json({ error: 'Workspace is unavailable.' });
    }
  }

  return res
    .status(404)
    .json({ error: 'Workspace not found. Check the address.' });
}
