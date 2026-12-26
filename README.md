
# 🏏 Krikkbuzz Live

A real-time cricket match centre with live scores, ball-by-ball
commentary, fan predictions, leaderboards, moderated fan chat,
and an AI-powered cricket assistant.

Built by **Keesari Uday Reddy** for the Full Stack Developer Build
challenge, December 2026.

## Live Demo

- Frontend: https://krikkbuzz-live.vercel.app
- Backend: https://krikkbuzz-live-singapore.onrender.com
- Health API: https://krikkbuzz-live-singapore.onrender.com/api/health
- Demo match: https://krikkbuzz-live-singapore.onrender.com/api/matches/demo

The application uses a real hosted backend and a simulated cricket
match. It does not use an external live cricket data provider.

## Features

- JWT-based authentication and server-enforced fan/admin roles.
- Automatic cricket simulator with a three-second interval.
- Live scoreboard with legal-ball counting and run rates.
- Sequenced ball-by-ball WebSocket updates.
- Reconnection and ordered replay of missed deliveries.
- Over predictions with locking and duplicate prevention.
- Prediction scoring using a 10/3/0 points system.
- Live leaderboard.
- Real-time fan chat with rate limiting and moderation.
- Gemini-powered commentary and match questions.
- Asynchronous AI commentary generation.
- Data-grounded innings summaries.
- Voice input and speech synthesis.
- Four, six and wicket animations.
- Responsive mobile interface and dark/light themes.
- Loading, empty and error states.

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, Tailwind CSS |
| Routing | React Router |
| Icons | Lucide React |
| Animations | Canvas Confetti |
| Backend | Node.js 22, Express |
| Database | MongoDB Atlas, Mongoose |
| Realtime | Native WebSockets, ws |
| Authentication | JWT, bcryptjs |
| AI | Google Gemini |
| Security | Helmet, CORS, Express Rate Limit |
| Frontend hosting | Vercel |
| Backend hosting | Render Singapore |
| Database region | AWS Mumbai |

## Local Installation

### Prerequisites

- Node.js 22
- npm
- Git
- MongoDB replica set or MongoDB Atlas account
- Google Gemini API key

### Clone the repository

```bash
git clone https://github.com/uday-reddy1634/krikkbuzz-live.git
cd krikkbuzz-live
```

### Backend setup

```bash
cd backend
npm ci
cp .env.example .env
```

Configure the backend environment variables.

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
NODE_ENV=development
CLIENT_URL=http://localhost:5173
AI_COMMENTARY_DAILY_LIMIT=30
AI_SUMMARY_DAILY_LIMIT=10
```

Start the backend:

```bash
npm run dev
```

The backend runs at http://localhost:5000.

Use a separate development database when testing locally.
Do not run multiple simulators against the production demo match.

### Frontend setup

Open another terminal.

```bash
cd frontend
npm ci
cp .env.example .env
```

Configure the frontend:

```env
VITE_API_URL=http://localhost:5000
VITE_WS_URL=ws://localhost:5000/ws
```

Start the frontend:

```bash
npm run dev
```

Open http://localhost:5173.

### Production build

```bash
cd frontend
npm run build
```

## Reviewer Test Login

The following is a disposable fan account intended for evaluation.

Email: reviewer@example.com

Password: KrikkbuzzDemo@2026

Visitors can also create their own fan accounts.

Administrator privileges are not available through public signup.
Administrator credentials are not published in the repository.

## Required API Contract

Base path: `/api`

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | /health | Health check |
| POST | /auth/signup | Register a fan |
| POST | /auth/login | Authenticate |
| GET | /matches | List matches |
| GET | /matches/:id | Match snapshot |
| GET | /matches/:id/balls?since=0 | Fetch sequenced deliveries |
| POST | /matches/:id/predictions | Submit prediction |
| GET | /matches/:id/leaderboard | Match leaderboard |
| POST | /matches/:id/chat | Submit fan chat message |
| POST | /matches/:id/ask | Ask a match question |
| POST | /matches/:id/simulate | Admin-only simulation |

Protected operations require:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### WebSocket

```text
/ws?matchId=demo&since=0
```

The ball message contains a top-level message type and sequence,
with additional ball details in the data property.

Illustrative message:

```json
{
  "type": "ball",
  "seq": 101,
  "data": {
    "matchId": "demo",
    "seq": 101,
    "runs": 4,
    "wicket": false
  }
}
```

The client uses its last received sequence to recover missed balls.

## Mandatory Requirements

| Requirement | Implementation |
| --- | --- |
| M1 | Authentication and role enforcement |
| M2 | Sequenced persistent deliveries and scoreboard |
| M3 | WebSocket fan-out and ordered replay |
| M4 | Predictions, locking, scoring and leaderboard |
| M5 | Moderated real-time fan chat and rate limiting |
| M6 | Asynchronous AI commentary and grounded Q&A |
| M7 | Responsive UI and application states |

Additional implemented features include innings summaries,
voice interaction and cricket event animations.

## Testing and Performance

The following results were observed during development and
production verification on December 26, 2026.

### Local tests

| Test | Result |
| --- | --- |
| API contract checks | 12/12 passed |
| WebSocket connections | 50/50 |
| Verified live receptions | 250/250 |
| Maximum local arrival spread | 20 ms |
| Maximum estimated local delivery delay | 220 ms |
| Missed balls recovered | 5/5 |
| Frontend production build | Passed |
| Backend npm audit at time of testing | 0 vulnerabilities |

### Final production WebSocket test

| Metric | Result |
| --- | --- |
| Concurrent WebSocket clients | 50 |
| Measured shared deliveries | 5 |
| Verified receptions | 250/250 |
| Maximum arrival spread | 17 ms |
| Maximum estimated delivery latency | 723 ms |
| Sequence errors | 0 |
| Test result | PASS |

### Production performance optimization

| Stage | Maximum estimated latency |
| --- | --- |
| Render Oregon | 2677 ms |
| Render Singapore | 1024 ms |
| Singapore with prediction optimization | 723 ms |

Earlier production tests exceeded the one-second threshold.
After region migration and database-operation optimization,
the final five-ball test passed.

### Production reconnection test

- Disconnection duration: 15 seconds
- Missed deliveries: 5
- Recovered deliveries: 5
- Recovery order: correct
- Sequence gaps: none
- Feed continuation: successful
- Result: PASS

These are finite test observations, not guaranteed performance
under every network condition or production workload.

Estimated latency depends on synchronized server and client clocks.
## Running Automated Tests

From the backend directory:

```bash
node --test tests/prediction.test.js
```

Run API contract checks against a development backend:

```bash
node tests/contract.js
```

Run against the deployed backend:

```bash
TEST_API_URL=https://krikkbuzz-live-singapore.onrender.com node tests/contract.js
```

Contract checks create disposable test accounts, predictions and
chat messages. Use a development database where possible.
AI-related checks depend on provider availability and quota.
## Security

- Passwords are hashed using bcrypt.
- JWT tokens are used for authentication.
- User roles are enforced by the server.
- Public signup creates fan accounts only.
- API requests are validated.
- Sensitive backend variables are stored in environment settings.
- MongoDB access is restricted using an IP access list.
- CORS and WebSocket origin validation restrict browser origins.
- Real credentials are excluded from Git.

The repository contains placeholder environment templates,
not production credentials.

## AI Usage Log

AI development tools were used during the project for:

- Architecture planning and implementation guidance.
- Reviewing and improving JavaScript and React code.
- Debugging authentication and MongoDB connectivity.
- Designing WebSocket replay and API contract tests.
- Improving responsive layouts and animations.
- Implementing grounded Gemini commentary and summaries.
- Diagnosing production latency.
- Optimizing prediction database operations.
- Deployment guidance and technical documentation.

The developer configured, integrated and manually tested the
application and is responsible for understanding the submitted code.

At runtime, Gemini is used for cricket commentary, match-related
questions, moderation and innings summaries. Server-calculated
statistics are provided to the AI to reduce hallucinations.

## Hosting and Known Limitations

- Render Free can sleep after inactivity and may require a cold start.
- The simulator pauses whenever its hosting process stops or sleeps.
- Continuous 24/7 operation is not guaranteed on the free tier.
- AI generation depends on provider availability and configured quotas.
- Standard factual commentary and summaries are used as fallbacks.
- Player-level statistics are unavailable when the simulator has
  not recorded them.
- The WebSocket hub currently uses one backend instance.
- Redis-based multi-instance broadcasting is not implemented.
- Persistent storage is subject to MongoDB Atlas free-tier limits.

## Future Improvements

- Always-on hosting.
- Redis pub/sub for horizontal WebSocket scaling.
- Distributed simulator leadership.
- Player-level cricket statistics.
- Improved offline scorecard support.
- Push notifications.
- Larger distributed load tests and monitoring.

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the architecture,
data model, replay mechanism and scaling trade-offs.

## Developer

**Keesari Uday Reddy**

GitHub: https://github.com/uday-reddy1634