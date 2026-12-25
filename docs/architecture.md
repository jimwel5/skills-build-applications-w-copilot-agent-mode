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

- Presentation tier decision: Use React route components in `octofit-tracker/frontend/src/components` for the four capabilities, with `src/api/client.ts` supplying all fetches and `CapabilityCard` or shared component patterns for consistent loading, success, empty, and error presentation. Keep API data parsing and fetch behavior in the client/components rather than duplicating URL construction.
- Logic tier decision: Keep Express route handlers thin and place validation and business behavior in explicit functions in `octofit-tracker/backend/src/services/octofitService.ts`. Return deliberate 4xx errors for invalid IDs, missing resources, and invalid team or activity input; do not expose CastError or 500 responses for client input.
- Data tier decision: Define required, typed Mongoose fields in `octofit-tracker/backend/src/models`. Use ObjectId references for users and teams, seed stable demo data with upserts, preserve unrelated fixtures, and reconcile the seeded Mona fixture's team membership during reseeding.
- Activity tracking approach: Validate that `userId` and `teamId` are well-formed ObjectIds and reference existing records. Store the submitted user/team reference, activity type, and minutes; compute positive points and set `occurredAt` when creating the activity. Return 201 for valid creation and 400/404 for invalid or missing references.
- Team management approach: Require a non-empty team name and mascot, default `members` to an empty array, and retain existing team and member data in the API response. Reject a team payload without a name with 400.
- Leaderboard approach: Aggregate `Activity.points` by team, sort totals descending, and return `{ teamName, totalPoints, rank }` with a 1-based rank. Include only teams represented by the computed totals unless the contract requires otherwise.
- Workout suggestions approach: Find the user by the decoded email route parameter, return 404 when no user exists, and use the user's fitness goal plus recent activity type to choose the first matching workout. Include a reason that explains the activity or goal match.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Start here; failures mean Mongoose validation or seed behavior is incomplete.
  - Current result: 4 model-validation tests fail because required fields are not enforced; the representative seed test passes.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Run after data models and seed behavior pass; failures mean routes or service behavior does not match the API contract.
  - Current result: activity and team creation return placeholder 501 responses, leaderboard is empty, and workout suggestions omit the required personalized reason.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Run after the API contract passes; failures mean route components are not fetching or rendering the required states.
  - Current result: all 15 presentation tests fail because the four route components do not fetch data or render loading, success, empty, or error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Run after API tests; failure means Express, Mongoose, or service TypeScript types/build configuration need correction.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Run last; failure means React, routing, fetch, or TypeScript/build configuration needs correction.

## Smallest safe implementation order

1. Complete Mongoose schemas for required fields and relationships.
2. Implement and verify stable, idempotent seed data.
3. Implement backend services for activities and teams, including deliberate 4xx validation.
4. Implement leaderboard aggregation and personalized workout suggestions.
5. Run the data-tier and API-tier tests, then fix and build the backend.
6. Implement the four frontend routes using the shared API client and explicit loading, success, empty, and error states.
7. Run the frontend tests, then fix and build the frontend.
