# AlgoPilot AI - API Documentation

Complete REST API reference for AlgoPilot AI backend.

**Base URL:** `https://your-backend-url/api` (or `http://localhost:5000/api` locally)

**Authentication:** All endpoints except auth require JWT token in header:
```
Authorization: Bearer <token>
```

---

## Authentication Endpoints

### Register

```http
POST /auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePassword123"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "name": "John Doe",
      "email": "john@example.com",
      "avatar": null,
      "role": "user"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Errors:**
- 409: Email already exists
- 422: Validation error

---

### Login

```http
POST /auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "SecurePassword123"
}
```

**Response (200):** Same as register

**Errors:**
- 401: Invalid credentials

---

### Google Login

```http
POST /auth/google
Content-Type: application/json

{
  "idToken": "google-id-token-from-frontend"
}
```

**Response (200):** Same as register

**Errors:**
- 401: Invalid token

---

### Get Current User

```http
GET /auth/me
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "email": "john@example.com",
    "name": "John Doe",
    "avatar": null,
    "role": "user",
    "codingProfile": { ... }
  }
}
```

---

## Profile Endpoints

### Get Profile

```http
GET /profile
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "leetcodeUsername": "sindresorhus",
    "codeforcesUsername": "tourist",
    "lcTotalSolved": 450,
    "lcEasySolved": 150,
    "lcMediumSolved": 200,
    "lcHardSolved": 100,
    "lcContestRating": 2150.5,
    "cfRating": 3000,
    "cfMaxRating": 3150,
    "cfRank": "International Master",
    "topicDistribution": {
      "dynamic programming": 45,
      "graphs": 38,
      "trees": 32
    },
    "weakTopics": [
      { "topic": "segment tree", "count": 0, "reason": "Not practiced" }
    ],
    "strongTopics": [
      { "topic": "dynamic programming", "count": 45, "percentage": 15 }
    ],
    "lastSyncedAt": "2025-01-20T10:30:00Z"
  }
}
```

---

### Update Profile (Usernames)

```http
PUT /profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "leetcodeUsername": "new_username",
  "codeforcesUsername": "new_handle"
}
```

**Response (200):** Updated profile object

**Errors:**
- 422: Invalid username format

---

### Sync Profile

Fetches latest stats from LeetCode and Codeforces APIs.

```http
POST /profile/sync
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": { ...updated profile... },
  "message": "Profile synced successfully"
}
```

**Errors:**
- 400: No linked profiles
- 500: LeetCode/Codeforces API error

---

### Get Dashboard Stats

Returns combined profile stats, charts, and recent contests.

```http
GET /profile/dashboard
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "profile": { ...profile object... },
    "progressChart": [
      {
        "date": "2025-01-20T10:30:00Z",
        "easy": 150,
        "medium": 200,
        "hard": 100,
        "total": 450
      }
    ],
    "recentContests": [
      {
        "id": "uuid",
        "platform": "codeforces",
        "contestName": "Codeforces Round #900",
        "rank": 150,
        "ratingChange": 75,
        "newRating": 3000,
        "contestDate": "2025-01-19T15:00:00Z"
      }
    ],
    "weakTopics": [...],
    "strongTopics": [...],
    "cfRatingHistory": [...],
    "lcRatingHistory": [...],
    "topicDistribution": {...}
  }
}
```

---

### Get Contest History

```http
GET /profile/contests?platform=codeforces
Authorization: Bearer <token>
```

**Query Parameters:**
- `platform` (optional): `"leetcode"` or `"codeforces"` or omit for all

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "platform": "codeforces",
      "contestName": "Codeforces Round #900",
      "contestId": "1898",
      "rank": 150,
      "ratingChange": 75,
      "newRating": 3000,
      "problemsSolved": 4,
      "totalProblems": 6,
      "contestDate": "2025-01-19T15:00:00Z"
    }
  ]
}
```

---

## AI Endpoints

### Create Roadmap

```http
POST /ai/roadmaps
Authorization: Bearer <token>
Content-Type: application/json

{
  "type": "30day"
}
```

**Valid types:**
- `30day` — 30-day intensive plan
- `60day` — 60-day comprehensive plan
- `placement` — Placement interview prep
- `competitive` — Competitive programming goals

**Response (201):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "type": "30day",
    "title": "30-Day Intensive Plan",
    "description": "Fast-track your skills...",
    "content": {
      "title": "30-Day Intensive Plan",
      "description": "...",
      "totalWeeks": 4,
      "weeks": [
        {
          "week": 1,
          "theme": "Foundation & Arrays",
          "goals": ["Master arrays", "Two-pointer technique"],
          "topics": [
            {
              "name": "Arrays & Strings",
              "resources": ["LeetCode tag", "GeeksforGeeks"],
              "problems": [
                {
                  "name": "Two Sum",
                  "platform": "leetcode",
                  "difficulty": "easy",
                  "url": "https://..."
                }
              ],
              "estimatedHours": 8
            }
          ],
          "milestone": "Solve 10 array problems"
        }
      ],
      "tips": ["Practice daily", "Focus on patterns"],
      "expectedOutcome": "Strong foundation in arrays"
    },
    "progress": 0,
    "isActive": true,
    "createdAt": "2025-01-20T10:30:00Z",
    "updatedAt": "2025-01-20T10:30:00Z"
  }
}
```

**Errors:**
- 400: No linked profiles to personalize
- 500: Gemini API error

---

### Get Roadmaps

```http
GET /ai/roadmaps
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    { ...roadmap object... },
    { ...roadmap object... }
  ]
}
```

---

### Get Single Roadmap

```http
GET /ai/roadmaps/:id
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": { ...roadmap object... }
}
```

**Errors:**
- 404: Roadmap not found

---

### Update Roadmap Progress

```http
PATCH /ai/roadmaps/:id/progress
Authorization: Bearer <token>
Content-Type: application/json

{
  "progress": 50
}
```

**Response (200):**
```json
{
  "success": true,
  "data": { ...updated roadmap... }
}
```

---

### Get Recommendations

```http
GET /ai/recommendations
Authorization: Bearer <token>
```

Returns 10 personalized problem recommendations. If user has fewer than 5, generates new ones.

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "platform": "leetcode",
      "problemId": "2",
      "problemName": "Add Two Numbers",
      "problemUrl": "https://leetcode.com/problems/add-two-numbers/",
      "difficulty": "medium",
      "topic": "linked-list",
      "reason": "You struggle with linked lists. This is a classic problem.",
      "priority": 8,
      "isSolved": false,
      "isSkipped": false,
      "createdAt": "2025-01-20T10:30:00Z",
      "updatedAt": "2025-01-20T10:30:00Z"
    }
  ]
}
```

**Errors:**
- 400: No linked profiles

---

### Mark Recommendation

```http
PATCH /ai/recommendations/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "action": "solved"
}
```

**Valid actions:**
- `"solved"` — Mark as completed
- `"skip"` — Skip this recommendation

**Response (200):**
```json
{
  "success": true,
  "message": "Marked as solved"
}
```

---

### Analyze Contests

AI analysis of recent contest performance.

```http
GET /ai/contest-analysis
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "overallTrend": "improving",
    "averageRatingChange": 45,
    "strongPoints": [
      "Consistent problem-solving ability",
      "Good time management"
    ],
    "weakPoints": [
      "Implementation speed",
      "Mathematical problems"
    ],
    "mistakePatterns": [
      "Off-by-one errors",
      "Integer overflow"
    ],
    "suggestions": [
      "Practice more mathematical problems",
      "Improve coding speed"
    ],
    "nextContestGoal": "Reach 3100 rating",
    "timeManagementTips": [
      "Spend first 10 mins analyzing problems",
      "Skip hard problems if stuck"
    ]
  }
}
```

**Cached for 2 hours**

---

## Chat Endpoints

### Get Chat Sessions

```http
GET /ai/chat/sessions
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "title": "How do I reach 1500?",
      "isActive": true,
      "createdAt": "2025-01-20T10:30:00Z",
      "updatedAt": "2025-01-20T10:45:00Z"
    }
  ]
}
```

---

### Create Chat Session

```http
POST /ai/chat/sessions
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Placement Preparation"
}
```

**Response (201):**
```json
{
  "success": true,
  "data": { ...session object... }
}
```

---

### Get Chat Messages

```http
GET /ai/chat/sessions/:sessionId
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "userId": "uuid",
    "title": "How do I reach 1500?",
    "isActive": true,
    "messages": [
      {
        "id": "uuid",
        "sessionId": "uuid",
        "role": "user",
        "content": "How can I reach 1500 on Codeforces?",
        "createdAt": "2025-01-20T10:30:00Z"
      },
      {
        "id": "uuid",
        "sessionId": "uuid",
        "role": "assistant",
        "content": "Based on your profile, here are the steps...",
        "createdAt": "2025-01-20T10:31:00Z"
      }
    ],
    "createdAt": "2025-01-20T10:30:00Z",
    "updatedAt": "2025-01-20T10:31:00Z"
  }
}
```

**Errors:**
- 404: Session not found

---

### Send Message

```http
POST /ai/chat/sessions/:sessionId/messages
Authorization: Bearer <token>
Content-Type: application/json

{
  "message": "How should I prepare for interviews?"
}
```

**Response (200):**
```json
{
  "success": true,
  "data": {
    "userMessage": "How should I prepare for interviews?",
    "assistantMessage": {
      "id": "uuid",
      "sessionId": "uuid",
      "role": "assistant",
      "content": "Based on your stats, I recommend...",
      "createdAt": "2025-01-20T10:32:00Z"
    }
  }
}
```

**Errors:**
- 404: Session not found
- 500: Gemini API error

---

### Delete Chat Session

```http
DELETE /ai/chat/sessions/:sessionId
Authorization: Bearer <token>
```

**Response (200):**
```json
{
  "success": true,
  "message": "Session deleted"
}
```

---

## Error Handling

All errors follow this format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message"
  }
}
```

**Common error codes:**

| Code | Status | Meaning |
|---|---|---|
| `UNAUTHORIZED` | 401 | Missing or invalid token |
| `TOKEN_EXPIRED` | 401 | JWT token expired |
| `FORBIDDEN` | 403 | Not allowed to access |
| `NOT_FOUND` | 404 | Resource doesn't exist |
| `CONFLICT` | 409 | Duplicate email, etc |
| `VALIDATION_ERROR` | 422 | Invalid input |
| `RATE_LIMIT` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Server error |

---

## Rate Limiting

- **Global:** 100 requests per 15 minutes
- **AI endpoints:** 20 requests per minute

Response header: `RateLimit-Remaining: 95`

---

## Testing Endpoints

### Using cURL

```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John","email":"john@test.com","password":"pass123"}'

# Login
TOKEN=$(curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@test.com","password":"pass123"}' \
  | jq -r '.data.token')

# Get profile
curl -X GET http://localhost:5000/api/profile \
  -H "Authorization: Bearer $TOKEN"
```

### Using Thunder Client (VS Code)

1. Install Thunder Client extension
2. Create new request collection
3. Copy endpoints and test

---

## Webhooks (Not Yet Implemented)

Future versions will support webhooks for:
- Profile sync completed
- Roadmap generated
- Contest results updated

---

Last updated: January 2025
API Version: 1.0
