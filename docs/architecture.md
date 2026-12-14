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

- Presentation tier decision: Route components use the shared `getJson` client and render loading, success, empty, and accessible error states.
- Logic tier decision: Keep Express route handlers thin; put input validation, data access, aggregation, and recommendation behavior in service functions.
- Data tier decision: Enforce required fields in Mongoose schemas, retain ObjectId references, default team members to an empty array, and seed stable demo fixtures with upserts without clearing unrelated records.
- Activity tracking approach: Validate activity input and both existing references before saving. Store the submitted user, team, type, and minutes; calculate points from minutes and set `occurredAt` when created.
- Team management approach: Require a non-empty name and mascot, validate member IDs, and preserve team and member data in create/list responses.
- Leaderboard approach: Sum activity points by team, include teams with no activities at zero points, sort highest first, and assign 1-based ranks.
- Workout suggestions approach: Find the user by email or return `404`. Prefer a workout matching the most recent recognized activity focus (`run`/`cycle` to endurance, `strength` to strength), otherwise use the user's fitness goal. Include a reason with each suggestion.

## Test plan

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` - Passed (5/5). Failures indicate missing model validation, incorrect reference/default behavior, or seed data that is incomplete, destructive, or not idempotent.
- API command: `npm run test:api --prefix octofit-tracker/backend` - Passed (4/4). Failures indicate broken input/reference validation, activity/team creation, leaderboard totals/ranking, or workout lookup/focus/reasons.
- Frontend command: `npm test --prefix octofit-tracker/frontend` - Passed (15/15). Failures indicate missing API rendering or loading, empty, and accessible error states, or an incorrect workout request.
- Backend build command: `npm run build --prefix octofit-tracker/backend` - Passed. Failures indicate backend TypeScript compilation/type errors.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` - Passed. Failures indicate frontend type-checking or production bundle errors.
