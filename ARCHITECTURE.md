
# Krikkbuzz Live — Architecture

## 1. System Overview

Krikkbuzz Live is a real-time full-stack cricket match centre
built using React, Express, MongoDB, WebSockets and Gemini AI.

The system uses a server-side cricket simulator as its
authoritative event source.

## 2. Architecture Diagram

```mermaid
flowchart TD
    U[Fans and Administrators] --> F[React Frontend - Vercel]

    F -->|HTTPS REST API| A[Express Backend - Render Singapore]
    F <-->|Secure WebSocket| W[WebSocket Hub]

    A --> AU[Authentication and Roles]
    A --> P[Prediction Service]
    A --> C[Chat Service]
    A --> Q[AI Match Assistant]

    S[Three-second Simulator] --> T[MongoDB Transaction]
    T --> DB[(MongoDB Atlas - Mumbai)]
    T -->|Committed Ball| W

    T -->|Background Task| AI[AI Commentary Worker]
    AI --> G[Gemini API]
    AI --> DB
    AI --> W

    AU --> DB
    P --> DB
    C --> DB
    C --> W
    Q --> DB
    Q --> G
    W -->|Ordered Replay| DB
```

## 3. Frontend Architecture

The React application provides:

- Live match dashboard.
- Scorecard and recent deliveries.
- Ball-by-ball commentary.
- Predictions and leaderboard.
- Fan chat.
- AI assistant.
- Authentication.
- Responsive layouts and themes.

The frontend uses REST APIs to obtain initial data and WebSockets
to receive ongoing updates.

The WebSocket hook manages connection status, last received
sequence, reconnect behavior and application state.

Vite environment variables configure the public backend and
WebSocket URLs.

Vercel rewrites unmatched client-side routes to index.html,
allowing React Router to handle direct navigation and refresh.

## 4. Backend Architecture

The Express backend is organized into routes, models,
middleware and services.

Important responsibilities:

- Authentication and authorization.
- Request validation.
- Match simulation.
- Database persistence.
- Prediction locking and scoring.
- WebSocket broadcasting and replay.
- Chat moderation and rate limiting.
- AI commentary and match assistance.

The backend is deployed to Render Singapore, while the database
is hosted in AWS Mumbai through MongoDB Atlas.

The Singapore region was selected to reduce database and client
network latency compared with the original Oregon deployment.

## 5. Data Model

### User

| Field | Purpose |
| --- | --- |
| name | Display name |
| email | Account identity |
| password | Hashed password |
| role | fan or admin |
| createdAt | Account creation time |

### Match

| Field | Purpose |
| --- | --- |
| matchId | Public match identifier |
| team1, team2 | Participating teams |
| matchCycle | Repeated demo match cycle |
| innings | Current innings |
| battingTeam | Current batting side |
| bowlingTeam | Current bowling side |
| runs | Current innings runs |
| wickets | Current wickets |
| balls | Legal deliveries |
| totalOvers | Scheduled overs |
| target | Chase target |
| lastSeq | Latest committed delivery sequence |
| status | Match status |
| result | Match outcome |

### Ball

| Field | Purpose |
| --- | --- |
| matchId | Associated match |
| matchCycle | Associated match cycle |
| seq | Monotonic delivery sequence |
| innings | Innings identifier |
| over, ball | Delivery position |
| runs | Runs recorded |
| wicket | Wicket indicator |
| extra | Wide, no-ball or none |
| isLegal | Legal delivery indicator |
| totalRuns | Score after delivery |
| totalWickets | Wickets after delivery |
| commentary | Standard factual commentary |
| aiCommentary | AI-generated commentary when available |
| inningsSummary | Summary information when available |

A unique compound index prevents duplicate match sequence values.

### Prediction

| Field | Purpose |
| --- | --- |
| userId | Predicting fan |
| matchId | Associated match |
| matchCycle | Match cycle |
| innings | Predicted innings |
| over | Predicted over |
| prediction | Runs bucket |
| actualRuns | Final over runs |
| points | Earned points |
| status | Pending, locked, evaluated or cancelled |

A compound unique index prevents a user from predicting the
same match cycle, innings and over more than once.

### ChatMessage

| Field | Purpose |
| --- | --- |
| matchId | Associated match |
| userId | Message author |
| username | Display name |
| message | Chat text |
| isDeleted | Moderation state |
| createdAt | Message timestamp |

## 6. Ball Simulation

The backend schedules a simulated delivery every three seconds.

Each simulation calculates runs, wickets and extra deliveries.
Only legal deliveries increase the legal-ball counter.

The simulator tracks innings transitions and chase completion.
After a match completes, it starts another match cycle.

The delivery sequence remains increasing across cycles.

The simulator prevents overlapping simulation operations within
its backend process.

## 7. Transaction Consistency

MongoDB transactions protect related match updates.

The simulation transaction:

1. Reads the current match.
2. Generates a delivery.
3. Calculates the updated state.
4. Persists the sequenced ball.
5. Locks or evaluates predictions when needed.
6. Updates the match snapshot.
7. Commits the transaction.

After the commit, the WebSocket hub broadcasts the ball.

Broadcasting after persistence prevents clients from receiving
a delivery that failed to commit or cannot be recovered later.

## 8. Realtime Delivery and Reconnection

```mermaid
sequenceDiagram
    participant F as Fan Client
    participant W as WebSocket Hub
    participant D as MongoDB
    participant S as Simulator

    F->>W: Connect with matchId and lastSeq
    W->>D: Read committed sequence boundary
    D-->>W: Current lastSeq
    W->>D: Fetch missing balls in sequence order
    D-->>W: Stored deliveries

    S->>D: Commit new ball
    S->>W: Broadcast new delivery
    Note over W: Queue live balls during replay

    W-->>F: Replay missed balls
    W-->>F: Flush queued live balls
    W-->>F: Continue live delivery
```

The server reads persisted events after the client's sequence.

During replay, newly generated deliveries are buffered for
that socket. After replay completes, pending balls are flushed
in sequence order.

The hub tracks the last sent sequence and skips duplicates.
This allows a reconnecting fan to recover missed deliveries
before continuing the live feed.

Heartbeat messages detect broken connections.
Connection count, pending deliveries and socket buffering
are bounded to protect server resources.

## 9. Prediction System

Fans select one of three buckets:

- 0-5 runs
- 6-10 runs
- 11+ runs

The backend verifies the target over and match cycle,
prevents duplicates and rejects started-over predictions.

Predictions are locked when the over starts.

Scoring rules:

| Result | Points |
| --- | --- |
| Exact bucket | 10 |
| Adjacent bucket | 3 |
| Other bucket | 0 |

The leaderboard aggregates evaluated prediction points.

Prediction processing is optimized by skipping redundant
locking operations, avoiding run calculations when no
predictions exist, and using bulk writes for scoring.

## 10. Fan Chat

Authenticated fans can submit chat messages.

The server validates input and applies a rate limit of
five messages per ten seconds.

Moderation uses abuse detection and AI moderation.
Blocked messages receive HTTP 422.

Accepted messages are stored and broadcast through WebSockets.
Administrators can remove inappropriate messages.

## 11. AI Architecture and Grounding

Gemini is used for commentary, match questions,
moderation and innings-summary assistance.

The backend calculates authoritative match statistics.
The AI receives stored match data and explicit restrictions
against inventing statistics or player information.

Commentary generation is scheduled separately from the live
delivery broadcast.

AI updates can arrive after the original ball event.
This prevents AI response latency from blocking score updates.

Innings summaries are grounded in server-calculated facts.

Configured request limits and fallback responses protect
the application when AI quotas are exhausted or providers
are temporarily unavailable.

## 12. Security Architecture

- bcrypt password hashing.
- JWT bearer authentication.
- Explicit fan/admin server-side role enforcement.
- Input validation and authentication rate limits.
- Chat rate limiting and moderation.
- Helmet and CORS configuration.
- WebSocket origin checks.
- MongoDB access restrictions.
- Environment-based credential management.

No production credentials are required in the public repository.

## 13. Deployment Architecture

| Component | Deployment |
| --- | --- |
| React frontend | Vercel |
| Node.js backend | Render Singapore |
| Database | MongoDB Atlas AWS Mumbai |
| AI | Google Gemini |

Production communication uses HTTPS and WSS.

The old Oregon service was suspended before enabling the
Singapore service to prevent overlapping simulators.

The frontend production domain remains unchanged.

## 14. Performance Results

Final observed production test:

- 50 concurrent clients.
- Five shared live deliveries.
- 250 successful receptions.
- Maximum arrival spread: 17 ms.
- Maximum estimated delivery latency: 723 ms.
- Zero sequence or connection errors.

A separate 15-second disconnection test recovered all five
missed deliveries in order.

These measurements describe the tested workload, rather than
guaranteeing performance for all future traffic.

## 15. Architecture Trade-offs

### Persistence before broadcast

Benefits:

- Reliable replay.
- Consistent match state.
- Reduced risk of lost or uncommitted deliveries.

Trade-off:

- Database transaction latency affects delivery time.

### Asynchronous AI

Benefits:

- Live score updates are not blocked by Gemini.
- Graceful handling of provider failures.

Trade-off:

- AI commentary may arrive after the score update.
- Free AI quotas limit continuous generation.

### Single WebSocket instance

Benefits:

- Simple deployment.
- Easy sequence coordination.
- Low infrastructure cost.

Trade-off:

- Connection count and availability are bounded.
- Process restart disconnects clients.
- Horizontal scaling requires shared event distribution.

## 16. Scaling to 100,000 Fans

The current single-instance architecture is not intended to
support 100,000 simultaneous connections.

Likely bottlenecks include:

- WebSocket connection count.
- CPU and memory usage.
- Outbound network bandwidth.
- Reconnect query volume.
- Chat moderation throughput.
- Database transaction and prediction workload.

A larger deployment would introduce:

1. Multiple WebSocket gateway instances.
2. A load balancer.
3. Redis pub/sub for event distribution.
4. One elected simulator leader.
5. Shared rate-limiting state.
6. Cached snapshots and replay optimization.
7. Durable background workers for AI tasks.
8. Monitoring and distributed load testing.

MongoDB would remain the authoritative persistent event store.

## 17. Known Limitations

- Free hosting can suspend execution during inactivity.
- A sleeping backend cannot continuously simulate balls.
- AI budgets and availability limit generated commentary.
- Player-level statistics are not currently simulated.
- Redis horizontal scaling is a future improvement.
- Full-scale production availability and performance require
  further testing and infrastructure.

## 18. Summary

Krikkbuzz Live prioritizes consistent persistent match data,
ordered realtime delivery, secure fan interactions,
grounded AI features and a responsive user experience
within a low-cost demonstration architecture.