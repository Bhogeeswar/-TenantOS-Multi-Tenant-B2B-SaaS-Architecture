# TenantOS Architecture Documentation

## Overview

TenantOS is a **Multi-Tenant B2B SaaS** application that enables multiple companies to manage projects and tasks within isolated workspaces. Each tenant (company) operates independently with its own data, users, and permissions.

## Architecture Pattern

**Pattern**: Shared Database, Discriminator Column (Row-Level Multi-Tenancy)

### Key Characteristics
- Single database instance shared across all tenants
- Tenant ID (`tenantId`) in every data model ensures isolation
- Composite primary keys combine `tenantId` with entity IDs
- Database-level relations enforce tenant boundaries

### Benefits
- Cost-effective for small to medium deployments
- Simple backup and maintenance
- Easy tenant onboarding
- Efficient resource utilization

### Trade-offs
- Requires careful query design to prevent data leakage
- All tenants share database performance characteristics
- Schema changes affect all tenants simultaneously

---

## System Components

### 1. Frontend Layer (React 19 + Vite)

**Technologies**:
- React 19.1.0 with modern hooks
- Vite 6.3.5 for fast builds and HMR
- Tailwind CSS 3.4 for responsive design
- Lucide React for icons

**Architecture**:
- Single-page application (SPA)
- Component-based UI
- Shared state management via React hooks
- Cookie-based authentication

**Key Files**:
- `src/main.jsx` - Main application component
- `src/style.css` - Tailwind styling
- `index.html` - Entry point
- `vite.config.js` - Build configuration

### 2. Backend Layer (Node.js + Express)

**Technologies**:
- Express 5.1.0 (async/await support)
- JWT for session management
- bcrypt for password hashing
- Rate limiting for auth endpoints

**Architecture**:
- RESTful API design
- Middleware-based request pipeline
- Cookie-based JWT authentication
- Role-based access control (RBAC)

**Key Files**:
- `server.js` - Express server and API routes
- Middleware chain:
  1. JSON parsing
  2. Cookie parsing
  3. Rate limiting (auth routes)
  4. Authentication verification
  5. Tenant membership validation
  6. Role-based authorization

### 3. Data Layer (PostgreSQL + Prisma)

**Technologies**:
- PostgreSQL 14+ (relational database)
- Prisma 6.19.0 (ORM and type-safe queries)

**Schema Design**:

```
┌─────────────────────────────────────────────────────────┐
│                     Multi-Tenant Schema                  │
└─────────────────────────────────────────────────────────┘

Tenants (Companies)
├── id (UUID, PK)
├── name (String)
└── Relations: memberships, invites, projects

Users (Global, shared across tenants)
├── id (UUID, PK)
├── name (String)
├── email (String, unique)
├── hash (String, bcrypt)
└── Relations: memberships

Memberships (Join table with roles)
├── tenantId + userId (Composite PK)
├── role (Owner | Admin | Member)
└── Relations: tenant, user, task assignments

Projects (Tenant-scoped)
├── tenantId + id (Composite PK)
├── name, description
├── created (DateTime)
└── Relations: tenant, tasks

Tasks (Tenant-scoped)
├── tenantId + id (Composite PK)
├── projectId, assigneeId (Foreign keys)
├── name, due, status (Todo|Active|Done)
├── created (DateTime)
└── Relations: project, assignee (membership)

Invites (Temporary join tokens)
├── digest (SHA-256 hash, PK)
├── tenantId (FK)
└── expires (DateTime, 24 hours)
```

**Data Isolation Strategy**:
1. Every query includes `tenantId` filter
2. Composite relations enforce tenant boundaries
3. Prisma's type system prevents cross-tenant queries
4. JWT contains active `tenantId`

---

## Security Architecture

### Authentication Flow

```
1. User → POST /api/signup or /api/login
2. Server validates credentials
3. Server creates JWT with { userId, tenantId }
4. JWT stored in HttpOnly cookie (8-hour expiry)
5. Browser includes cookie in subsequent requests
6. Server verifies JWT signature
7. Server validates membership
8. Request proceeds with tenant context
```

### Authorization Layers

**Layer 1: Authentication Middleware**
- Verifies JWT signature and expiry
- Extracts userId and tenantId
- Returns 401 if invalid

**Layer 2: Membership Validation**
- Confirms user belongs to tenant
- Loads membership record
- Returns 403 if not a member

**Layer 3: Role-Based Access Control**
- `owner()` - Owner-only actions
- `manager()` - Owner and Admin actions
- Default - All authenticated members

### Permission Matrix

| Action | Owner | Admin | Member |
|--------|-------|-------|--------|
| View dashboard, projects, tasks | ✓ | ✓ | ✓ |
| Create/edit tasks | ✓ | ✓ | ✓ |
| Create/edit/delete projects | ✓ | ✓ | ✗ |
| Invite members | ✓ | ✓ | ✗ |
| Delete tasks | ✓ | ✓ | ✗ |
| Assign roles (Admin/Member) | ✓ | ✗ | ✗ |
| Rename company | ✓ | ✗ | ✗ |

### Security Features

1. **Password Security**
   - bcrypt with cost factor 12
   - Minimum 8 characters, maximum 72 bytes
   - Salted and hashed, never stored plain

2. **JWT Security**
   - HS256 algorithm (HMAC with SHA-256)
   - Secret key minimum 32 characters
   - HttpOnly cookies (XSS protection)
   - SameSite=lax (CSRF mitigation)
   - 8-hour expiration
   - Secure flag in production

3. **Rate Limiting**
   - Auth endpoints: 30 requests/minute
   - Prevents brute force attacks

4. **Input Validation**
   - Email format validation
   - String length limits
   - JSON size limit (16KB)
   - Type checking for all inputs

5. **Request Security**
   - Custom header requirement (X-TenantOS)
   - CSRF protection via SameSite cookies
   - Cache-Control: no-store on API responses

---

## API Design

### Authentication Endpoints

**POST /api/signup**
- Creates user and tenant (or joins via invite)
- Returns JWT cookie
- Rate limited

**POST /api/login**
- Validates credentials
- Returns JWT cookie
- Rate limited

**POST /api/logout**
- Clears session cookie

### Workspace Endpoints

**GET /api/workspace**
- Returns complete workspace state
- Includes: companies, members, projects, tasks
- Filtered by active tenantId

**POST /api/switch**
- Changes active tenant for multi-tenant users
- Issues new JWT with different tenantId

### Resource Endpoints (CRUD)

**Pattern**: `/api/{resource}s`

- **POST** `/api/projects` - Create project
- **PUT** `/api/projects/:id` - Update project
- **DELETE** `/api/projects/:id` - Delete project

- **POST** `/api/tasks` - Create task
- **PUT** `/api/tasks/:id` - Update task
- **DELETE** `/api/tasks/:id` - Delete task

**POST /api/invites**
- Generates 24-hour invite token
- Returns shareable link

**PATCH /api/company**
- Updates tenant name (Owner only)

**PATCH /api/members/:id**
- Updates member role (Owner only)

### Error Response Format

```json
{
  "error": "Human-readable message"
}
```

HTTP Status Codes:
- 400 - Invalid input
- 401 - Authentication required
- 403 - Insufficient permissions
- 404 - Resource not found
- 409 - Conflict (duplicate)
- 500 - Server error

---

## Deployment Architecture

### Local Development

```
┌─────────────┐
│   Browser   │ http://localhost:5173
└──────┬──────┘
       │
       ▼
┌─────────────┐
│    Vite     │ Dev server + HMR
│   :5173     │ Proxies /api → :4000
└──────┬──────┘
       │
       ▼
┌─────────────┐
│   Express   │ API + Static files
│   :4000     │ --watch mode
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ PostgreSQL  │ Docker container
│   :5434     │ Volume: tenantos_pgdata
└─────────────┘
```

### Production Deployment

**Recommended Stack**:
- **Frontend**: Vercel (global CDN)
- **Backend**: Render (Node.js web service)
- **Database**: Neon (serverless Postgres)

```
┌────────────────────────────────────────────┐
│              Internet Users                 │
└────────────┬───────────────────────────────┘
             │
             ▼
     ┌───────────────┐
     │    Vercel     │ Static files + SPA
     │   (Global)    │ Rewrites /api → Render
     └───────┬───────┘
             │
             ▼
     ┌───────────────┐
     │    Render     │ Express API
     │  (us-west)    │ NODE_ENV=production
     └───────┬───────┘
             │
             ▼
     ┌───────────────┐
     │     Neon      │ PostgreSQL
     │  (us-west)    │ Serverless
     └───────────────┘
```

### Environment Variables

**Development**:
```bash
DATABASE_URL=postgresql://postgres:localpass@127.0.0.1:5434/tenantos
JWT_SECRET=<32+ character random string>
PORT=4000
```

**Production** (additional):
```bash
NODE_ENV=production
DATABASE_URL=<Neon connection string with SSL>
JWT_SECRET=<different 32+ character random string>
PORT=<provided by host>
```

---

## Scaling Considerations

### Current Limits (Internship Version)
- Full workspace loaded in one request
- No pagination
- No real-time updates
- Single region deployment

### Production Enhancements

**Short Term** (100-1000 users):
1. Add pagination for large task/project lists
2. Implement search indexing
3. Add connection pooling (Prisma)
4. Enable Prisma query logging

**Medium Term** (1000-10000 users):
1. Add Redis caching layer
2. Implement WebSocket for real-time updates
3. Add full-text search (Postgres)
4. Optimize database indexes
5. Add read replicas

**Long Term** (10000+ users):
1. Consider database-per-tenant for large customers
2. Implement sharding strategy
3. Add separate analytics database
4. Add CDN for static assets
5. Add background job processing (Bull/Redis)

---

## Testing Strategy

### Current Implementation
- `test.js` - HTTP API integration tests
- Manual testing workflows

### Recommended Additions
1. **Unit Tests** - Jest for business logic
2. **Integration Tests** - Supertest for API
3. **E2E Tests** - Playwright for user flows
4. **Load Tests** - k6 for performance

---

## Monitoring & Observability

### Recommended Stack
1. **Logging**: Winston + LogTail
2. **Error Tracking**: Sentry
3. **Performance**: New Relic or Datadog
4. **Uptime**: UptimeRobot
5. **Analytics**: PostHog

---

## Backup & Recovery

### Database Backups
- Neon: Automatic daily backups (7-day retention)
- Manual: `pg_dump` scheduled via cron

### Disaster Recovery Plan
1. Database backup restoration
2. Environment variables from secure vault
3. Redeploy from git repository
4. Verify data integrity
5. Update DNS if needed

---

## Compliance & Privacy

### Data Residency
- Configure database region per requirements
- Document data location in privacy policy

### GDPR Compliance (if EU users)
- Add user data export
- Add account deletion
- Update privacy policy
- Add cookie consent

### SOC 2 / ISO 27001 (for enterprise)
- Add audit logging
- Implement access controls
- Document security policies
- Regular penetration testing

---

## Future Enhancements

### Planned Features
1. File attachments for tasks
2. Task comments and activity log
3. Email notifications
4. Calendar view for due dates
5. Time tracking
6. Reports and analytics
7. Custom fields
8. Webhooks and API integrations
9. Mobile applications
10. Two-factor authentication

### Technical Improvements
1. GraphQL API option
2. Server-sent events for real-time updates
3. Progressive Web App (PWA)
4. Dark mode
5. Internationalization (i18n)
6. Advanced search
7. Export to PDF/Excel

---

## Conclusion

TenantOS demonstrates a production-ready multi-tenant SaaS architecture suitable for small to medium B2B applications. The row-level tenant isolation strategy provides strong data boundaries while maintaining operational simplicity.

For questions or suggestions, contact the development team.

**Project**: Infotact Solutions Web Development Internship  
**Duration**: December 10, 2026 - January 10, 2027  
**Developed by**: Bhogeeswar Munagala
