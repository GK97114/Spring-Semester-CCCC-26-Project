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
├── docs/
│   ├── SDEV4310_COPILOT_PLAN.md
│   ├── actionsetps.md
│   └── projectplan.md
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
    │   ├── init.sql
    │   └── phase18-outbox.sql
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
    │   ├── init-db.js
    │   ├── migrate-phase18.js
    │   └── replay-outbox-event.js
    ├── shared/
    │   ├── database/
    │   │   └── with-transaction.js
    │   ├── events/
    │   │   ├── domain-event-bus.js
    │   │   ├── outbox-poller.js
    │   │   └── outbox-repository.js
    │   ├── middleware/
    │   │   └── auth.js
    │   └── resilience/
    │   │   ├── circuit-breaker.js
    │   │   └── retry.js
    └── tests/
        ├── unit/
        │   ├── circuit-breaker.test.js
        │   ├── domain-event-bus.test.js
        │   ├── outbox-poller.test.js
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

## Project Plan

The complete phased roadmap, implementation checklist, and remaining work live in [docs/projectplan.md](./docs/projectplan.md). This README focuses on the current system, architecture, setup, and evidence for implemented behavior.

## Project Overview

What's For Dinner? is a meal-history and cuisine-recommendation app. The React client talks to one Express backend, backed by one PostgreSQL database. The backend is organized as a **modular monolith**: Identity, Meals, and Recommendations are separate in-process modules, not independently deployed services.

## Architecture

### Module Boundaries

```mermaid
flowchart LR
    Client["React 19 / Vite client"]
    Database[("PostgreSQL / Supabase")]
    Provider["Optional configured explainer endpoint"]

    subgraph Backend["One Express app and Node.js process"]
        Express["Express routes"]

        subgraph Identity["Identity module"]
            IdentityRoutes["Routes"] --> IdentityService["Service"] --> IdentityRepository["Repository"]
        end

        subgraph Meals["Meals module"]
            MealRoutes["Routes"] --> MealService["Service"] --> MealRepository["Repository"]
        end

        subgraph Recommendations["Recommendations module"]
            RecommendationRoutes["Routes"] --> RecommendationService["Service"]
            RecommendationService --> RecommendationCache["Per-user cache<br/>30-second TTL"]
            RecommendationService -->|cache miss| ReadModel["Read model"]
            ReadModel -->|narrow in-process interface| MealService
            ReadModel --> SnapshotStore["Memory / local-file snapshots"]
            RecommendationService -->|only when configured| Explainer["Optional explainer"]
        end

        Express --> IdentityRoutes
        Express --> MealRoutes
        Express --> RecommendationRoutes
    end

    Client -->|"HTTP / JSON + UUID cookie"| Express
    IdentityRepository --> Database
    MealRepository --> Database
    Explainer -->|"HTTPS when enabled"| Provider
```

### In-Process Meal Events

```mermaid
flowchart LR
    subgraph Process["One backend process"]
        MealRoute["Meals route"] --> MealService["Meals service"] --> MealRepository["Meals repository"]
        MealRepository -->|"one transaction"| Database[("Supabase PostgreSQL")]
        OutboxPoller["Outbox poller"] --> Consumers["Named domain-event consumers"]
        Consumers --> Invalidation["Recommendations cache invalidator"]
        Invalidation --> Cache["Per-user recommendation cache"]
        Consumers --> ActivityLog["Bounded in-memory activity log"]
    end
    Database -->|"pending outbox rows"| OutboxPoller
```

Meal changes and their outbox rows commit atomically in PostgreSQL. The poller dispatches pending rows to named consumers and records completion per consumer. The cache and activity log are still process-local: the outbox does not make their state durable or synchronize cache invalidation between backend instances.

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
- **Outbox tables**: `outbox_events` and `processed_events`

For a fresh database, `npm run init-db` applies the base schema and Phase 18 outbox schema. For an existing Supabase database, run `npm run migrate:phase18` from `server/` with `DATABASE_URL` configured before deploying the outbox-enabled backend. The migration is not automatically run by the Render start command. To requeue one event for replay, run `npm run replay:outbox -- <outbox-event-uuid>` from `server/`.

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

## Current Behavior and Trade-offs

- The API returns cuisine recommendations as `{ cuisine, reason }` objects. Recommendation selection remains deterministic and history-based.
- Meal history uses the last 14 calendar dates: a meal dated exactly 14 days ago is excluded. The browser sends its local date; when `eaten_on` is omitted, the backend uses `X-Client-Time-Zone` or UTC if the header is absent.
- Identity is an anonymous UUID cookie, not an account or authentication system.
- Recommendation snapshots may be served stale for up to 24 hours, but a persistent Render disk and a proactive refresh/rebuild strategy remain unfinished.
- The optional explainer is not a live AI integration. The checked-in configuration does not enable a provider; live calls require explicit runtime configuration.
- Meal mutation events use a PostgreSQL transactional outbox with at-least-once dispatch, per-consumer processing records, row-lock claiming, and manual replay. The poller uses the existing Supabase pool; no broker or separate service is added.
- Recommendation cache and activity-log state remain process-local. Outbox delivery does not make those consumer effects durable or coordinate cache invalidation across backend instances.
- Outbox rows and processed-event records are retained; an automated retention/cleanup policy is not implemented.
- There is no API gateway or cross-instance cache coordination.
- Restaurant geocoding and Google Maps integration are not implemented.

## Implementation Evidence

| Report claim | Implementation and tests |
| --- | --- |
| Feature modules separate HTTP, use-case, and persistence responsibilities. | [Identity service](./server/modules/identity/service.js), [Meals service](./server/modules/meals/service.js), [Recommendations service](./server/modules/recommendations/service.js), and [API integration tests](./server/tests/integration/api/) |
| Meal date defaults and 14-day history behavior are defined and tested. | [Meals repository](./server/modules/meals/repository.js), [Meals service](./server/modules/meals/service.js), [repository tests](./server/tests/unit/meals.repository.test.js), [date-default tests](./server/tests/unit/meals.service.test.js), and [frontend date tests](./client/Whats4Dinner/src/tests/) |
| Recommendation responses and cuisine selection are consistent across backend and UI. | [Recommendations service](./server/modules/recommendations/service.js), [recommendation UI](./client/Whats4Dinner/src/components/RecommendDisplay.jsx), and [recommendation route tests](./server/tests/integration/api/recommendations.routes.test.js) |
| Meal mutations and event records commit atomically; pending events are delivered and can be replayed. | [Transaction helper](./server/shared/database/with-transaction.js), [outbox repository](./server/shared/events/outbox-repository.js), [poller](./server/shared/events/outbox-poller.js), [migration](./server/migrations/phase18-outbox.sql), and [outbox tests](./server/tests/unit/outbox-poller.test.js) |
| Successful meal writes invalidate only the affected user's recommendation cache after outbox dispatch. | [Domain event bus](./server/shared/events/domain-event-bus.js), [cache consumer](./server/modules/recommendations/event-consumers.js), [cache](./server/modules/recommendations/cache.js), and [event/cache tests](./server/tests/unit/) |
| Optional provider failures preserve deterministic explanations. | [Retry helper](./server/shared/resilience/retry.js), [circuit breaker](./server/shared/resilience/circuit-breaker.js), [explainer adapter](./server/modules/recommendations/explainer.js), and [resilience tests](./server/tests/unit/) |

This evidence describes code and tests in the repository. It does not claim a live AI provider, durable in-memory consumer state, or multi-instance cache coordination. The Phase 18 migration must be applied to the configured Supabase database before deploying this version.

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
- **Backend**: Unit tests for module services, repositories, recommendation read models, event consumers, cache behavior, outbox transaction/poll/replay behavior, retries, circuit-breaker states, and explainer fallbacks; API integration tests with a mocked database; snapshot storage tests using temporary files.
- **Frontend**: Component behavior and API requests, including date/time-zone handling.
- Tests do not require a live API server or database connection.

### Backend Test Organization
- `server/tests/unit/` contains service, repository, and read-model tests with dependencies mocked.
- `server/tests/integration/api/` exercises the HTTP routes through the Express app with the database mocked.
- `server/tests/integration/storage/` exercises the snapshot store with temporary filesystem storage.
- There is no separate conformance suite yet; API response and status expectations are currently covered by route integration tests.