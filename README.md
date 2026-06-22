# AlgoPilot AI 🚀

> An AI-powered competitive programming coach that analyzes LeetCode and Codeforces profiles, tracks user growth, identifies weaknesses, recommends problems, generates personalized roadmaps, and acts as an AI mentor.

## Tech Stack

**Frontend:** React 18 · Vite · Tailwind CSS · TanStack Query · Recharts · React Router  
**Backend:** Node.js · Express.js · Prisma ORM · PostgreSQL  
**Cache:** Redis (Upstash)  
**AI:** Google Gemini 1.5 Flash  
**Auth:** JWT · Google OAuth  
**Deploy:** Vercel (frontend) · Railway (backend) · Neon PostgreSQL · Upstash Redis

---

## Project Structure

```
algopilot/
├── frontend/          # React + Vite app
└── backend/           # Express API
    └── src/
        ├── controllers/
        ├── routes/
        ├── services/
        ├── middlewares/
        ├── prisma/        # Schema
        ├── ai/            # Gemini integration
        ├── analytics/
        ├── config/        # DB, Redis, env
        └── utils/
```

---

## Quick Start

### 1. Clone & install

```bash
# Backend
cd backend
npm install
cp .env.example .env   # Fill in your values

# Generate Prisma client & push schema
npx prisma generate
npx prisma db push

# Frontend
cd ../frontend
npm install
cp .env.example .env.local
```

### 2. Environment variables

**Backend `.env`:**
```
DATABASE_URL=postgresql://...
REDIS_URL=redis://...
JWT_SECRET=your-secret-key
GEMINI_API_KEY=your-gemini-key
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-secret
FRONTEND_URL=http://localhost:5173
```

**Frontend `.env.local`:**
```
VITE_API_URL=http://localhost:5000/api
VITE_GOOGLE_CLIENT_ID=your-google-client-id
```

### 3. Run

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm run dev
```

Open http://localhost:5173

---

## Core Features

| Feature | Description |
|---|---|
| **Profile Analytics** | LeetCode & Codeforces stats, charts, topic distribution |
| **Weakness Detection** | AI-computed weak/strong topics from submission history |
| **AI Roadmaps** | 30-day, 60-day, Placement, and Competitive roadmaps via Gemini |
| **Problem Recommendations** | Personalized problem picks based on weak areas |
| **AI Coach Chat** | Chat with a personalized AI mentor |
| **Contest Analysis** | Performance trends, rating history, AI insights |
| **Progress Tracking** | Historical snapshots, rating trends, activity charts |

---

## Database Schema

- `users` — Authentication & profile
- `coding_profiles` — LeetCode/CF stats, topic distributions
- `profile_snapshots` — Historical stat snapshots
- `contest_history` — Contest performance records
- `roadmaps` — Generated AI roadmaps
- `recommendations` — Problem recommendations
- `chat_sessions` + `chat_messages` — AI coach conversations

---

## API Endpoints

### Auth
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/google
GET  /api/auth/me
```

### Profile
```
GET    /api/profile
PUT    /api/profile
POST   /api/profile/sync
GET    /api/profile/dashboard
GET    /api/profile/contests
```

### AI
```
POST   /api/ai/roadmaps
GET    /api/ai/roadmaps
GET    /api/ai/roadmaps/:id
GET    /api/ai/recommendations
PATCH  /api/ai/recommendations/:id
GET    /api/ai/contest-analysis
POST   /api/ai/chat/sessions
GET    /api/ai/chat/sessions
GET    /api/ai/chat/sessions/:id
POST   /api/ai/chat/sessions/:id/messages
DELETE /api/ai/chat/sessions/:id
```

---

## Deployment

### Backend (Railway)
1. Push to GitHub
2. Connect repo on railway.app
3. Set all environment variables
4. Deploy — Railway auto-detects Node.js

### Frontend (Vercel)
1. Connect frontend folder to Vercel
2. Set `VITE_API_URL` to your Railway backend URL
3. Deploy

### Database (Neon)
1. Create project at neon.tech
2. Copy connection string to `DATABASE_URL`
3. Run `npx prisma db push`

### Redis (Upstash)
1. Create database at upstash.com
2. Copy Redis URL to `REDIS_URL`

---

## Architecture Notes

- **Caching strategy:** Profile data cached 30 min, dashboard 5 min, AI analysis 2h
- **Rate limiting:** 100 req/15min global, 20 req/min for AI endpoints
- **Profile sync:** Fetches LeetCode via GraphQL API, Codeforces via REST API
- **AI personalization:** Every AI call includes the user's full stats context
- **Snapshots:** Each sync creates a historical snapshot for trend analysis
