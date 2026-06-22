# AlgoPilot AI - Local Development Setup

Complete guide to run AlgoPilot AI locally for development.

---

## Prerequisites

- Node.js 18+ (https://nodejs.org)
- PostgreSQL 14+ installed locally OR use Neon (cloud)
- Redis (optional for development, but recommended)
- Git

---

## Option 1: Full Local Setup (PostgreSQL + Redis)

### 1.1 Install PostgreSQL

**macOS (Homebrew):**
```bash
brew install postgresql
brew services start postgresql
```

**Windows:**
- Download from https://www.postgresql.org/download/windows/
- Run installer, set password

**Linux (Ubuntu):**
```bash
sudo apt-get install postgresql postgresql-contrib
sudo service postgresql start
```

### 1.2 Create Database

```bash
createdb algopilot
```

Or using psql:
```bash
psql -U postgres
CREATE DATABASE algopilot;
\q
```

### 1.3 Install Redis

**macOS:**
```bash
brew install redis
brew services start redis
```

**Windows:**
- WSL2 recommended: https://docs.microsoft.com/en-us/windows/wsl/
- Or Docker: `docker run -d -p 6379:6379 redis`

**Linux:**
```bash
sudo apt-get install redis-server
sudo service redis-server start
```

---

## Option 2: Cloud Databases (Easier for Development)

Use Neon (PostgreSQL) and Upstash (Redis) free tiers instead:

1. Neon: https://console.neon.tech (5 free projects)
2. Upstash: https://upstash.com (free tier available)

---

## Backend Setup

### 1. Clone and navigate

```bash
git clone <your-repo>
cd algopilot/backend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

**Option A: Local databases**
```
DATABASE_URL=postgresql://postgres:password@localhost:5432/algopilot
REDIS_URL=redis://localhost:6379
```

**Option B: Cloud databases**
```
DATABASE_URL=postgresql://user:pass@host/dbname?sslmode=require
REDIS_URL=redis://default:pass@host:port
```

Always add:
```
NODE_ENV=development
PORT=5000
JWT_SECRET=dev-secret-key-change-in-production
GEMINI_API_KEY=your-gemini-api-key
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-secret
FRONTEND_URL=http://localhost:5173
```

### 4. Setup database

```bash
# Generate Prisma client
npx prisma generate

# Push schema (creates tables)
npx prisma db push

# (Optional) Open Prisma Studio to view data
npx prisma studio
```

### 5. Start backend

```bash
npm run dev
```

You should see:
```
AlgoPilot API running on port 5000 [development]
PostgreSQL connected
```

---

## Frontend Setup

### 1. Navigate to frontend

```bash
cd ../frontend
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:
```
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

### 4. Start frontend

```bash
npm run dev
```

You should see:
```
VITE v6.0.5  ready in 234 ms

➜  Local:   http://localhost:5173/
```

---

## Complete Development Workflow

### Terminal 1 - Backend
```bash
cd algopilot/backend
npm run dev
```

### Terminal 2 - Frontend
```bash
cd algopilot/frontend
npm run dev
```

### Terminal 3 - Database (optional, Prisma Studio)
```bash
cd algopilot/backend
npx prisma studio
```

### Browser
Open http://localhost:5173

---

## Testing the App

### 1. Sign Up

- Go to Register page
- Create an account
- You should be redirected to Settings

### 2. Link Profiles

- Go to Settings
- Enter a LeetCode username (e.g., `sindresorhus`)
- Enter a Codeforces handle (e.g., `tourist`)
- Click "Save profiles"
- Click "Sync now"

### 3. View Dashboard

- Go to Dashboard
- Should see your stats loaded
- Click "Generate Roadmap"
- Try "Ask AI Coach"

### 4. Check Database

Open http://localhost:5555 (Prisma Studio) to see:
- Your user data
- Synced stats
- Generated roadmaps

---

## Common Issues

### "Database connection refused"

**Solution:**
- Check PostgreSQL is running: `psql -U postgres`
- Verify DATABASE_URL in .env
- For local DB: `brew services start postgresql`

### "Redis connection timeout"

**Solution:**
- Redis is optional for development
- Comment out Redis usage if having issues
- Or start Redis: `redis-server` or `brew services start redis`

### "Port 5000 already in use"

**Solution:**
```bash
# Find process using port 5000
lsof -i :5000

# Kill it
kill -9 <PID>

# Or use different port
PORT=5001 npm run dev
```

### "Cannot find module '@prisma/client'"

**Solution:**
```bash
npm install
npx prisma generate
```

### "Google sign-in not working"

**Solution:**
- Check GOOGLE_CLIENT_ID is set
- Verify localhost:5173 is in Google Console OAuth URIs
- Try incognito mode to clear cookies

### "API calls failing (CORS error)"

**Solution:**
- Check VITE_API_URL matches backend URL
- Verify FRONTEND_URL in backend matches frontend URL
- Check browser console for specific error

---

## Useful Commands

**Backend:**
```bash
npm run dev              # Start with auto-reload
npx prisma generate     # Regenerate client
npx prisma db push      # Apply schema changes
npx prisma studio       # View database GUI
npm run db:migrate      # Create migration
```

**Frontend:**
```bash
npm run dev              # Start dev server
npm run build           # Build for production
npm run preview         # Preview production build
npm run lint            # Check for errors
```

---

## Database Debugging

### View all users
```bash
psql -U postgres -d algopilot -c "SELECT * FROM users;"
```

### View profiles
```bash
psql -U postgres -d algopilot -c "SELECT * FROM coding_profiles;"
```

### Clear all data (careful!)
```bash
psql -U postgres -d algopilot -c "
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
"
npx prisma db push
```

---

## Performance During Development

- Hot reload is enabled (changes auto-apply)
- Database queries logged in development (check terminal)
- React DevTools recommended: https://react-devtools-tutorial.vercel.app/
- Redux DevTools for state debugging

---

## Next Steps

1. Create feature branches: `git checkout -b feature/my-feature`
2. Make changes and test locally
3. Commit: `git add . && git commit -m "Add my feature"`
4. Push: `git push origin feature/my-feature`
5. Create PR on GitHub

---

## IDE Setup (VS Code)

**Recommended Extensions:**
- ES7+ React/Redux/React-Native snippets
- Prisma
- Tailwind CSS IntelliSense
- Thunder Client (for API testing)
- Git Graph

**Launch Configuration (`.vscode/launch.json`):**
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Backend",
      "program": "${workspaceFolder}/backend/src/index.js",
      "restart": true,
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

Press F5 to debug backend.

---

## Got Stuck?

1. Check logs in both terminals
2. Check `.env` file values
3. Clear node_modules: `rm -rf node_modules && npm install`
4. Restart both backend and frontend servers
5. Check database is running
6. Check all ports are free

Good luck! 🚀
