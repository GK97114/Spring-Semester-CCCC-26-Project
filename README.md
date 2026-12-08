# What's For Dinner? - MVP Project

A meal tracking and cuisine recommendation app to help users decide what to eat by analyzing their recent meals and suggesting cuisines they haven't eaten recently.

## Project Structure

```
What's For Dinner? - Spring 2026 Project/
├── .github/
│   └── workflows/
│       └── ci-deploy.yml
├── .gitignore
├── README.md
├── WhatsForDinnerPRD.md
├── render.yaml
├── client/
│   └── Whats4Dinner/
│       ├── .gitignore
│       ├── eslint.config.js
│       ├── index.html
│       ├── package.json
│       ├── package-lock.json
│       ├── vite.config.js
│       ├── public/
│       │   └── _redirects
│       └── src/
│           ├── components/
│           │   ├── MealForm.jsx
│           │   ├── MealList.jsx
│           │   └── RecommendDisplay.jsx
│           ├── services/
│           │   └── api.js
│           ├── tests/
│           │   ├── api.test.js
│           │   ├── formatDate.test.js
│           │   ├── getToday.test.js
│           │   ├── MealForm.test.jsx
│           │   ├── MealList.test.jsx
│           │   ├── RecommendDisplay.test.jsx
│           │   └── setup.js
│           ├── utils/
│           │   ├── formatDate.js
│           │   └── getToday.js
│           ├── App.css
│           ├── App.jsx
│           ├── index.css
│           └── main.jsx
└── server/
    ├── .gitignore
    ├── app.js
    ├── db.js
    ├── eslint.config.js
    ├── index.js
    ├── package.json
    ├── package-lock.json
    ├── migrations/
    │   └── init.sql
    ├── modules/
    │   ├── identity/
    │   │   ├── repository.js
    │   │   ├── routes.js
    │   │   └── service.js
    │   ├── meals/
    │   │   ├── activity-log.js
    │   │   ├── index.js
    │   │   ├── repository.js
    │   │   ├── routes.js
    │   │   ├── service.js
    │   │   └── validMealsInput.js
    │   └── recommendations/
    │       ├── cache.js
    │       ├── cuisinesMasterList.js
    │       ├── event-consumers.js
    │       ├── explainer.js
    │       ├── read-model.js
    │       ├── routes.js
    │       ├── service.js
    │       ├── snapshot-store.js
    │       └── stores/
    │           ├── file-store.js
    │           └── memory-store.js
    ├── scripts/
    │   └── init-db.js
    ├── shared/
    │   ├── events/
    │   │   └── domain-event-bus.js
    │   ├── middleware/
    │   │   └── auth.js
    │   └── resilience/
    │   │   ├── circuit-breaker.js
    │   │   └── retry.js
    └── tests/
        ├── unit/
        │   ├── circuit-breaker.test.js
        │   ├── domain-event-bus.test.js
        │   ├── identity.service.test.js
        │   ├── meals.activity-log.test.js
        │   ├── meals.repository.test.js
        │   ├── meals.service.test.js
        │   ├── recommendations.cache.test.js
        │   ├── recommendations.explainer.test.js
        │   ├── recommendations.read-model.test.js
        │   ├── recommendations.service.test.js
        │   └── retry.test.js
        └── integration/
            ├── api/
            │   ├── identity.routes.test.js
            │   ├── meals.routes.test.js
            │   └── recommendations.routes.test.js
            └── storage/
                └── recommendation-snapshot-store.test.js
```

## Project Status

### Phase 1: Fix Critical Frontend Bugs ✅ COMPLETE
- [x] Add missing `useEffect` import
- [x] Fix malformed JSX syntax
- [x] Remove unused state
- [x] Create stub components (MealForm, MealList, RecommendDisplay)

### Phase 2: Set Up Database ✅ COMPLETE
- [x] Provision Supabase PostgreSQL instance
- [x] Get DATABASE_URL connection string
- [x] Create `migrations/init.sql` with schema
- [x] Create `scripts/init-db.js` initialization script
- [x] Run migrations to Supabase

### Phase 3: Build Backend API Endpoints ✅ COMPLETE
- [x] Create `routes/users.js` - UUID generation, cookie-based auth
- [x] Create `routes/meals.js` - CRUD endpoints
- [x] Create `routes/recommendations.js` - recommendation algorithm
- [x] Create auth middleware
- [x] Set up `.env` with DATABASE_URL
- [x] Register meals.js and recommendations.js routes in `server/index.js`
- [x] Convert recommendations.js from CommonJS to ES modules

### Phase 4: Frontend API Integration & UI ✅ COMPLETE
- [x] Expand `services/api.js` with real API functions
- [x] Update MealForm component with state + API integration
- [x] Update MealList component with real data fetching
- [x] Update RecommendDisplay component with dynamic recommendations
- [x] Update App.jsx to bootstrap user session on mount
- [x] Test end-to-end: add meal → view → recommend

### Phase 5: Render Deployment Configuration ✅ COMPLETE
- [x] Create `render.yaml` deployment config
- [x] Update scripts in `package.json` for production
- [x] Configure environment variables on Render
- [x] Deploy and verify

### Phase 6: Testing & CI/CD Pipeline ✅ COMPLETE

#### Backend Unit & Integration Tests
- [x] Install Vitest + Supertest in `server/`
- [x] Create `server/tests/` directory
- [x] Write tests for `POST /api/meals` — valid input, missing fields, invalid cuisine
- [x] Write tests for `GET /api/meals` — returns only user's meals, respects 14 day window
- [x] Write tests for `DELETE /api/meals/:id` — success, 404 on missing meal
- [x] Write tests for `PUT /api/meals/:id` — success, 404 on missing meal
- [x] Write tests for `GET /api/users` — new user creation, existing session reuse
- [x] Write tests for `GET /api/recommendations` — notEnoughMeals path, uniqueCuisines path, weighted scoring path
- [x] Mock database pool for unit tests (no real DB calls in CI)

#### Frontend Component Tests
- [x] Install Vitest + React Testing Library in `client/Whats4Dinner/`
- [x] Create `client/Whats4Dinner/src/tests/` directory
- [x] Write tests for `MealForm` — renders correctly, submits valid input, blocks empty submission
- [x] Write tests for `MealList` — renders meal list, handles empty state, delete triggers correctly
- [x] Write tests for `RecommendDisplay` — renders recommendations, handles loading state, handles empty recommendations
- [x] Mock `services/api.js` for all frontend tests (no real API calls in CI)

#### GitHub Actions CI Pipeline
- [x] Create `.github/workflows/ci.yml`
- [x] Trigger on push to all branches and on pull requests to `main`
- [x] Add backend test job — install dependencies, run Vitest
- [x] Add frontend test job — install dependencies, run Vitest
- [x] Block merges to `main` if any tests fail
- [x] Add Node.js version matrix (test against Node 18 and 20)

#### GitHub Actions CD Pipeline
- [x] Create `.github/workflows/deploy.yml`
- [x] Trigger on push to `main` only
- [x] Add deploy step — call Render deploy hook for backend web service
- [x] Add deploy step — call Render deploy hook for frontend static site
- [x] Store Render deploy hook URLs as GitHub Actions secrets
- [x] Verify deploy succeeds before marking workflow complete

#### Housekeeping
- [x] Add test scripts to `server/package.json` — `"test": "vitest run"`
- [x] Add test scripts to `client/Whats4Dinner/package.json` — `"test": "vitest run"`
- [x] Add `.github/` to `.gitignore` exceptions (it must be committed)
- [x] Update README with how to run tests locally

### Phase 7: Eaten-On Date Feature ✅ COMPLETE

#### Database
- [x] Run `ALTER TABLE meals ADD COLUMN eaten_on DATE DEFAULT CURRENT_DATE` in Supabase SQL editor
- [x] Update `migrations/init.sql` — add `eaten_on DATE DEFAULT CURRENT_DATE` to meals table definition
- [x] Remove unused `notes` column from `init.sql`

#### Backend
- [x] Update `POST /api/meals` in `routes/meals.js` — accept `eaten_on` in request body, include in INSERT
- [x] Update `PUT /api/meals/:id` in `routes/meals.js` — replace `notes` with `eaten_on` in SET clause
- [x] Update `GET /api/recommendations` in `routes/recommendations.js` — replace `created_at` with `eaten_on` in 14-day window query

#### Frontend
- [x] Update `MealForm.jsx` — add date picker field defaulting to today, include `eaten_on` in `createMeal` call
- [x] Update `MealList.jsx` — change "Added" column header to "Eaten", pass `meal.eaten_on` to `formatDate`

#### Tests
- [x] Update `server/tests/integration/api/meals.routes.test.js` — add `eaten_on` to POST payloads, add test for default date fallback
- [x] Update `server/tests/integration/api/recommendations.routes.test.js` — update mock meal data to use `eaten_on`, update notEnoughMeals tests for new fallback logic, add test for master list fallback, add test that user's own cuisines are never recommended
- [x] Update `client/Whats4Dinner/src/tests/MealForm.test.jsx` — add date input to rendering tests, include `eaten_on` in `createMeal` call assertion
- [x] Update `client/Whats4Dinner/src/tests/MealList.test.jsx` — update mock meal data to use `eaten_on`, update column header assertion from "Added" to "Eaten"

#### Housekeeping
- [x] Verify no leftover `created_at` references remain in meal display context
- [x] Verify `eaten_on` naming is consistent across all routes, components, and tests
- [x] Deploy and verify date picker works end-to-end in production
- [x] Update CSS styling for date picker

### Phase 8: Emergency Patch For Edit Mode ✅ COMPLETE
- [x] Add missing API endpoint for UpdateMeal action for `PUT /api/meals`
- [x] Update `MealList.jsx` to import the new endpoint, and update the HTML to include edit mode
- [x] Update `App.css` to handle table sorting during edit mode
- [x] Update `MealList.test.jsx` to have a new edit suite for testig new edit mode
- [x] Create new `getToday.js` utility function to handle UTC offset problems and import in frontend components

### Phase 9: Modular Monolith Foundation — ✅ COMPLETE
- [x] Group user, meal, and recommendation routes under `server/modules/` by capability
- [x] Move meal validation and the cuisine master list into their respective modules
- [x] Move shared authentication middleware into `server/shared/middleware/`
- [x] Add backend ESLint checking for unresolved imports
- [x] Repair and verify imports affected by the reorganization

### Phase 10: Enforce Module Boundaries — ✅ COMPLETE
- [x] Move meal CRUD SQL into a Meals-module repository
- [x] Keep meal routes focused on HTTP handling; put use-case coordination in the Meals module.
- [x] Give Recommendations a narrow, in-process interface for the meal-history and popularity data it needs, rather than letting it query the meals table directly.
- [x] Add focused tests and confirm existing API behavior is unchanged.
- [x] Keep one Express app, one database, and the same API endpoints

### Phase 11: Recommendation Read Model and Stale-Read Resilience — *Partially Complete*
- [x] Define the recommendation read model with only the meal-history and popularity data the recommendation logic needs.
- [x] Keep the projection and read interface inside the Recommendations module; keep Meals as the source-data owner.
- [x] Decide to retain snapshots in process memory and local JSON files for PostgreSQL outage fallback.
- [ ] Configure a persistent Render disk using `RECOMMENDATION_SNAPSHOT_DIR` so file snapshots survive deployment or host replacement.
- [ ] Choose a refresh strategy that can recover after interruptions, including an initial rebuild and a way to catch up or refresh missed changes.
- [x] Record the last successful refresh and serve stale recommendation data only while it is at most 24 hours old.
- [x] Keep meal writes backed by the primary database; stale reads must not imply offline write support.
- [x] Test fresh reads, stale reads during a database outage, missing or expired projections, and projection recovery.

### Phase 12: Complete the Recommendations Module Boundary — ✅ COMPLETE
- [x] Keep recommendation routes focused on HTTP handling: request context, status codes, and response formatting.
- [x] Move recommendation use-case coordination and recommendation selection/scoring out of the routes into a Recommendations service.
- [x] Have the service consume the Recommendations read model; keep projection assembly and snapshot fallback inside the Recommendations module.
- [x] Keep Meals as the source-data owner and access its data only through the narrow in-process Meals interface.
- [x] Add focused service and route tests, and verify existing API behavior and response shapes remain unchanged.
- [x] Preserve one Express app, one database, and the same API endpoints; do not split Recommendations into a separately deployed service.

### Phase 13: Complete the Identity Module Boundary — ✅ COMPLETE
- [x] Move identity-related database queries out of routes and into an Identity-module repository.
- [x] Put identity use-case coordination in an Identity service and keep routes focused on HTTP handling.
- [x] Keep authentication, cookie, and session behavior compatible while separating HTTP, use-case, and persistence responsibilities.
- [x] Keep any cross-module access behind a narrow in-process interface rather than reaching into the Identity repository directly.
- [x] Add focused service and route tests, and verify existing authentication and API behavior remain unchanged.
- [x] Preserve one Express app, one database, and the same API endpoints; do not split Identity into a separately deployed service.

### Phase 14: Correctness and API Contract Alignment — ✅ COMPLETE
- [x] Choose and apply one 14-day boundary rule to meal history and recommendation queries; test the boundary.
- [x] Align the backend's missing-date default with the frontend's local-date behavior and document the chosen date semantics.
- [x] Resolve whether the single-cuisine recommendation path should recommend meals or cuisines; standardize its response shape and intended user-exclusion behavior across the API, UI, and tests.
- [x] Remove the unused `mealIds` argument from the frontend recommendation API helper and update its documentation.
- [x] Refresh this README's project tree, development-port details, and test commands to match the current repository and scripts.
- [x] Verify recommendation and meal API behavior with focused backend and frontend tests.

### Phase 15: In-Process Events and Recommendation Cache — ✅ COMPLETE
- [x] Add a small domain event bus using Node's built-in `node:events` and define event names and payload shapes.
- [x] Publish meal-created, meal-updated, and meal-deleted events from the Meals module only after successful database writes.
- [x] Add a per-user in-memory recommendation cache with a short TTL and invalidate it through a real event consumer.
- [x] Add a second event consumer with a visible, tested effect, such as a small cuisine-count projection or activity log.
- [x] Test event publication, consumer effects, cache hit/miss/expiry, and invalidation; document that in-process events are not durable or shared across instances.

**Scope note:** The event bus and 30-second per-user recommendation cache live only in this Node.js process. Events are not durable or shared across instances; the bounded activity log is diagnostic and resets when the process restarts.

### Phase 16: Resilience and Recommendation Explainer — ✅ COMPLETE
- [x] Add dependency-free retry/backoff and circuit-breaker helpers using Node built-ins.
- [x] Add a recommendation explainer adapter with deterministic explanations as the default and bounded, timed `fetch` calls only when explicitly configured.
- [x] Keep the deterministic fallback available for missing credentials, timeouts, breaker-open states, and provider failures.
- [x] Test retries, timeout and breaker behavior, and fallback with mocked `fetch` and fake timers; do not claim a live model integration unless one is actually configured and tested.

**Scope note:** The explainer is disabled unless both `RECOMMENDATION_EXPLAINER_URL` and `RECOMMENDATION_EXPLAINER_API_KEY` are set. When enabled, it sends only the selected cuisine names and expects `{"explanations":[{"cuisine":"...","reason":"..."}]}`; it cannot change cuisine selections. Requests use HTTPS (HTTP is allowed for localhost development), a 2-second per-attempt timeout, at most one retry, and a per-process breaker that opens after three failed calls for 30 seconds. No external provider is configured by default.

### Phase 17: Report Evidence and Submission Preparation — *~2–3 hours*
- [ ] Map report claims to implemented code and tests; label planned or unimplemented work honestly.
- [ ] Prepare architecture diagrams for the in-process event flow and module/service boundaries.
- [ ] Document the chosen tradeoffs, including in-process delivery limits, cache staleness, unsigned UUID-cookie identity, and the lack of a broker or API gateway.
- [ ] Check the handout's submission requirements, including repository visibility, one final document, embedded diagrams, and consistency with the commit history.
- [ ] Leave the AI-use disclosure and retrospective for the student to write in their own words.

### Phase 18: Durable Event Delivery (Stretch) — *~3–5 hours*
- [ ] Add a PostgreSQL outbox and processed-event tables only if durable event delivery is needed for the report.
- [ ] Write outbox rows in the same transaction as meal mutations and add an in-process poller with idempotent consumers.
- [ ] Test transaction behavior, duplicate delivery, idempotency, and replay; describe this as at-least-once delivery, not a message broker or stream.

### Phase 19: Process-Scaling Demonstration (Stretch) — *~2–3 hours*
- [ ] Extract recommendation scoring into a pure function with no database or network access and test it independently.
- [ ] Add a small `node:cluster` demonstration showing that in-memory events and cache invalidation are process-local.
- [ ] Document coordination options without adding Redis or another external service.

**Estimated effort:** Core Phases 14–17 are approximately 8–11 focused hours. Stretch Phases 18–19 add approximately 5–8 hours. No new package, external service, live AI credential, or separate gateway is required for the core phases.

---

## Setup Instructions

### Prerequisites
- Node.js 20.19+ or 22.12+ (the current development runtime is 22.14)
- Supabase account with PostgreSQL instance
- Environment variable: `DATABASE_URL`

### Backend Setup
```bash
cd server
npm install
npm run init-db  # Initialize database schema
npm run dev      # Start dev server on PORT, or 5000 by default
```

### Frontend Setup
```bash
cd client/Whats4Dinner
npm install
npm run dev      # Start Vite on port 5173 by default
```

Vite uses the next available port if 5173 is occupied. The frontend API URL defaults to `http://localhost:5000/api`; set `VITE_API_URL` to override it. The backend's default CORS origin is `http://localhost:5173`; set `ALLOWED_ORIGIN` if the frontend uses a different origin.

### Database
- **Type**: PostgreSQL (hosted on Supabase)
- **Connection**: Session pooler
- **Tables**: users, meals, restaurants, favorite_restaurants
- **Status**: Schema initialized, indexes created

---

## API Endpoints

### Users
- `GET /api/users` - Create/fetch user (sets UUID cookie)

### Meals
- `GET /api/meals` - Fetch recent meals (past 14 days)
- `POST /api/meals` - Add new meal; missing `eaten_on` uses the `X-Client-Time-Zone` header to determine today's date
- `PUT /api/meals/:id` - Update meal
- `DELETE /api/meals/:id` - Delete meal

### Recommendations
- `GET /api/recommendations` - Get cuisine recommendations based on history
- Each item in `recommendations` has the shape `{ cuisine, reason }`.

---

## Current Architecture

**Frontend**: React 19 + Vite
**Backend**: Express 5 + Node.js
**Database**: PostgreSQL (Supabase)
**Auth**: UUID cookie-based (simple, no login required for MVP)

---

## Development Notes

- Cookie is set for 30 days (max age)
- Meals stored for 14 days (query filter in GET /api/meals)
- `eaten_on` is a date-only calendar value. The web client submits the browser's local date; when omitted, the API derives today's date from the `X-Client-Time-Zone` IANA time-zone header, falling back to UTC if that header is absent. An invalid time-zone value is rejected when a default date is needed.
- Recommendation algorithm excludes cuisines eaten in past 14 days
- Input validation on meal name and cuisine
- Error handling via try-catch + HTTP status codes

---

## Deferred Features (Phase 2+)

- User login/accounts (currently anonymous UUID only)
- Restaurant favorites
- Google Maps API integration
- Habit analysis
- Advanced recommendation scoring
- React Query for state management
- Comprehensive test suite

---

## Troubleshooting

**Database connection fails**: Verify DATABASE_URL in `.env` is from Supabase session pooler
**Module not found errors**: Ensure `package.json` has `"type": "module"`
**Routes not found (404)**: Check that routes are imported and registered in `server/index.js`

## Running Tests

### Backend Tests
```bash
cd server
npm test       # Run the Vitest suite once
npm run lint   # Run ESLint
```

### Frontend Tests
```bash
cd client/Whats4Dinner
npm test            # Run the Vitest suite once
npm run test:watch  # Watch mode during development
npm run lint        # Run ESLint
npm run build       # Verify the production build
```

### What's tested
- **Backend**: Unit tests for module services, repositories, recommendation read models, event consumers, cache behavior, retries, circuit-breaker states, and explainer fallbacks; API integration tests with a mocked database; snapshot storage tests using temporary files.
- **Frontend**: Component behavior and API requests, including date/time-zone handling.
- Tests do not require a live API server or database connection.

### Backend Test Organization
- `server/tests/unit/` contains service, repository, and read-model tests with dependencies mocked.
- `server/tests/integration/api/` exercises the HTTP routes through the Express app with the database mocked.
- `server/tests/integration/storage/` exercises the snapshot store with temporary filesystem storage.
- There is no separate conformance suite yet; API response and status expectations are currently covered by route integration tests.