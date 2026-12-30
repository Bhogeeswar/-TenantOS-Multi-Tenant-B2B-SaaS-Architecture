# TenantOS • Project assignments edition

Based on the shared infotact/TenantOS/TenantOS source. Use Node 22.12+ and Docker Compose. Run in this directory.

1. Run `npm ci` and `docker compose up -d`. Wait for MongoDB to accept connections.
2. Copy .env.example to .env (Windows PowerShell: `Copy-Item .env.example .env`).
3. Run `npm run setup` once. It generates the local signing secret and prints unique passwords for the Super Admin and each new demo owner. Keep those passwords private. Existing owners are left alone.
4. Run `npm run build` then `npm start`. Open http://localhost:4000 in Chrome.

- http://tenant-a.localhost:4000/login — Alpine Studio
- http://tenant-b.localhost:4000/login — Orbit Works
- http://localhost:4000/register — apply for a company.
- http://localhost:4000/super-admin — use the Super Admin credentials from setup. Review the company, owner and address, then approve or reject the application. The list refreshes every ten seconds. The local Super Admin email defaults to platform@example.test.

For an existing MongoDB installation, keep your existing .env and run setup once to add the Super Admin credentials. Existing ready companies remain available. Ready records without an application state appear under Approved. Setup creates two pre-approved demo workspaces when missing. To reset a lost local platform password, remove SUPER_ADMIN_HASH from .env, rerun setup and restart the server. Never distribute .env.

Each demo uses owner@example.test. Sign in on the company subdomain. Owners can invite admins or members, change their roles, disable or enable employees and rename the company. Admins can invite, disable and enable members only. Both can maintain projects and tasks. Invite links work once for 24 hours. Share them privately with the intended employee. Employees set their own credentials and sign in. Members see directly assigned projects, assigned tasks and their associated projects and can change only the status of their own tasks.

## Update an existing Company Chat installation
Stop the running Node server. Extract this release separately. From the extracted directory containing update-main.mjs run `node update-main.mjs "C:\path\to\existing\TenantOS"` with your original project directory. The updater checks recognized versions, backs up files and replaces the app code and dist in that directory. It leaves .env and MongoDB alone. If a file differs, compare and merge your local edits before rebuilding. Restart in the original directory using `docker compose up -d` and `npm start`. Hard refresh both browsers.

## Assigning an existing project

1. Sign in as an owner or admin. Open Projects and click Assign members on the project card.
2. Under Assign project to members, select the relevant names. Check each email address to distinguish accounts with similar names. Select all members includes current active members only.
3. Save changes. The project card shows directly assigned members and task assignees separately. A member sees the project even when no tasks are assigned to them. To show a task, assign that task separately.
4. To revoke access, remove the direct assignment and reassign any remaining tasks held by that member in that project. A member with an assigned task retains access to the parent project.

Earlier versions did not store project membership. Existing tasks continue to grant their assignees access. For other existing projects, explicitly select the desired members once. Descriptions such as “all” do not grant permissions.

## Try the live features

1. Open **Group chat** in the sidebar. Sign in from another browser profile with a second account from the same company. Send with Enter or the Send button. Shift+Enter inserts a line break. The General room is shared by the owner, admins and members in that company. Everyone in the company, including new members, can read saved history. Do not post secrets. Messages are plain text with a 2,000 character limit. Older messages load in batches of 50. The server takes the author from the signed-in account and stores each message in that company's MongoDB database. The New marker is tracked in the browser. Notifications over the live connection carry no message text.
2. Create a project, add tasks with due dates, then assign them. The notification bell includes deadlines and recent changes. Owners and admins see other team activity. Members see their own tasks and direct project updates. Read markers are local to each browser. Press Ctrl+K or Cmd+K to find tasks, projects and, for managers, employees. Search uses the permitted workspace records.
3. In Analytics, export a CSV with completion rates, open tasks and overdue counts. The report uses current assignments. A dash means there is no assigned work. Owners can open Billing and admins can open Usage to inspect enabled accounts, tenant database data size and authenticated API calls for the last seven active UTC days. The counts include dashboard background requests. The usage view refreshes every 15 seconds. The directory and shared assets are outside the database size total.
4. In Billing, the owner can request Free, Pro or Enterprise. In Super Admin → Plan requests, approve or reject the request. These are internal plans with 5, 50 and unlimited projects respectively. Downgrades retain existing work. New projects pause at the cap. This release has no payment processor, card collection or invoices. Project admission is serialized within a single server process.
5. In Super Admin → Companies → Approved, expand the plan to switch Calendar, Analytics or Kanban on or off per company. These flags control views. Shared task data remains available subject to the user's role. Platform actions are recorded under Audit log. Company managers can search their own tenant's event log. The platform view shows up to 250 recent entries. Company logs load 200 at a time.
6. Owners can update the company logo, name, dark primary colour, light accent and font under Settings. Saving reloads open dashboards. Save unsent work first. The uploaded logo is public on that company's sign-in page.
7. Use the eye button to inspect the password. New passwords require confirmation. Sign-in checks credentials on submission. Under Settings (or Security for the platform), enter your password and request a QR code. Scan with a TOTP authenticator, save the manual key in a private password manager and verify a six-digit code within ten minutes. Enabling or disabling signs out all sessions for that account. Use a fresh code after setup. Keep phone and server clocks synchronized. There is no self-service recovery if you lose both the device and manual key. Keep JWT_SECRET stable and backed up. The authenticator encryption key is derived from it. Plan key migration before rotating it.

## Updating a previous installation

Back up the database and keep your current .env in the project folder. Run npm ci, npm run setup, npm run build and npm start. Leave the original .env intact. Existing company passwords continue to work. The new default for companies without a plan is Free.

The sidebar no longer offers account pairing, and the pairing routes have been removed. Any old link records are left untouched and ignored. The main company directory still supports ordinary subdomain sign-in. All workspace permissions continue to be checked by the backend.

## Verification

After building, run `npx playwright install chromium` and `npm test`. The test uses port 4198 and a temporary MongoDB 7.0.24 process, independent of the development database. Set CHROME_PATH and MONGOMS_SYSTEM_BINARY to existing executables if needed. First runs may require downloads. See evidence for results and screenshots. Cross-host probes intentionally replay signed session cookies with an explicit Host header. Tests cover selected routes and do not establish complete security.

## Architecture and deployment

Point the apex and wildcard DNS records to the same reverse proxy. Configure HTTPS for both, preserve the original Host, forward all paths to Express and set BASE_DOMAIN to the bare domain and NODE_ENV to production. Use a persistent random JWT_SECRET. No DNS or cloud changes are included.

The tenantos_directory database maps a validated slug to a unique MongoDB URI and public brand fields. Each tenant pool has up to eight connections plus driver monitoring. Pool handles remain cached until restart. The server checks the signed tenant ID against the resolved directory ID before looking up membership. Public brand responses omit URIs. React Router and the brand provider use one bundle and local SVG assets. Edit primary, accent, headline and logo (ridge or orbit) in the directory to customize a tenant. Refresh to apply.

This is a local demonstration configuration. Use a protected directory, dedicated least-privilege database users per tenant and secret management before production. Local provisioning shares one MongoDB server credential and stores connection strings in the directory. Restrict public registration before deployment. For larger installations add pool eviction and provisioning rollback. Old PostgreSQL data is not migrated. 

## Live dashboard

Open the same tenant in two tabs. Click Reset comparison in one. Create a project and an Active task in the other, then mark the task Done in Kanban. Watch the first tab update. The cards link to Projects, filtered Tasks or Analytics. The bell lists unfinished work due today or earlier according to your local date.

Each tab compares against its first authenticated workspace response until reset or reload. Count changes are relative to the starting count. A zero baseline shows a new count instead of an undefined percentage. Completion is the rounded share of tasks marked Done, and pp measures the difference between displayed rates in percentage points. Active excludes To do. Green and red indicate direction, not performance. The dashboard shows the first five open items sorted by deadline, four latest projects and four recent events. Use View all to open the searchable Audit log. MongoDB stores events from this edition onward. Logging is best effort, not a transactional audit trail.

Authenticated server-sent events notify only connections belonging to the changed tenant. Workspace changes trigger an authorized refresh. Chat changes trigger a chat refresh when the room is open. Keep event streaming unbuffered at the proxy. Push works within a single Node process. Other processes and out-of-band changes rely on the 30-second reconciliation or tab focus. Use shared pub/sub for immediate updates across multiple servers. The screenshots use temporary test records. Setup leaves your projects and tasks empty.

## Company dashboard

Open the main address without a subdomain. Select Register a company, enter the organization and owner details, and choose a theme. The workspace address is suggested from the name and can be edited. Submission reserves the address and stores the application with a password hash in the directory. The status page automatically checks every ten seconds and includes a Check status button. Approval provisions the company database and owner. Rejection clears the pending password hash and leaves the address reserved. No email notifications are sent. An optional logo (PNG, JPEG or WebP, up to 2 MB and 16 megapixels) can be previewed, replaced or removed before submission. Upload a static image you want visible publicly on the company sign-in page. The server saves an optimized WebP in the company directory and serves it on the matching subdomain. Without an upload, the selected theme provides a logo. Both approved and existing companies go to the company login page. Use the registered email and password to open the dashboard. An existing valid session can reopen the dashboard directly.

The main page stores up to eight company names and subdomains in this browser only. Click the cross to forget a shortcut without deleting the company. On another device, enter only the subdomain in Open a workspace. A new workspace starts empty. For the seeded demos enter tenant-a or tenant-b.

## Design and testing notes

The React forms adapt the two-column shadcn/ui Login 02 layout (https://ui.shadcn.com/blocks/login). The portal, review, billing and audit pages adapt ideas from https://aistudio.google.com/templates/saas-admin-dashboard. The workspace borrows navigation and layout patterns from https://shadcn-admin.netlify.app/ and https://makerkit.dev/prisma. All views use this project’s React frontend and Express APIs. This package does not contain the commercial MakerKit starter. The cover photo is served locally from https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1600&q=85. Inter Variable is bundled through Fontsource.

The contrast log includes light and dark checks for visible text, form fields and placeholders over opaque solid backgrounds. The number after each view and theme counts the sampled text items. Empty brackets indicate no samples below 4.5 to 1. Images, gradients and translucent surfaces are excluded from the automatic check. The additional Tasks, Kanban and Calendar lines show the minimum contrast ratio for selected labels. These checks cover Chromium and sample data. They are not a full accessibility certification. Calendar tests use the Asia/Kolkata timezone. On narrow screens, scroll within the calendar to see the full week. The workflow is a local implementation. Use a managed identity provider and MFA for platform access before public use. A crash during approval can leave a record in Provisioning and requires operator reconciliation before retry.
