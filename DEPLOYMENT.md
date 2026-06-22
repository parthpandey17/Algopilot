# AlgoPilot AI - Deployment Guide

Complete step-by-step guide to deploy AlgoPilot AI to production.

## Prerequisites

- GitHub account
- Vercel account (free)
- Railway account (free tier available)
- Neon PostgreSQL account (free tier)
- Upstash Redis account (free tier)
- Google OAuth credentials
- Gemini API key

---

## Step 1: Setup External Services

### 1.1 PostgreSQL (Neon)

1. Go to https://console.neon.tech
2. Sign up / Log in
3. Create a new project
4. Copy your connection string:
   ```
   postgresql://user:password@host/dbname?sslmode=require
   ```
5. Save this as `DATABASE_URL`

### 1.2 Redis (Upstash)

1. Go to https://upstash.com
2. Sign up / Log in
3. Create a new Redis database
4. Copy the connection URL:
   ```
   redis://default:password@host:port
   ```
5. Save this as `REDIS_URL`

### 1.3 Google OAuth

1. Go to https://console.cloud.google.com
2. Create a new project
3. Enable Google+ API
4. Create OAuth 2.0 credentials (Web Application)
5. Add authorized redirect URIs:
   - `http://localhost:5173` (dev)
   - `https://your-frontend-domain.vercel.app` (prod)
6. Copy Client ID and Secret

### 1.4 Gemini API

1. Go to https://aistudio.google.com/apikey
2. Create an API key
3. Copy the key as `GEMINI_API_KEY`

---

## Step 2: Deploy Backend (Railway)

### Option A: Using Railway Dashboard

1. Push your code to GitHub (both backend and frontend)

2. Go to https://railway.app
3. Sign up with GitHub
4. Click "New Project" → "Deploy from GitHub repo"
5. Select your repository
6. Select the `backend` directory as the root
7. Railway will auto-detect Node.js

### Configure Environment Variables in Railway

Click "Variables" and add:

```
DATABASE_URL=postgresql://...    # From Neon
REDIS_URL=redis://...             # From Upstash
JWT_SECRET=generate-strong-random-string
GEMINI_API_KEY=your-gemini-key
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-secret
FRONTEND_URL=https://your-frontend-domain.vercel.app
NODE_ENV=production
PORT=5000
```

### Deploy

Click "Deploy" button. Railway will:
- Install dependencies
- Run `npm start`
- Expose a public URL (e.g., `https://algopilot-backend.up.railway.app`)

### Run Migrations

After deployment, click "Shell" and run:
```bash
npx prisma db push
```

---

## Step 3: Deploy Frontend (Vercel)

### Step-by-step

1. Go to https://vercel.com
2. Sign up with GitHub
3. Click "New Project" → "Import Git Repository"
4. Select your repository
5. Select `frontend` as the root directory
6. Framework: Vite (should auto-detect)

### Configure Environment Variables

Under "Environment Variables", add:

```
VITE_API_URL=https://algopilot-backend.up.railway.app/api
VITE_GOOGLE_CLIENT_ID=your-client-id
```

### Deploy

Click "Deploy". Vercel will:
- Run `npm run build`
- Deploy to a public URL (e.g., `https://algopilot.vercel.app`)

---

## Step 4: Update Configuration

### Update Google OAuth Redirect URI

Go back to Google Cloud Console and add:
```
https://your-frontend-domain.vercel.app/callback
```

### Update Backend FRONTEND_URL

In Railway dashboard, update `FRONTEND_URL` to your Vercel URL:
```
FRONTEND_URL=https://algopilot.vercel.app
```

---

## Step 5: Test Deployment

1. Open your Vercel URL
2. Sign up with email
3. Go to Settings and link your LeetCode/Codeforces
4. Click "Sync" to verify API connection
5. Generate a roadmap to test AI

---

## Monitoring

### Railway

- Go to "Deployments" to see logs
- Click a deployment to see detailed logs
- Errors will appear in red

### Vercel

- Go to "Deployments" to see build logs
- Click a deployment for details
- Real-time logs available in console

---

## Troubleshooting

### "Database connection failed"

- Verify `DATABASE_URL` is correct
- Check Neon firewall settings
- Ensure `npx prisma db push` was run

### "Redis connection failed"

- Verify `REDIS_URL` is correct
- Check Upstash connection
- Redis is optional; app works without it (caching disabled)

### "Google sign in not working"

- Verify `GOOGLE_CLIENT_ID` is correct
- Add your Vercel domain to OAuth redirect URIs
- Clear browser cookies and try again

### "API calls failing from frontend"

- Check `VITE_API_URL` matches your Railway backend
- Verify CORS is enabled (it is in the code)
- Check browser console for specific errors

### "AI features returning errors"

- Verify `GEMINI_API_KEY` is correct
- Check API quota at https://aistudio.google.com
- Ensure API key has appropriate permissions

---

## Performance Tips

- Enable Vercel analytics to monitor frontend performance
- Check Railway resource usage; upgrade if needed
- Use Redis caching effectively (already configured)
- Monitor Neon query performance

---

## Cost Estimates (Monthly)

| Service | Free Tier | Notes |
|---|---|---|
| Vercel | 100GB bandwidth | Sufficient for most users |
| Railway | $5 credit + pay-as-you-go | ~$10-30/month for small app |
| Neon PostgreSQL | 3GB storage, 100h compute | Free tier good for MVP |
| Upstash Redis | 10GB bandwidth | Free tier sufficient |
| Gemini API | 60 reqs/min free | Paid tier: $0.075 / 1M tokens |

**Total estimated cost: $0-20/month** (well under free tier limits)

---

## Post-Deployment

1. **Monitor logs** regularly
2. **Update dependencies** monthly
3. **Track API usage** to avoid surprises
4. **Set up alerts** for errors
5. **Regular backups** of Neon database

---

## Getting Help

- Check Railway docs: https://docs.railway.app
- Check Vercel docs: https://vercel.com/docs
- Check Neon docs: https://neon.tech/docs
- Repository issues: GitHub
