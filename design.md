# Design Document: Women Skill & Job Hub

## Overview

Women Skill & Job Hub is a mobile-first web application that connects women with job opportunities, training programs, and skill-building courses. The MVP is a full-stack app with a React (Vite) frontend, a Node.js + Express REST API backend, and a SQLite database. No user authentication is required for the MVP — the admin panel is protected by a simple hardcoded admin password stored in an environment variable. WhatsApp contact links use `wa.me` deep links.

The design prioritizes simplicity: plain CSS (no heavy UI frameworks), beginner-friendly copy, and a clean card-based layout that works on 320px screens and up.

### Key Design Decisions

- **SQLite over PostgreSQL**: Zero-setup file-based database is ideal for MVP and local development. Migration to PostgreSQL is straightforward later.
- **Plain CSS over Tailwind/Bootstrap**: Keeps the bundle small and avoids framework lock-in for a beginner-friendly codebase.
- **No auth for MVP users**: Removes complexity. Admin panel uses a single env-var secret token checked server-side.
- **WhatsApp via `wa.me`**: No API key needed; deep links open WhatsApp with a pre-filled message.
- **i18n via JSON locale files**: Simple key-value translation files loaded at runtime; no heavy i18n library needed.

---

## Architecture

```mermaid
graph TD
    Browser["Browser (React SPA)"]
    API["Express REST API (Node.js)"]
    DB["SQLite Database"]
    External["External URLs (apply/enroll links, wa.me)"]

    Browser -->|"HTTP/JSON"| API
    API -->|"better-sqlite3"| DB
    Browser -->|"window.open"| External
```

The frontend is a single-page application served as static files (built by Vite). In development, Vite's dev server proxies `/api` requests to the Express server. In production, Express serves the built static files and handles all `/api` routes.

### Directory Structure

```
women-skill-job-hub/
├── client/                  # React (Vite) frontend
│   ├── public/
│   │   └── locales/         # JSON translation files (en, hi, ta, te, bn, mr)
│   ├── src/
│   │   ├── components/      # Shared UI components
│   │   ├── pages/           # Route-level page components
│   │   ├── hooks/           # Custom React hooks
│   │   ├── context/         # React context (language, search)
│   │   └── styles/          # Global and component CSS
│   └── vite.config.js
├── server/                  # Express backend
│   ├── routes/              # Route handlers (jobs, training, courses, admin)
│   ├── db/
│   │   ├── schema.sql       # SQLite schema
│   │   └── seed.sql         # Sample data
│   ├── middleware/          # Auth middleware for admin routes
│   └── index.js             # Entry point
├── .env.example
└── package.json
```

---

## Components and Interfaces

### Frontend Pages

| Page | Route | Description |
|------|-------|-------------|
| Home | `/` | Hero section, featured content cards, search bar |
| Jobs | `/jobs` | Job listings with filters (category, location, type) |
| Training | `/training` | Training programs with filters (category, mode, location) |
| Courses | `/courses` | Courses with filters (skill, level, language) |
| Search Results | `/search?q=...` | Cross-section search results |
| Admin Login | `/admin/login` | Simple password form |
| Admin Dashboard | `/admin` | Overview stats + links to manage each content type |
| Admin Jobs | `/admin/jobs` | CRUD table for job listings |
| Admin Training | `/admin/training` | CRUD table for training programs |
| Admin Courses | `/admin/courses` | CRUD table for courses |

### Shared UI Components

```
Navbar
  - Logo + app name
  - Nav links: Home, Jobs, Training, Courses
  - SearchBar (global)
  - LanguageSelector (dropdown)

ContentCard
  - Props: type ("job" | "training" | "course"), item data
  - Displays: title, provider/employer, location/mode, tags
  - CTA button: "Apply" / "Enroll" / "Learn More"
  - WhatsApp button (wa.me link) if whatsapp_number present

FilterBar
  - Props: filters config, active values, onChange handler
  - Renders labeled dropdowns / pill toggles

LoadingSpinner
  - Shown when any fetch takes > 300ms

EmptyState
  - "No results found" with clear-filters CTA

AdminTable
  - Generic table with Edit / Delete actions per row
  - Inline confirmation dialog for delete
```

### REST API Endpoints

#### Public

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/jobs` | List jobs (query: `category`, `location`, `type`, `q`) |
| GET | `/api/jobs/:id` | Get single job |
| GET | `/api/training` | List training programs (query: `category`, `mode`, `location`, `q`) |
| GET | `/api/training/:id` | Get single training program |
| GET | `/api/courses` | List courses (query: `skill`, `level`, `language`, `q`) |
| GET | `/api/courses/:id` | Get single course |
| GET | `/api/search?q=` | Cross-section full-text search |

#### Admin (requires `Authorization: Bearer <ADMIN_TOKEN>` header)

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/admin/login` | Validate token, return session cookie |
| GET/POST | `/api/admin/jobs` | List / create jobs |
| PUT/DELETE | `/api/admin/jobs/:id` | Update / delete job |
| GET/POST | `/api/admin/training` | List / create training programs |
| PUT/DELETE | `/api/admin/training/:id` | Update / delete training program |
| GET/POST | `/api/admin/courses` | List / create courses |
| PUT/DELETE | `/api/admin/courses/:id` | Update / delete course |

---

## Data Models

### SQLite Schema

```sql
-- Jobs
CREATE TABLE jobs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    description TEXT NOT NULL,
    employer    TEXT NOT NULL,
    location    TEXT NOT NULL,
    category    TEXT NOT NULL,          -- e.g. "Technology", "Healthcare"
    type        TEXT NOT NULL,          -- "Full-time" | "Part-time" | "Contract" | "Remote"
    apply_url   TEXT NOT NULL,
    whatsapp_number TEXT,               -- optional, for wa.me link
    is_active   INTEGER NOT NULL DEFAULT 1,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Training Programs
CREATE TABLE training_programs (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    title           TEXT NOT NULL,
    description     TEXT NOT NULL,
    provider        TEXT NOT NULL,
    category        TEXT NOT NULL,
    mode            TEXT NOT NULL,      -- "Online" | "In-person" | "Hybrid"
    location        TEXT,               -- null for fully online
    schedule        TEXT,               -- human-readable, e.g. "Mon-Fri 10am-1pm"
    duration        TEXT,               -- e.g. "6 weeks"
    enroll_url      TEXT NOT NULL,
    whatsapp_number TEXT,
    is_active       INTEGER NOT NULL DEFAULT 1,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Courses
CREATE TABLE courses (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    description TEXT NOT NULL,
    provider    TEXT NOT NULL,
    skill       TEXT NOT NULL,          -- e.g. "Digital Marketing", "Coding"
    level       TEXT NOT NULL,          -- "Beginner" | "Intermediate" | "Advanced"
    language    TEXT NOT NULL DEFAULT 'English',
    duration    TEXT,                   -- e.g. "4 hours", "Self-paced"
    enroll_url  TEXT NOT NULL,
    whatsapp_number TEXT,
    is_active   INTEGER NOT NULL DEFAULT 1,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Full-text search virtual tables (SQLite FTS5)
CREATE VIRTUAL TABLE jobs_fts USING fts5(
    title, description, employer, location, category,
    content='jobs', content_rowid='id'
);

CREATE VIRTUAL TABLE training_fts USING fts5(
    title, description, provider, category, location,
    content='training_programs', content_rowid='id'
);

CREATE VIRTUAL TABLE courses_fts USING fts5(
    title, description, provider, skill,
    content='courses', content_rowid='id'
);
```

### JSON API Response Shapes

```json
// Job
{
  "id": 1,
  "title": "Data Entry Operator",
  "description": "...",
  "employer": "ABC Corp",
  "location": "Chennai",
  "category": "Technology",
  "type": "Full-time",
  "apply_url": "https://example.com/apply",
  "whatsapp_number": "919876543210",
  "is_active": true,
  "created_at": "2024-01-15T10:00:00Z"
}

// Training Program
{
  "id": 1,
  "title": "Basic Computer Skills",
  "description": "...",
  "provider": "NIIT",
  "category": "Digital Literacy",
  "mode": "In-person",
  "location": "Bangalore",
  "schedule": "Mon-Sat 9am-12pm",
  "duration": "3 months",
  "enroll_url": "https://niit.com/enroll",
  "whatsapp_number": null
}

// Course
{
  "id": 1,
  "title": "Introduction to Python",
  "description": "...",
  "provider": "Coursera",
  "skill": "Coding",
  "level": "Beginner",
  "language": "Hindi",
  "duration": "Self-paced",
  "enroll_url": "https://coursera.org/course/python"
}
```

### i18n Locale File Structure

```json
// public/locales/en.json
{
  "nav.home": "Home",
  "nav.jobs": "Jobs",
  "nav.training": "Training",
  "nav.courses": "Courses",
  "search.placeholder": "Search jobs, courses, training...",
  "filter.category": "Category",
  "filter.location": "Location",
  "filter.type": "Employment Type",
  "filter.mode": "Delivery Mode",
  "filter.level": "Difficulty Level",
  "filter.language": "Language",
  "empty.noResults": "No results found",
  "empty.clearFilters": "Clear filters",
  "action.apply": "Apply Now",
  "action.enroll": "Enroll Now",
  "action.whatsapp": "Contact on WhatsApp",
  "loading": "Loading..."
}
```

Supported locales: `en` (English), `hi` (Hindi), `ta` (Tamil), `te` (Telugu), `bn` (Bengali), `mr` (Marathi).

---


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Active-only content listing

*For any* content type (jobs, training programs, courses), the list API endpoint shall return only items where `is_active = true`. Items marked inactive must never appear in public listing responses.

**Validates: Requirements 2.1, 3.1, 4.1**

---

### Property 2: Filter correctness

*For any* content type and any combination of filter parameters (category, location, type, mode, level, language), every item returned by the filtered API endpoint must satisfy all of the supplied filter criteria simultaneously. No item that fails any single filter criterion may appear in the results.

**Validates: Requirements 2.2, 3.2, 4.2**

---

### Property 3: Detail endpoint completeness

*For any* content item stored in the database, the detail endpoint (`GET /api/{type}/:id`) must return a response containing all required fields with non-null, non-empty values: `title`, `description`, `provider`/`employer`, `location` (where applicable), and the action URL (`apply_url` / `enroll_url`).

**Validates: Requirements 2.4, 3.4, 4.4**

---

### Property 4: Admin route protection

*For any* admin API endpoint, a request made without a valid `Authorization` header must receive a `401 Unauthorized` or `403 Forbidden` response and must not return or modify any data.

**Validates: Requirements 7.1**

---

### Property 5: CRUD round-trip

*For any* content type and any valid content item payload, the sequence create → read must return data equivalent to what was submitted. The sequence create → delete → read must result in a `404 Not Found` response. The sequence create → update → read must return the updated values.

**Validates: Requirements 7.3, 7.4, 7.5, 7.6**

---

### Property 6: Required-field validation

*For any* create or update request to an admin endpoint that omits one or more required fields, the API must respond with `400 Bad Request` and include a response body that identifies each missing field by name.

**Validates: Requirements 7.7**

---

### Property 7: Search result relevance

*For any* search query of 2 or more characters submitted to `GET /api/search?q=`, every returned content item must contain the query string (case-insensitive) in at least one of its searchable text fields (title, description, provider/employer, location, category/skill).

**Validates: Requirements 9.2**

---

### Property 8: Search clear round-trip

*For any* search state where a query has been applied, clearing the search query (empty string or query shorter than 2 characters) must restore the full unfiltered content list — the result set must be identical to the result of a fresh request with no query parameter.

**Validates: Requirements 9.3**

---

### Property 9: Locale persistence round-trip

*For any* supported locale code, storing the locale selection to `localStorage` and then reading it back must return the same locale code. On app initialization, the locale read from `localStorage` must be applied as the active locale.

**Validates: Requirements 6.4**

---

### Property 10: Translation key completeness

*For any* supported locale, every translation key present in the English (`en.json`) locale file must also be present in that locale's JSON file with a non-empty string value. If a key is missing, the system must fall back to the English value rather than rendering an empty string or a raw key.

**Validates: Requirements 6.2, 6.5**

---

## Error Handling

### API Error Responses

All API errors follow a consistent JSON shape:

```json
{
  "error": true,
  "message": "Human-readable description",
  "fields": { "title": "Title is required" }  // only on 400 validation errors
}
```

| Scenario | HTTP Status | Behavior |
|----------|-------------|----------|
| Resource not found | 404 | `{ "error": true, "message": "Not found" }` |
| Missing required fields | 400 | `{ "error": true, "fields": { ... } }` |
| Unauthorized admin access | 401 | `{ "error": true, "message": "Unauthorized" }` |
| Unexpected server error | 500 | `{ "error": true, "message": "Internal server error" }` |

### Frontend Error Handling

- **Network errors**: Show a dismissible error banner ("Something went wrong. Please try again.")
- **Empty search/filter results**: Render `<EmptyState>` component with clear-filters CTA
- **Missing translation key**: Fall back to English value; log a console warning in development
- **Invalid admin token**: Redirect to `/admin/login` and clear stored token

### Input Validation (Admin Forms)

Required fields are validated client-side before submission and server-side before database write. The server is the source of truth — client-side validation is a UX convenience only.

---

## Testing Strategy

### Dual Testing Approach

Both unit tests and property-based tests are required. They are complementary:
- **Unit tests** catch concrete bugs with specific examples and edge cases
- **Property tests** verify universal correctness across many generated inputs

### Unit Tests

Focus areas:
- API route handlers: specific request/response examples for each endpoint
- Filter logic: known filter combinations and expected result sets
- Validation logic: specific valid and invalid payloads
- i18n fallback: specific missing-key scenarios
- Edge cases: empty database, all items inactive, query shorter than 2 chars

### Property-Based Tests

**Library**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript/TypeScript)

**Configuration**: Each property test runs a minimum of **100 iterations**.

Each test must include a comment tag in the format:
`// Feature: women-skill-job-hub, Property {N}: {property_text}`

| Property | Test Description | fast-check Arbitraries |
|----------|-----------------|----------------------|
| P1: Active-only listing | Generate a mix of active/inactive items, seed DB, assert GET returns only active | `fc.array(fc.record({ is_active: fc.boolean(), ... }))` |
| P2: Filter correctness | Generate random filter values, assert all results match all filters | `fc.record({ category: fc.string(), location: fc.string(), ... })` |
| P3: Detail completeness | Generate valid item payloads, POST then GET, assert all fields present | `fc.record({ title: fc.string({ minLength: 1 }), ... })` |
| P4: Admin route protection | Generate random paths and payloads, assert 401 without token | `fc.constantFrom(...adminRoutes)` |
| P5: CRUD round-trip | Generate valid payloads, create → read → update → read → delete → read | `fc.record({ title: fc.string({ minLength: 1 }), ... })` |
| P6: Required-field validation | Generate payloads with random required fields omitted, assert 400 + field names | `fc.subarray(requiredFields)` |
| P7: Search relevance | Generate items and queries, assert all results contain query in searchable fields | `fc.string({ minLength: 2 })` |
| P8: Search clear round-trip | Apply search, clear, assert result equals fresh unfiltered fetch | `fc.string({ minLength: 2 })` |
| P9: Locale persistence | Generate locale code, store, read back, assert equality | `fc.constantFrom('en','hi','ta','te','bn','mr')` |
| P10: Translation completeness | For each locale, assert all en.json keys exist with non-empty values | `fc.constantFrom('hi','ta','te','bn','mr')` |

### Test File Structure

```
tests/
├── unit/
│   ├── jobs.test.js
│   ├── training.test.js
│   ├── courses.test.js
│   ├── search.test.js
│   ├── admin.test.js
│   └── i18n.test.js
└── property/
    ├── active-listing.property.test.js
    ├── filter-correctness.property.test.js
    ├── detail-completeness.property.test.js
    ├── admin-protection.property.test.js
    ├── crud-roundtrip.property.test.js
    ├── validation.property.test.js
    ├── search-relevance.property.test.js
    ├── search-clear.property.test.js
    ├── locale-persistence.property.test.js
    └── translation-completeness.property.test.js
```

**Test runner**: Vitest (works with both unit and property tests, fast ESM support)
