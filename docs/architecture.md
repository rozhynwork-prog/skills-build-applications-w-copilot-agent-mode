# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Use React 19 route components with the shared `getJson` API client. Keep loading, empty, success, and accessible error states in the presentation components.
- Logic tier decision: Keep route handlers thin and put validation, aggregation, and workout matching in explicit Express service functions.
- Data tier decision: Enforce required Mongoose fields and stable demo relationships; seed through upserts without clearing unrelated application data.
- Activity tracking approach: Validate object IDs and references before creation, calculate `points` from submitted minutes, and record the current timestamp.
- Team management approach: Require a name and mascot, default members to an empty array, and preserve submitted team data and member references.
- Leaderboard approach: Aggregate activity points by team and sort descending, with a 1-based rank for each returned team.
- Workout suggestions approach: Find the requested user, match the user's goal or recent activity focus, return a matching workout with an explanatory reason, and return `404` for unknown users.

## Test plan

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` - Passed: 5/5 tests. Failures would indicate missing Mongoose validation or broken seeded relationships.
- API command: `npm run test:api --prefix octofit-tracker/backend` - Passed: 4/4 tests. Failures indicate incomplete routes/services, invalid input handling, aggregation, or workout matching.
- Frontend command: `npm test --prefix octofit-tracker/frontend` - Passed: 15/15 tests. Failures indicate missing data rendering or loading, empty, or accessible error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend` - Passed.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` - Passed.
