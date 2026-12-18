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

Record your plan here before editing code.

- Presentation tier decision: Keep React routing and view components separate from API access. Use the shared API client for relative `/api` requests, and give each route accessible loading, empty, success, and error states.
- Logic tier decision: Keep Express route handlers thin and delegate validation and aggregation to service modules. Map invalid identifiers and missing resources to deliberate `4xx` responses, avoiding Mongoose cast errors.
- Data tier decision: Define Mongoose schemas for users, teams, activities, and workouts with the required fields and validation constraints, then seed consistent related records for the test scenarios.
- Activity tracking approach: Implement validated GET and POST activity handlers. POST must require an existing valid user and team, store the submitted fields, and compute `points` and `occurredAt` in the service or model logic.
- Team management approach: Implement validated GET and POST team handlers, rejecting requests without a name and preserving submitted `name` and `mascot` along with their members.
- Leaderboard approach: Aggregate activity `points` by team, sort descending, and assign a 1-based rank to each team entry.
- Workout suggestions approach: Resolve the user by seeded email and derive the first suggestion from recent activity or the user's goal, including a reason that explains the match. Return a deliberate `404` for an unknown email.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Failing now: 4 of 5 tests. Mongoose validation is missing for required User fields, Team `name`/`mascot`, Activity `type`/`user`/`team`, and Workout `focus`/`minutes`/`difficulty`.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Failing now: 4 of 4 tests. Activity and team POST validation still return `501`; leaderboard results are empty; workout matching does not return the expected recommendation.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Failing now: 15 of 15 tests. Activity, team, leaderboard, and workout views lack working API rendering and accessible loading, empty, and error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Run after the data and API contracts pass to catch TypeScript and build integration errors.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Run after the frontend contract tests pass to verify routing and presentation code compile for production.

Implementation order:

1. Complete and validate the Mongoose data models and seed records.
2. Run the data-tier tests.
3. Implement activity and team routes and services, including explicit `4xx` responses.
4. Implement leaderboard aggregation and workout suggestion matching.
5. Run the API contract tests.
6. Implement the shared API client and frontend views with loading, empty, success, and error states.
7. Run the frontend tests.
8. Run both build commands and keep changes uncommitted and unpushed.
