# Project Plan and Status

This file holds the implementation roadmap and its completion status. For the project overview, architecture diagrams, setup instructions, and implementation evidence, see the [README](../README.md).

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
- [x] Persist meal-created, meal-updated, and meal-deleted event records only with successful meal writes; Phase 18 now dispatches those records to the in-process consumers.
- [x] Add a per-user in-memory recommendation cache with a short TTL and invalidate it through a real event consumer.
- [x] Add a second event consumer with a visible, tested effect, such as a small cuisine-count projection or activity log.
- [x] Test event contracts, consumer effects, cache hit/miss/expiry, and invalidation; document that consumer state remains process-local and is not shared across instances.

### Phase 16: Resilience and Recommendation Explainer — ✅ COMPLETE
- [x] Add dependency-free retry/backoff and circuit-breaker helpers using Node built-ins.
- [x] Add a recommendation explainer adapter with deterministic explanations as the default and bounded, timed `fetch` calls only when explicitly configured.
- [x] Keep the deterministic fallback available for missing credentials, timeouts, breaker-open states, and provider failures.
- [x] Test retries, timeout and breaker behavior, and fallback with mocked `fetch` and fake timers; do not claim a live model integration unless one is actually configured and tested.

### Phase 17: Report Evidence and Submission Preparation — *Partially Complete*
- [x] Map report claims to implemented code and tests; label planned or unimplemented work honestly.
- [x] Prepare architecture diagrams for the in-process event flow and module/service boundaries.
- [x] Document the chosen tradeoffs, including in-process delivery limits, cache staleness, unsigned UUID-cookie identity, and the lack of a broker or API gateway.
- [ ] Check the handout's submission requirements, including repository visibility, one final document, embedded diagrams, and consistency with the commit history.
- [x] Leave the AI-use disclosure and retrospective for the student to write in their own words.

**Phase 17 note:** The report-evidence map and Mermaid diagrams are in the [README](../README.md). The handout is now available in the repository and the GitHub repository's public visibility has been checked. The single final report, embedded diagrams, and consistency with the commit history/project board remain to be completed or verified. The AI-use disclosure and retrospective are intentionally left for the student.

### Phase 18: Durable Event Delivery (Stretch) — *Implemented; Supabase migration pending*
- [x] Add `outbox_events` and `processed_events` tables in `server/migrations/phase18-outbox.sql`.
- [x] Write meal-created, meal-updated, and meal-deleted outbox rows in the same Postgres transaction as the meal mutation.
- [x] Add an in-process poller that claims rows with `FOR UPDATE SKIP LOCKED`, dispatches to named consumers, and records each consumer in `processed_events`.
- [x] Add an administrative replay command that clears consumer markers and requeues a selected event.
- [x] Test transaction rollback, consumer failure/retry, duplicate prevention, and explicit replay; describe delivery as at-least-once, not a broker or stream.
- [ ] Apply `npm run migrate:phase18` to the configured Supabase database before deploying this version; verify the migration against the target database.

**Phase 18 note:** The poller uses the existing Supabase connection pool; it adds no broker or external service. At-least-once delivery can retry a handler, so consumers must be idempotent. Current cache and activity-log state is still process-local, and cross-instance cache coordination is not provided.

### Phase 19: Process-Scaling Demonstration (Stretch) — *~2–3 hours*
- [ ] Extract recommendation scoring into a pure function with no database or network access and test it independently.
- [ ] Add a small `node:cluster` demonstration showing that in-memory events and cache invalidation are process-local.
- [ ] Document coordination options without adding Redis or another external service.

**Estimated effort:** Core Phases 14–17 are approximately 8–11 focused hours. Stretch Phases 18–19 add approximately 5–8 hours. No new package, external service, live AI credential, or separate gateway is required for the core phases.
