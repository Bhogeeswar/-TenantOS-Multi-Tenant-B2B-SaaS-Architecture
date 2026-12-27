# TenantOS

Infotact Solutions · Web Development Internship · 10 December 2026 – 10 January 2027

TenantOS lets several companies manage projects and tasks in the same application. Each company has a workspace and its own membership roles.

## Run on Windows, macOS or Linux

Install Node.js 22 or 24 and Docker Desktop with Compose v2. Start Docker Desktop. Extract the ZIP, open the TenantOS folder in VS Code, and open Terminal → New Terminal. Run these commands from the folder containing package.json.

```sh
npm ci
npm run local
```

Open http://localhost:5173 and create a company. The first signup becomes Owner. There are no default accounts. Use the same address throughout your demo so browser cookies work consistently.

The local command creates a private .env if missing, starts PostgreSQL on port 5434, applies the schema and starts Express on 4000 and Vite on 5173. It retains an existing .env. Check DATABASE_URL before running it against an existing installation. The example database password is for local development only.

Press Ctrl+C to stop the app. Run `docker compose down` to stop PostgreSQL. The named volume retains data. Run `npm run local` again to restart.

### Without Docker

Use an empty PostgreSQL database, locally or on Neon. Run `npm ci` and `npm run setup`. Edit DATABASE_URL in .env to use your database connection string, including SSL options supplied by your provider. Keep the generated JWT_SECRET private. Run `npm run db` followed by `npm run dev`. Keep PORT at 4000 for the Vite proxy.

## Five-minute demo

1. Create a workspace and a project called Website launch. Add a task, choose an assignee and set a due date.
2. Open Members → Invite member. Copy the link and open it in a private browser window. Create a second account or sign in with an existing account. Each link works once for 24 hours. Anyone holding it can join, so share privately.
3. As Member, open Tasks, select a task and set its status to Completed. Refresh the owner's dashboard to see the updated count.
4. As Owner, change the member to Admin. Refresh the other window. The admin can now create projects and invite people. Open a project by clicking its name. Use the pencil for editing or deletion. Deleting a project removes its tasks.
5. Sign up with a different email and company in another browser profile. Verify that the new dashboard starts empty. A user who joins multiple companies can switch using the sidebar selector.

## Permissions

| Action | Owner | Admin | Member |
|---|---|---|---|
| View dashboard, projects and team | Yes | Yes | Yes |
| Create and edit tasks | Yes | Yes | Yes |
| Delete tasks, manage projects and invite | Yes | Yes | No |
| Rename company and assign Admin or Member | Yes | No | No |

The founding Owner stays in place. Ownership transfer is outside this version.

## Source guide

- src/main.jsx implements signup, login, dashboard, projects, tasks, members and settings. src/style.css contains the responsive Tailwind styling.
- server.js handles Express routes, bcrypt password hashing, eight-hour JWT cookies, membership lookups, role checks and the Prisma queries. Logout clears the browser cookie. The server keeps no token revocation list.
- prisma/schema.prisma defines tenants, users, memberships, invites, projects and tasks. Users are global. Memberships connect users and tenants. Project and task queries use the active tenant, and composite database relations keep projects and assignees within it.
- test.js exercises the HTTP API. With the server running on port 4000, run `npm test` in another terminal. Use a disposable local database because the tests create sample accounts and records.
- Run `npm run build` to compile the React client. Stop the dev server and run `npm start` to serve the build and API together on http://localhost:4000.

## Deployment outline

1. Create a dedicated Neon database. Apply the schema once with `npm run db` using its connection string in a private .env. For later production schema changes use reviewed migrations and backups.
2. Push the source to your repository, keeping .env excluded. Create a Render Node web service. Set DATABASE_URL, an independent random JWT_SECRET of at least 32 characters, and NODE_ENV=production. Use `npm ci` to build and `npm start` to run. Use the port provided by Render.
3. Replace YOUR-SERVICE in vercel.example.json with your Render service name and rename the file to vercel.json. Deploy the repository on Vercel with Vite, build command `npm run build`, install command `npm ci --include=dev`, and output directory dist. The rewrite forwards /api requests through the same site. Keep database credentials and signing keys on the backend.
4. Verify signup, cookies, invitations, logout and workspace switching over HTTPS before sharing. The deployment configuration is a template. Review proxy rate limits, backups, logging, session revocation and privacy requirements before using real customer data.

This internship version loads the active workspace in one response. Refresh to see other users' updates. Large workspaces would benefit from pagination.
