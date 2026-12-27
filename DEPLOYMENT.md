# TenantOS Deployment Guide

This guide covers production deployment of TenantOS to Vercel (frontend) and Render (backend) with Neon PostgreSQL.

---

## Prerequisites

- [ ] GitHub account with TenantOS repository
- [ ] Vercel account (free tier works)
- [ ] Render account (free tier works)
- [ ] Neon account (free tier works)
- [ ] Domain name (optional, recommended for production)

---

## Part 1: Database Setup (Neon)

### Step 1: Create Neon Project

1. Go to [console.neon.tech](https://console.neon.tech)
2. Click **New Project**
3. Configure:
   - **Name**: `tenantos-production`
   - **Region**: Choose closest to your backend (e.g., US West)
   - **Postgres Version**: 16
4. Click **Create Project**

### Step 2: Get Connection String

1. In your Neon project dashboard, click **Connection Details**
2. Copy the **Connection String** (it looks like):
   ```
   postgresql://user:pass@ep-xxx-xxx.us-west-2.aws.neon.tech/neondb?sslmode=require
   ```
3. **Important**: Save this securely - you'll need it in the next steps

### Step 3: Apply Database Schema

**Option A: Using Local Machine**

1. Create a temporary `.env.production` file:
   ```bash
   DATABASE_URL="<your-neon-connection-string>"
   ```

2. Run schema migration:
   ```bash
   npm ci
   npm run db
   ```

3. Verify success (should show "Database synchronized")

4. **Delete `.env.production`** (don't commit this file)

**Option B: Using Render Shell (after backend setup)**

We'll do this in Part 3 after deploying the backend.

---

## Part 2: Backend Setup (Render)

### Step 1: Create Web Service

1. Go to [dashboard.render.com](https://dashboard.render.com)
2. Click **New** → **Web Service**
3. Connect your GitHub repository
4. Configure:
   - **Name**: `tenantos-api` (or your preference)
   - **Region**: Same as your database (e.g., Oregon US-West)
   - **Branch**: `main`
   - **Root Directory**: Leave blank
   - **Runtime**: `Node`
   - **Build Command**: `npm ci`
   - **Start Command**: `npm start`
   - **Plan**: Free (or Starter for production)

### Step 2: Configure Environment Variables

In the **Environment** section, add:

| Key | Value |
|-----|-------|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | `<your-neon-connection-string>` |
| `JWT_SECRET` | `<generate-random-string-min-32-chars>` |

**Generate JWT_SECRET**:
```bash
# Option 1: Using Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Option 2: Using OpenSSL
openssl rand -hex 32

# Option 3: Using PowerShell
-join ((48..57) + (65..90) + (97..122) | Get-Random -Count 32 | % {[char]$_})
```

### Step 3: Deploy

1. Click **Create Web Service**
2. Wait for build to complete (3-5 minutes)
3. Note your backend URL: `https://tenantos-api.onrender.com`

### Step 4: Run Database Migration (if not done in Part 1)

1. In Render dashboard, go to your service
2. Click **Shell** tab
3. Run:
   ```bash
   npm run db
   ```
4. Verify success

### Step 5: Test Backend

```bash
# Test health (should return error asking you to sign in)
curl https://tenantos-api.onrender.com/api/workspace

# Should return: {"error":"Please sign in."}
```

---

## Part 3: Frontend Setup (Vercel)

### Step 1: Prepare Vercel Configuration

Create `vercel.json` in your repository root:

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://tenantos-api.onrender.com/api/:path*"
    }
  ]
}
```

**Replace** `tenantos-api` with your actual Render service name.

Commit and push:
```bash
git add vercel.json
git commit -m "Add Vercel configuration"
git push origin main
```

### Step 2: Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new)
2. Import your GitHub repository
3. Configure:
   - **Framework Preset**: Vite
   - **Root Directory**: `./` (or leave blank)
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm ci --include=dev`

### Step 3: Deploy

1. Click **Deploy**
2. Wait for build (2-3 minutes)
3. Note your frontend URL: `https://tenantos-xxx.vercel.app`

### Step 4: Configure Custom Domain (Optional)

1. In Vercel project settings → **Domains**
2. Add your domain (e.g., `app.yourcompany.com`)
3. Configure DNS records as instructed:
   - **A Record**: Point to Vercel IP
   - **CNAME**: Point to `cname.vercel-dns.com`
4. Wait for DNS propagation (5-60 minutes)

---

## Part 4: Verification & Testing

### Step 1: Test Complete Flow

1. Open your Vercel URL (or custom domain)
2. **Sign Up**:
   - Create new account
   - Verify redirect works
   - Check browser cookies (should see `session` cookie)
3. **Create Project**:
   - Add test project "Website Launch"
   - Add description
4. **Create Task**:
   - Add task "Design homepage"
   - Set due date
   - Assign to yourself
5. **Invite Member**:
   - Generate invite link
   - Open in private/incognito window
   - Sign up with different email
   - Verify member can see workspace
6. **Test Permissions**:
   - As Member: Try to create project (should fail)
   - As Owner: Promote member to Admin
   - As Admin: Create project (should work)
7. **Test Logout**:
   - Sign out
   - Verify redirect to login
   - Sign back in

### Step 2: Check Logs

**Backend Logs (Render)**:
1. Go to Render dashboard → Your service
2. Click **Logs** tab
3. Look for errors or warnings

**Frontend Logs (Vercel)**:
1. Go to Vercel dashboard → Your project
2. Click **Deployments** → Latest
3. Check **Build Logs** and **Function Logs**

### Step 3: Monitor Performance

**Backend (Render)**:
- Check response times in logs
- Monitor memory usage (should be < 100MB)
- Watch for errors

**Frontend (Vercel)**:
- Check Lighthouse score (target: 90+)
- Verify HTTPS works
- Test on mobile devices

---

## Part 5: Security Checklist

- [ ] JWT_SECRET is random and 32+ characters
- [ ] JWT_SECRET in Render is different from local development
- [ ] DATABASE_URL contains `?sslmode=require`
- [ ] `.env` and `.env.production` are in `.gitignore`
- [ ] HTTPS is enabled on both frontend and backend
- [ ] No sensitive data in git history
- [ ] Neon database has connection pooling enabled
- [ ] Render service uses HTTPS for API calls
- [ ] Session cookies are HttpOnly and Secure

---

## Part 6: Maintenance

### Database Backups

**Neon Automatic Backups**:
- Daily backups retained for 7 days (free tier)
- 30 days on paid plans

**Manual Backup**:
```bash
# From your local machine
pg_dump "<neon-connection-string>" > backup-$(date +%Y%m%d).sql
```

### Monitoring

**Set Up Uptime Monitoring**:
1. Create account on [UptimeRobot](https://uptimerobot.com)
2. Add monitor for your Vercel URL
3. Add monitor for Render API health check
4. Configure email alerts

**Add Error Tracking** (Recommended):
1. Create [Sentry](https://sentry.io) account
2. Add Sentry SDK to frontend and backend
3. Configure error alerts

### Updates

**Update Dependencies**:
```bash
# Check for updates
npm outdated

# Update to latest compatible versions
npm update

# Test locally
npm run local

# Commit and push
git add package.json package-lock.json
git commit -m "Update dependencies"
git push origin main
```

**Database Schema Changes**:
1. Update `prisma/schema.prisma`
2. Test locally: `npm run db`
3. Verify data integrity
4. Create backup of production database
5. Apply to production:
   ```bash
   # In Render shell
   npm run db
   ```
6. Verify application works

---

## Troubleshooting

### Issue: "Please sign in" on every request

**Cause**: Cookie not being set or not sent

**Solutions**:
1. Check `NODE_ENV=production` in Render
2. Verify HTTPS is enabled
3. Check browser console for cookie warnings
4. Verify `secure: true` only set in production

### Issue: 401 Unauthorized after login

**Cause**: JWT_SECRET mismatch

**Solutions**:
1. Verify JWT_SECRET is set in Render
2. Check it matches the one used to create tokens
3. Try logging out and back in
4. Clear browser cookies

### Issue: 500 Server Error

**Cause**: Database connection failure

**Solutions**:
1. Check DATABASE_URL in Render environment
2. Verify `?sslmode=require` is present
3. Test connection from Render shell:
   ```bash
   node -e "require('@prisma/client').PrismaClient().user.count().then(console.log)"
   ```
4. Check Neon database is active

### Issue: Cannot connect to database

**Cause**: Neon connection limit or IP restriction

**Solutions**:
1. Check Neon dashboard for connection count
2. Enable connection pooling in Neon
3. Add Render IP to allowlist (if configured)

### Issue: Slow first request (Render)

**Cause**: Free tier cold starts

**Solutions**:
1. Expected on free tier (30-60s delay)
2. Upgrade to Starter plan for always-on
3. Use cron-job.org to ping every 10 minutes

---

## Cost Estimates

### Free Tier (Development/Testing)
- **Vercel**: Free (personal projects)
- **Render**: Free (sleeps after 15min inactivity)
- **Neon**: Free (1 project, 3GB storage)
- **Total**: $0/month

### Production (Small Team)
- **Vercel**: Free or Pro $20/month
- **Render**: Starter $7/month (always-on)
- **Neon**: Pro $19/month (auto-scaling)
- **Total**: ~$26-46/month

### Production (Growing Company)
- **Vercel**: Pro $20/month
- **Render**: Standard $25/month
- **Neon**: Scale $69/month
- **Monitoring**: Sentry $26/month
- **Total**: ~$140/month

---

## Support

### Render Support
- Docs: https://render.com/docs
- Community: https://community.render.com

### Vercel Support
- Docs: https://vercel.com/docs
- Discord: https://vercel.com/discord

### Neon Support
- Docs: https://neon.tech/docs
- Discord: https://discord.gg/neon

---

## Next Steps

After successful deployment:

1. **Configure Domain**: Point your custom domain to Vercel
2. **Set Up Monitoring**: Add UptimeRobot and Sentry
3. **Enable Backups**: Schedule regular database dumps
4. **Document Credentials**: Store in password manager
5. **Add Team Members**: Invite your team to the platform
6. **Performance Testing**: Use Lighthouse and WebPageTest
7. **Security Audit**: Run OWASP ZAP or similar
8. **Legal Pages**: Add Privacy Policy and Terms of Service

---

**Deployment Complete!** 🚀

Your TenantOS application is now live and ready for users.

Remember to monitor logs, check uptime, and backup your database regularly.
