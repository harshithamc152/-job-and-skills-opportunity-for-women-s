# Implementation Plan: Women Skill & Job Hub

## Overview

Full-stack MVP: Vite + React frontend, Express + Node.js backend, SQLite database. Plain CSS, mobile-first, i18n via JSON locale files, admin panel protected by env-var token, WhatsApp deep links.

## Tasks

- [x] 1. Project scaffolding and configuration
  - Initialize monorepo `package.json` with workspaces for `client/` and `server/`
  - Scaffold Vite React app in `client/` (`npm create vite@latest client -- --template react`)
  - Initialize Express app in `server/` with `package.json`, `index.js` entry point
  - Install shared dev dependencies: Vitest, fast-check
  - Create `.env.example` with `ADMIN_TOKEN`, `PORT` variables
  - Create `vite.config.js` with `/api` proxy pointing to Express server
  - _Requirements: 1.1, 5.1_

- [ ] 2. Database schema, seed data, and DB module
  - [x] 2.1 Create SQLite schema and seed data
    - Write `server/db/schema.sql` with `jobs`, `training_programs`, `courses` tables and FTS5 virtual tables as specified in design
    - Write `server/db/seed.sql` with at least 5 sample records per table covering varied categories, locations, modes, levels, and languages (including inactive items)
    - _Requirements: 2.1, 3.1, 4.1_

  - [x] 2.2 Create DB initialization module
    - Write `server/db/index.js` using `better-sqlite3` to open/create `data.db`, run schema and seed on first start
    - Export a singleton `db` instance
    - _Requirements: 2.1, 3.1, 4.1_

  - [ ]* 2.3 Write property test for active-only listing (Property 1)
    - **Property 1: Active-only content listing**
    - **Validates: Requirements 2.1, 3.1, 4.1**
    - Use `fc.array(fc.record({ is_active: fc.boolean(), ... }))` to seed DB and assert GET returns only active items

- [ ] 3. Backend — public API routes
  - [x] 3.1 Implement jobs route (`server/routes/jobs.js`)
    - `GET /api/jobs` with query filters: `category`, `location`, `type`, `q` (FTS5 search)
    - `GET /api/jobs/:id` returning full job object
    - Return only `is_active = 1` items on list endpoint
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [ ]* 3.2 Write property test for filter correctness — jobs (Property 2)
    - **Property 2: Filter correctness**
    - **Validates: Requirements 2.2, 3.2, 4.2**

  - [x] 3.3 Implement training route (`server/routes/training.js`)
    - `GET /api/training` with query filters: `category`, `mode`, `location`, `q`
    - `GET /api/training/:id`
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [x] 3.4 Implement courses route (`server/routes/courses.js`)
    - `GET /api/courses` with query filters: `skill`, `level`, `language`, `q`
    - `GET /api/courses/:id`
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [ ]* 3.5 Write property test for detail endpoint completeness (Property 3)
    - **Property 3: Detail endpoint completeness**
    - **Validates: Requirements 2.4, 3.4, 4.4**

  - [x] 3.6 Implement search route (`server/routes/search.js`)
    - `GET /api/search?q=` querying all three FTS5 tables, returning tagged results `{ type, ...item }`
    - Return empty array (not 404) when query < 2 chars
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

  - [ ]* 3.7 Write property test for search relevance (Property 7)
    - **Property 7: Search result relevance**
    - **Validates: Requirements 9.2**

  - [ ]* 3.8 Write property test for search clear round-trip (Property 8)
    - **Property 8: Search clear round-trip**
    - **Validates: Requirements 9.3**

  - [x] 3.9 Wire all public routes into `server/index.js`
    - Mount `/api/jobs`, `/api/training`, `/api/courses`, `/api/search`
    - Add global error handler returning `{ error: true, message }` JSON shape
    - _Requirements: 2.1, 3.1, 4.1, 9.1_

- [ ] 4. Checkpoint — backend public API
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 5. Backend — admin middleware and CRUD routes
  - [x] 5.1 Implement admin auth middleware (`server/middleware/auth.js`)
    - Check `Authorization: Bearer <ADMIN_TOKEN>` header against `process.env.ADMIN_TOKEN`
    - Return `401` JSON on missing/invalid token
    - _Requirements: 7.1, 7.2_

  - [ ]* 5.2 Write property test for admin route protection (Property 4)
    - **Property 4: Admin route protection**
    - **Validates: Requirements 7.1**
    - Use `fc.constantFrom(...adminRoutes)` to assert 401 without valid token

  - [x] 5.3 Implement admin jobs route (`server/routes/admin/jobs.js`)
    - `GET /api/admin/jobs`, `POST /api/admin/jobs`
    - `PUT /api/admin/jobs/:id`, `DELETE /api/admin/jobs/:id`
    - Server-side required-field validation returning `400 { error, fields }` on failure
    - _Requirements: 7.3, 7.6, 7.7, 7.8_

  - [x] 5.4 Implement admin training route (`server/routes/admin/training.js`)
    - Same CRUD pattern as admin jobs
    - _Requirements: 7.4, 7.6, 7.7, 7.8_

  - [x] 5.5 Implement admin courses route (`server/routes/admin/courses.js`)
    - Same CRUD pattern as admin jobs
    - _Requirements: 7.5, 7.6, 7.7, 7.8_

  - [x] 5.6 Implement admin login route (`server/routes/admin/login.js`)
    - `POST /api/admin/login` — validates token, sets `httpOnly` session cookie
    - _Requirements: 7.1, 7.2_

  - [ ]* 5.7 Write property test for CRUD round-trip (Property 5)
    - **Property 5: CRUD round-trip**
    - **Validates: Requirements 7.3, 7.4, 7.5, 7.6**

  - [ ]* 5.8 Write property test for required-field validation (Property 6)
    - **Property 6: Required-field validation**
    - **Validates: Requirements 7.7**

  - [x] 5.9 Mount admin routes in `server/index.js` behind auth middleware
    - _Requirements: 7.1, 7.2_

- [ ] 6. Checkpoint — full backend
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 7. Frontend — i18n context and locale files
  - [x] 7.1 Create locale JSON files
    - Write `client/public/locales/en.json` with all keys from design (nav, search, filter, empty, action, loading)
    - Write `hi.json`, `ta.json`, `te.json`, `bn.json`, `mr.json` with translated values for all keys
    - _Requirements: 6.1, 6.2, 6.3_

  - [x] 7.2 Create `LanguageContext` and `useTranslation` hook
    - `client/src/context/LanguageContext.jsx` — stores active locale in state and `localStorage`
    - `client/src/hooks/useTranslation.js` — returns `t(key)` function with English fallback for missing keys
    - On app init, read locale from `localStorage`; default to `'en'`
    - _Requirements: 6.1, 6.2, 6.4, 6.5_

  - [ ]* 7.3 Write property test for locale persistence (Property 9)
    - **Property 9: Locale persistence round-trip**
    - **Validates: Requirements 6.4**

  - [ ]* 7.4 Write property test for translation key completeness (Property 10)
    - **Property 10: Translation key completeness**
    - **Validates: Requirements 6.2, 6.5**

- [ ] 8. Frontend — shared components
  - [x] 8.1 Create `Navbar` component (`client/src/components/Navbar.jsx`)
    - Logo + app name, nav links (Home, Jobs, Training, Courses), `SearchBar`, `LanguageSelector`
    - Responsive: hamburger menu on mobile (≤768px), horizontal links on desktop
    - _Requirements: 1.2, 1.3, 5.1, 6.1, 9.1_

  - [x] 8.2 Create `SearchBar` component (`client/src/components/SearchBar.jsx`)
    - Controlled input, fires `onSearch(query)` on change (debounced 300ms)
    - Navigates to `/search?q=` on submit; clears to restore default view
    - _Requirements: 9.1, 9.2, 9.3_

  - [x] 8.3 Create `LanguageSelector` component (`client/src/components/LanguageSelector.jsx`)
    - Dropdown listing all 6 locales with native-language labels
    - Calls `setLocale` from `LanguageContext` on change
    - _Requirements: 6.1, 6.2, 6.3_

  - [x] 8.4 Create `ContentCard` component (`client/src/components/ContentCard.jsx`)
    - Props: `type` ("job" | "training" | "course"), `item`
    - Displays title, provider/employer, location/mode, category/skill tags
    - CTA button ("Apply Now" / "Enroll Now") opens `apply_url`/`enroll_url` in new tab
    - WhatsApp button (wa.me deep link) rendered only when `whatsapp_number` present
    - _Requirements: 2.4, 2.5, 3.4, 3.5, 4.4, 4.5_

  - [x] 8.5 Create `FilterBar` component (`client/src/components/FilterBar.jsx`)
    - Props: `filters` config array, `activeValues`, `onChange`
    - Renders labeled `<select>` dropdowns; "All" as default option
    - _Requirements: 2.3, 3.3, 4.3, 5.3_

  - [x] 8.6 Create `LoadingSpinner` and `EmptyState` components
    - `LoadingSpinner`: visible after 300ms delay (use `useEffect` + timeout)
    - `EmptyState`: "No results found" message + "Clear filters" button
    - _Requirements: 2.6, 3.6, 4.6, 5.4, 9.4_

- [ ] 9. Frontend — page components and routing
  - [x] 9.1 Set up React Router in `client/src/main.jsx`
    - Install `react-router-dom`, define routes for `/`, `/jobs`, `/training`, `/courses`, `/search`, `/admin/login`, `/admin`, `/admin/jobs`, `/admin/training`, `/admin/courses`
    - Wrap app in `LanguageContext` provider
    - _Requirements: 5.1_

  - [x] 9.2 Implement `HomePage` (`client/src/pages/HomePage.jsx`)
    - Hero section with app name, tagline, and search bar
    - Featured cards: 3 latest jobs, 3 latest training programs, 3 latest courses
    - _Requirements: 1.1, 5.1, 5.2_

  - [x] 9.3 Implement `JobsPage` (`client/src/pages/JobsPage.jsx`)
    - Fetch `/api/jobs` with active filter params; render `FilterBar` + grid of `ContentCard`
    - Show `LoadingSpinner` while fetching; show `EmptyState` when no results
    - _Requirements: 2.1, 2.2, 2.3, 2.6, 5.4_

  - [x] 9.4 Implement `TrainingPage` (`client/src/pages/TrainingPage.jsx`)
    - Same pattern as `JobsPage` for `/api/training`
    - _Requirements: 3.1, 3.2, 3.3, 3.6, 5.4_

  - [x] 9.5 Implement `CoursesPage` (`client/src/pages/CoursesPage.jsx`)
    - Same pattern as `JobsPage` for `/api/courses`
    - _Requirements: 4.1, 4.2, 4.3, 4.6, 5.4_

  - [x] 9.6 Implement `SearchPage` (`client/src/pages/SearchPage.jsx`)
    - Read `q` from URL params, fetch `/api/search?q=`, render grouped results by type
    - Show `EmptyState` when no results; show all content when `q` < 2 chars
    - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [ ] 10. Frontend — admin panel pages
  - [x] 10.1 Implement `AdminLoginPage` (`client/src/pages/admin/AdminLoginPage.jsx`)
    - Password input form, POST to `/api/admin/login`, store token in `localStorage`
    - Redirect to `/admin` on success; show error on failure
    - _Requirements: 7.1, 7.2_

  - [x] 10.2 Create `ProtectedRoute` component
    - Reads token from `localStorage`; redirects to `/admin/login` if absent
    - _Requirements: 7.1, 7.2_

  - [x] 10.3 Implement `AdminDashboardPage` (`client/src/pages/admin/AdminDashboardPage.jsx`)
    - Overview counts for jobs, training, courses; nav links to each CRUD section
    - _Requirements: 7.3, 7.4, 7.5_

  - [x] 10.4 Implement `AdminTable` component (`client/src/components/AdminTable.jsx`)
    - Generic table with Edit / Delete action buttons per row
    - Delete triggers inline confirmation dialog before calling DELETE endpoint
    - _Requirements: 7.3, 7.4, 7.5, 7.8_

  - [x] 10.5 Implement `AdminJobsPage` (`client/src/pages/admin/AdminJobsPage.jsx`)
    - List all jobs in `AdminTable`; "Add Job" button opens inline form
    - Form fields: title, description, employer, location, category, type, apply_url, whatsapp_number
    - Client-side required-field validation with inline error messages
    - On submit: POST or PUT to `/api/admin/jobs`; show success confirmation
    - _Requirements: 7.3, 7.6, 7.7, 7.8_

  - [x] 10.6 Implement `AdminTrainingPage` (`client/src/pages/admin/AdminTrainingPage.jsx`)
    - Same pattern as `AdminJobsPage` for training programs
    - _Requirements: 7.4, 7.6, 7.7, 7.8_

  - [x] 10.7 Implement `AdminCoursesPage` (`client/src/pages/admin/AdminCoursesPage.jsx`)
    - Same pattern as `AdminJobsPage` for courses
    - _Requirements: 7.5, 7.6, 7.7, 7.8_

- [ ] 11. Checkpoint — full frontend
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 12. Responsive CSS and mobile-first styling
  - [x] 12.1 Write global styles (`client/src/styles/global.css`)
    - CSS reset, typography scale, color palette with ≥4.5:1 contrast ratios
    - CSS custom properties for colors, spacing, border-radius
    - _Requirements: 1.1, 5.5_

  - [x] 12.2 Write component styles
    - `navbar.css`: sticky top bar, hamburger toggle for mobile, horizontal links for desktop
    - `card.css`: card grid — single column on ≤768px, 2-col on ≤1024px, 3-col on wider
    - `filter.css`: filter bar wraps on small screens, touch-friendly 44px min-height controls
    - `admin.css`: admin table, form layout, confirmation dialog
    - _Requirements: 1.1, 1.2, 1.3, 5.3_

  - [x] 12.3 Ensure all interactive controls meet 44×44px tap target requirement
    - Audit buttons, links, and form controls; add `min-height`/`min-width` where needed
    - _Requirements: 1.2_

- [ ] 13. Unit tests
  - [ ]* 13.1 Write unit tests for jobs API route (`tests/unit/jobs.test.js`)
    - Test list with no filters, with each filter, with combined filters, with inactive items
    - Test detail endpoint for existing and non-existing IDs
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [ ]* 13.2 Write unit tests for training and courses API routes
    - `tests/unit/training.test.js`, `tests/unit/courses.test.js`
    - Same pattern as jobs unit tests
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 4.1, 4.2, 4.3, 4.4_

  - [ ]* 13.3 Write unit tests for search route (`tests/unit/search.test.js`)
    - Test query < 2 chars returns empty, query matches across all types, no-match returns empty
    - _Requirements: 9.2, 9.3, 9.4_

  - [ ]* 13.4 Write unit tests for admin routes (`tests/unit/admin.test.js`)
    - Test 401 without token, valid CRUD operations, validation errors
    - _Requirements: 7.1, 7.2, 7.6, 7.7, 7.8_

  - [ ]* 13.5 Write unit tests for i18n fallback (`tests/unit/i18n.test.js`)
    - Test missing key falls back to English, empty string not returned
    - _Requirements: 6.5_

- [ ] 14. Final checkpoint — all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Checkpoints at tasks 4, 6, 11, and 14 ensure incremental validation
- Property tests use fast-check with minimum 100 iterations each
- Unit tests use Vitest; run with `vitest --run` for single execution
 