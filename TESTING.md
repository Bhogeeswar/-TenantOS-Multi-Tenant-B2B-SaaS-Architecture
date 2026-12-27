# TenantOS Testing Documentation

## Overview

This document describes the testing strategy, test cases, and quality assurance procedures for TenantOS.

---

## Testing Pyramid

```
        ╱╲
       ╱  ╲         E2E Tests (Manual)
      ╱────╲        - User workflows
     ╱      ╲       - Cross-browser
    ╱────────╲      - Integration scenarios
   ╱          ╲     
  ╱────────────╲    Integration Tests (test.js)
 ╱              ╲   - API endpoints
╱────────────────╲  - Database operations
 ════════════════   Unit Tests (Planned)
                    - Business logic
                    - Validation functions
```

---

## 1. API Integration Tests

**Location**: `test.js`

### Running Tests

```bash
# Start the backend server
npm run dev

# In another terminal, run tests
npm test
```

### Test Coverage

The current test suite (`test.js`) covers:

1. **Authentication**
   - Sign up new user with company
   - Log in existing user
   - Invalid credentials handling

2. **Workspace Management**
   - Load workspace data
   - Switch between companies

3. **Project Operations**
   - Create project
   - Update project
   - Delete project

4. **Task Operations**
   - Create task
   - Update task status
   - Assign task to member
   - Delete task

5. **Invitation Flow**
   - Generate invite token
   - Join via invite link
   - Expire invite after use

6. **Authorization**
   - Role-based permissions
   - Owner-only operations
   - Admin-level access

### Expected Results

```
✓ All API endpoints return correct status codes
✓ Database operations complete successfully
✓ Authentication tokens work correctly
✓ Tenant isolation maintained
✓ Permission checks enforced
```

---

## 2. Manual Testing Checklist

### Authentication Tests

#### Sign Up Flow
- [ ] Create account with valid email and password
- [ ] Error shown for invalid email format
- [ ] Error shown for password < 8 characters
- [ ] Error shown for duplicate email
- [ ] Session cookie created after signup
- [ ] User redirected to dashboard
- [ ] Company created for first user

#### Login Flow
- [ ] Login with correct credentials succeeds
- [ ] Error shown for incorrect password
- [ ] Error shown for non-existent email
- [ ] Session cookie created after login
- [ ] User redirected to dashboard
- [ ] Previous workspace loaded

#### Logout Flow
- [ ] Logout clears session cookie
- [ ] User redirected to login page
- [ ] Dashboard not accessible after logout

### Invitation Tests

#### Generate Invite
- [ ] Admin can generate invite link
- [ ] Member cannot generate invite (403 error)
- [ ] Link format: `/?invite=<64-char-hex-token>`
- [ ] Link works for 24 hours
- [ ] Multiple invites can be generated

#### Join via Invite
- [ ] Clicking invite link shows join form
- [ ] Existing user can join via invite
- [ ] New user can sign up via invite
- [ ] After join, user sees inviting company's workspace
- [ ] Invite cannot be reused
- [ ] Expired invite shows error

### Project Management

#### Create Project
- [ ] Owner can create project
- [ ] Admin can create project
- [ ] Member cannot create project
- [ ] Required fields: name
- [ ] Optional fields: description
- [ ] Project appears in Projects list
- [ ] Creator sees confirmation

#### Edit Project
- [ ] Owner can edit any project
- [ ] Admin can edit any project
- [ ] Member cannot edit projects
- [ ] Changes save immediately
- [ ] Name and description update

#### Delete Project
- [ ] Owner can delete projects
- [ ] Admin can delete projects
- [ ] Member cannot delete projects
- [ ] Confirmation modal shown
- [ ] Project removed from list
- [ ] Associated tasks deleted (cascade)

### Task Management

#### Create Task
- [ ] All members can create tasks
- [ ] Required fields: name, project
- [ ] Optional fields: assignee, due date, status
- [ ] Task appears in Tasks list
- [ ] Task linked to correct project

#### Edit Task
- [ ] All members can edit tasks
- [ ] Can change name, assignee, due date
- [ ] Can update status (Todo/Active/Done)
- [ ] Status badge updates
- [ ] Changes reflected in dashboard

#### Delete Task
- [ ] Owner can delete tasks
- [ ] Admin can delete tasks
- [ ] Member cannot delete tasks
- [ ] Task removed from list
- [ ] No orphaned data

### Member Management

#### Invite Member
- [ ] Generate invite link
- [ ] Copy link to clipboard
- [ ] New member joins successfully
- [ ] Default role is Member
- [ ] New member appears in Members list

#### Change Member Role
- [ ] Owner can change roles
- [ ] Admin cannot change roles
- [ ] Member cannot change roles
- [ ] Can set to Admin or Member
- [ ] Cannot change Owner role
- [ ] New permissions apply immediately

### Dashboard Tests

#### Statistics Display
- [ ] Total projects count correct
- [ ] Total tasks count correct
- [ ] Active tasks count correct
- [ ] Completed tasks count correct
- [ ] Recent tasks shown (max 6)
- [ ] Project progress cards shown

#### Filtering
- [ ] Filter tasks by project
- [ ] Filter tasks by status
- [ ] Search tasks by name
- [ ] Multiple filters work together
- [ ] "No results" message shown when appropriate

### Multi-Tenant Tests

#### Workspace Switching
- [ ] User joins multiple companies
- [ ] Workspace selector shows all companies
- [ ] Switching updates entire view
- [ ] Data isolated per workspace
- [ ] Correct permissions per workspace

#### Data Isolation
- [ ] Cannot see other companies' projects
- [ ] Cannot see other companies' tasks
- [ ] Cannot see other companies' members
- [ ] Cannot access other companies via API
- [ ] Invite links tenant-specific

### Settings Tests

#### Company Settings
- [ ] Owner can rename company
- [ ] Admin cannot rename company
- [ ] Member cannot rename company
- [ ] Changes save with confirmation
- [ ] New name shown immediately

---

## 3. Security Testing

### Authentication Security

- [ ] JWT tokens expire after 8 hours
- [ ] Expired tokens rejected with 401
- [ ] Invalid signatures rejected
- [ ] Tokens contain userId and tenantId
- [ ] HttpOnly flag prevents XSS access
- [ ] Secure flag set in production

### Authorization Security

- [ ] Membership required for all /api/* endpoints
- [ ] Cannot access another tenant's data
- [ ] Role checks enforced server-side
- [ ] Cannot bypass frontend restrictions via API
- [ ] Owner role cannot be assigned by others

### Input Validation

- [ ] SQL injection prevented (Prisma parameterization)
- [ ] XSS prevented (React escaping)
- [ ] CSRF mitigated (SameSite cookies + custom header)
- [ ] String length limits enforced
- [ ] Type validation on all inputs
- [ ] Email format validation

### Rate Limiting

- [ ] Login endpoint limited (30 req/min)
- [ ] Signup endpoint limited (30 req/min)
- [ ] Brute force attacks blocked
- [ ] Rate limit headers returned

### Session Security

- [ ] Cannot steal session via JavaScript
- [ ] Session cleared on logout
- [ ] No session fixation vulnerability
- [ ] Token cannot be reused across tenants

---

## 4. Performance Testing

### Response Time Benchmarks

| Endpoint | Expected | Acceptable | Slow |
|----------|----------|------------|------|
| GET /api/workspace | < 200ms | < 500ms | > 1s |
| POST /api/login | < 300ms | < 800ms | > 2s |
| POST /api/projects | < 100ms | < 300ms | > 500ms |
| POST /api/tasks | < 100ms | < 300ms | > 500ms |

### Load Testing Checklist

- [ ] 10 concurrent users (comfortable)
- [ ] 50 concurrent users (acceptable)
- [ ] 100 concurrent users (target)
- [ ] Database connection pool sized appropriately
- [ ] No memory leaks over 1 hour
- [ ] Response times stable under load

### Database Performance

- [ ] Indexes on foreign keys
- [ ] Composite indexes for multi-column lookups
- [ ] Query execution < 50ms
- [ ] No N+1 query problems
- [ ] Connection pooling enabled

---

## 5. Compatibility Testing

### Browser Support

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | Latest | ✓ Primary |
| Firefox | Latest | ✓ Tested |
| Safari | Latest | ✓ Tested |
| Edge | Latest | ✓ Tested |
| Opera | Latest | Should work |
| IE 11 | - | Not supported |

### Device Testing

- [ ] Desktop (1920x1080)
- [ ] Laptop (1366x768)
- [ ] Tablet (768x1024)
- [ ] Mobile (375x667)
- [ ] Touch interactions work
- [ ] Responsive design functional

### Operating Systems

- [ ] Windows 10/11
- [ ] macOS (Monterey+)
- [ ] Linux (Ubuntu/Debian)
- [ ] iOS 15+
- [ ] Android 11+

---

## 6. Accessibility Testing

### WCAG 2.1 Level AA Checklist

#### Perceivable
- [ ] All images have alt text
- [ ] Color contrast ratio ≥ 4.5:1
- [ ] Text can be resized to 200%
- [ ] No information conveyed by color alone

#### Operable
- [ ] All functionality keyboard accessible
- [ ] Focus indicators visible
- [ ] No keyboard traps
- [ ] Skip navigation links

#### Understandable
- [ ] Labels for all form inputs
- [ ] Error messages clear and specific
- [ ] Consistent navigation
- [ ] Predictable page behavior

#### Robust
- [ ] Valid HTML structure
- [ ] Semantic elements used
- [ ] ARIA labels where needed
- [ ] Screen reader compatible

### Testing Tools

```bash
# Lighthouse accessibility audit
npx lighthouse https://your-app.com --only-categories=accessibility

# Check color contrast
# Use Chrome DevTools Accessibility Panel

# Screen reader testing
# Test with NVDA (Windows) or VoiceOver (Mac)
```

---

## 7. Error Handling Tests

### Expected Error Messages

| Scenario | Expected Message |
|----------|------------------|
| Invalid email format | "Check your email and password..." |
| Wrong password | "Incorrect email or password." |
| Duplicate email | "Email already registered. Sign in instead." |
| Expired invite | "Invite expired or already used." |
| Insufficient permissions | "Owner access required." / "Admin access required." |
| Missing fields | "Enter a valid value up to X characters." |
| Rate limit exceeded | "Try again in a minute." |

### Error Recovery

- [ ] User can retry after error
- [ ] Form data preserved after error
- [ ] Clear action to fix error
- [ ] No data corruption on error
- [ ] Logs capture error context

---

## 8. Data Integrity Tests

### Referential Integrity

- [ ] Deleting tenant deletes all related data
- [ ] Deleting project deletes all tasks
- [ ] Cannot assign task to non-member
- [ ] Cannot create task in another tenant's project
- [ ] Membership enforces tenant boundary

### Cascading Deletes

- [ ] Project deletion removes tasks
- [ ] Soft delete not currently implemented
- [ ] No orphaned records after deletion

### Transaction Tests

- [ ] Signup creates user + tenant + membership atomically
- [ ] Join via invite creates membership atomically
- [ ] Failure rolls back entire transaction
- [ ] No partial data on error

---

## 9. Regression Testing

### Before Each Release

1. Run automated test suite (`npm test`)
2. Complete manual testing checklist
3. Test on all supported browsers
4. Verify deployment process
5. Check database migrations
6. Review security checklist

### Smoke Tests (Critical Paths)

1. Sign up new user → Create project → Add task
2. Log in → View dashboard → Edit task status
3. Generate invite → Join workspace → Verify access
4. Switch workspace → Verify data isolation

---

## 10. Test Data Management

### Test Users

Create these accounts for testing:

| Role | Email | Purpose |
|------|-------|---------|
| Owner | owner@test.com | Full permissions |
| Admin | admin@test.com | Manager testing |
| Member | member@test.com | Limited access |

### Test Workspace

```
Company: Test Corp
Projects:
  - Website Redesign (5 tasks)
  - Mobile App (3 tasks)
  - Marketing Campaign (2 tasks)

Members:
  - Owner (you)
  - Admin (promoted member)
  - 2 Members
```

### Database Reset

```bash
# Local development
docker compose down -v
docker compose up -d --wait
npm run db

# Production (WARNING: destructive)
# Never run on production without backup!
```

---

## 11. Bug Tracking Template

```markdown
### Bug Report

**Title**: [Short description]

**Severity**: Critical / High / Medium / Low

**Steps to Reproduce**:
1. Go to...
2. Click on...
3. See error...

**Expected Result**:
[What should happen]

**Actual Result**:
[What actually happened]

**Environment**:
- Browser: Chrome 120
- OS: Windows 11
- URL: https://...
- User Role: Admin

**Screenshots**:
[If applicable]

**Console Errors**:
```
[Paste console output]
```

**Additional Context**:
[Any other relevant information]
```

---

## 12. Quality Metrics

### Code Coverage Target

- Unit Tests: > 80%
- Integration Tests: > 60%
- E2E Critical Paths: 100%

### Performance Target

- Lighthouse Score: > 90
- Time to Interactive: < 3s
- First Contentful Paint: < 1.5s
- Core Web Vitals: Pass

### Defect Density

- Critical Bugs: 0
- High Priority: < 2
- Medium Priority: < 5
- Low Priority: Backlog

---

## 13. Continuous Integration

### Recommended CI Pipeline

```yaml
# .github/workflows/test.yml
name: Test Suite

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:16
        env:
          POSTGRES_PASSWORD: testpass
        ports:
          - 5432:5432
    
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      
      - run: npm ci
      - run: npm run db
        env:
          DATABASE_URL: postgresql://postgres:testpass@localhost:5432/test
      
      - run: npm test
        env:
          DATABASE_URL: postgresql://postgres:testpass@localhost:5432/test
          JWT_SECRET: test-secret-min-32-characters-long
          PORT: 4000
```

---

## 14. User Acceptance Testing (UAT)

### UAT Checklist

Before submitting to Infotact Solutions:

- [ ] All features from assignment letter implemented
- [ ] No critical or high-priority bugs
- [ ] Documentation complete
- [ ] Deployment successful
- [ ] Performance acceptable
- [ ] Security reviewed
- [ ] Code clean and commented
- [ ] Git history clean (no secrets)

### Demo Script

**5-Minute Demo** (from assignment letter):

1. Create workspace "Demo Corp"
2. Create project "Website Launch"
3. Add task with assignee and due date
4. Generate invite link
5. Join as second user (private window)
6. As Member: Mark task completed
7. As Owner: Promote to Admin
8. As Admin: Create new project
9. Switch to different company
10. Verify data isolation

---

## Conclusion

This testing strategy ensures TenantOS meets professional quality standards for a production SaaS application. Regular testing prevents regressions and maintains user trust.

**Testing is not a phase—it's a continuous process.**

For questions about testing, contact the development team.
