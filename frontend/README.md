# Krikkbuzz Live — Frontend

Responsive real-time cricket live-score frontend built with React, Vite, Tailwind CSS, React Router, Lucide React, Fetch API, and native WebSockets.

## Environment Variables

Copy `.env.example` to `.env` and update the backend URLs if needed:

```env
VITE_API_URL=http://localhost:5000
VITE_WS_URL=ws://localhost:5000/ws
```

## Run Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Folder Structure

```
src/
├── components/   # Navbar, ScoreCard, RecentDeliveries, CommentaryFeed, LiveChatPanel, Skeletons, EmptyState, ProtectedRoute
├── context/      # AuthContext (JWT), ThemeContext (dark/light), ToastContext
├── hooks/        # useMatchSocket (live snapshot, replay dedup, cycle resets, WS reconnect)
├── pages/        # LiveMatchPage, PredictionsPage, LeaderboardPage, AiAssistantPage, AdminDashboardPage, LoginPage, SignupPage
├── services/     # api.js (Fetch wrapper w/ Bearer token), websocket.js (native WebSocket w/ backoff)
└── utils/        # constants.js, formatters.js (delivery legality, overs, run rates)
```
