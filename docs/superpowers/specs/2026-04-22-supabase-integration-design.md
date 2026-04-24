# Supabase Integration Design

## Context

The current app is a Next.js App Router project, but lead data still behaves like a purely local demo:

- `LeadProvider` in `src/contexts/LeadContext.tsx` is the single source of truth for leads.
- The provider persists the full `leads` array to `localStorage` under `vibe_leads_data_v1`.
- `Dashboard`, `Leads`, `LeadDetail`, and `SaleGuru` all read from the same in-memory context.
- `Login` is mock-only and does not create a real user session.

The goal is to move lead persistence to Supabase while keeping the existing UI mostly unchanged, then add authentication and role-based access in a second phase.

## Decisions

- Use Supabase as the only persistence layer for CRM data.
- Do not migrate or import existing `localStorage` data.
- Keep the current UI and route structure as intact as possible.
- Roll out in two phases:
  - Phase 1: replace `localStorage` persistence with Supabase-backed lead CRUD.
  - Phase 2: add Supabase Auth, `profiles`, and role-based data access.
- Support a single shared workspace only.
- Use `profiles.role` with two values: `leader` and `sales`.
- Use email/password authentication in phase 2.
- In the final system, model `owner` as a real relation to a user profile, not a free-form string.

## Recommended Architecture

Keep the screen components largely unchanged, but replace the current persistence boundary:

- Introduce a shared Supabase client for browser usage.
- Introduce lead-focused query and mutation helpers backed by TanStack Query.
- Reduce `LeadContext` to UI concerns only, or remove data ownership from it entirely.
- Move lead fetching and lead mutations into query hooks instead of storing the full dataset in local React state.

This approach keeps the current UX stable while avoiding a second migration later. It also fits the current codebase because TanStack Query is already installed and provided at the app root.

## Data Model

### `leads` in phase 1

Purpose: replace browser-local persistence without requiring auth to exist yet.

Columns:

- `id uuid primary key default gen_random_uuid()`
- `name text not null`
- `company text not null default ''`
- `phone text not null`
- `status text not null`
- `notes text not null default ''`
- `owner_name text not null`
- `last_contact_at timestamptz`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

### `profiles` in phase 2

Purpose: store application-specific user metadata for authenticated users.

Columns:

- `id uuid primary key`
  - References `auth.users.id`
- `email text not null unique`
- `full_name text not null`
- `role text not null check (role in ('leader', 'sales'))`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

### `leads` after phase 2 migration

Purpose: move ownership from display text to real user relations once auth exists.

Columns:

- `id uuid primary key default gen_random_uuid()`
- `name text not null`
- `company text not null default ''`
- `phone text not null`
- `status text not null`
- `notes text not null default ''`
- `owner_id uuid not null references profiles(id)`
- `created_by uuid not null references profiles(id)`
- `last_contact_at timestamptz`
- `created_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`

### Fields intentionally removed from persistence

Do not store these current fields in the database:

- `statusClass`
- `ownerColor`
- `lastContact` as formatted text

These are presentation values. They should be derived in the UI from canonical DB values:

- `statusClass` from `status`
- `ownerColor` from role or a deterministic UI mapping
- `lastContact` from `last_contact_at` formatted in the frontend

## Phase 1 Design

### Goal

Replace local-only lead persistence with Supabase CRUD while keeping the visible product behavior close to the current app.

### Scope

- Add Supabase client configuration and environment variables.
- Create the `leads` table.
- Replace `LeadProvider` localStorage read/write with Supabase-backed read/write flows.
- Keep the existing pages, layout, and modal interaction style.
- Keep the current mock login behavior for now.
- Keep `owner` as a display name backed by `owner_name` in the database until auth is introduced.

### Expected frontend shape

- Lead list page reads from a query hook.
- Lead detail page fetches a specific lead by `id`, not by searching a preloaded array only.
- Add lead and edit lead actions use mutations.
- Delete lead uses a mutation and invalidates the lead list.
- Dashboard computes aggregates from queried lead data.
- Sale Guru reads the selected lead from fetched data, not from browser-local storage.

### Important implementation note

`LeadDetail` must stop depending on “the full lead array already exists in memory”. With Supabase, refreshing `/leads/[id]` must still work by fetching the record directly.

## Phase 2 Design

### Goal

Add real authentication and role-based access control without redesigning the whole app.

### Scope

- Add Supabase Auth with email/password.
- Create and maintain `profiles`.
- Protect app routes based on authenticated session.
- Enforce role-based access in Supabase through RLS.
- Migrate `leads.owner_name` to relational ownership using `owner_id`.
- Replace free-form owner selection with real user selection from `profiles`.

### Permissions

#### `leader`

- Can view all leads.
- Can create leads.
- Can update any lead.
- Can delete any lead.
- Can assign any lead owner.

#### `sales`

- Can view only leads where `owner_id = auth.uid()`.
- Can create leads.
- Can update only their own leads.
- Can delete only their own leads unless business rules later change.
- By default, new leads they create should be assigned to themselves.

## Auth and Routing Strategy

The current `/login` page is only a UI shell. In phase 2:

- Replace the submit handler with Supabase Auth sign-in.
- Load the authenticated user profile after session creation.
- Guard the `(app)` route group so unauthenticated users are redirected to `/login`.
- Make the profile available to the client layer for role-aware UI decisions.

Route protection should be implemented in a way that works with Next.js App Router, not by relying on client-only redirects after paint.

## Query and State Strategy

### Why not keep data in `LeadContext`

The current context owns both:

- data state
- UI modal state

That is acceptable for a demo with localStorage, but it becomes fragile once the source of truth is remote.

Recommended separation:

- TanStack Query owns server data.
- A lightweight local context or component state owns modal visibility and currently edited lead metadata.

This keeps loading, errors, refetching, and invalidation in the correct layer.

## RLS Direction

Phase 1 can run without final business RLS if auth is not active yet, but the schema should be prepared for phase 2.

Because phase 1 uses a browser anon client before auth exists, it should make the temporary access model explicit:

- enable RLS on `leads`
- add a clearly named temporary anon CRUD policy for phase 1
- remove that temporary policy when phase 2 authenticated ownership policies are introduced

Phase 2 should enable row-level security and policies aligned with the chosen model:

- `leader` can access all rows.
- `sales` can access only rows they own.

Policies should rely on `auth.uid()` and the caller’s role from `profiles`.

## UX Changes Allowed

The UI should remain visually close to the current app. The following changes are acceptable because they support correctness:

- loading states while fetching leads
- empty states when Supabase returns no records
- mutation pending states on create, update, and delete
- error toasts or inline errors for network failures
- owner dropdown populated from real profiles in phase 2

The following changes are out of scope for this effort:

- redesigning the dashboard
- multi-workspace support
- importing old browser-local data
- integrating a real LLM into Sale Guru

## Risks and Required Cleanups

### 1. Mock display fields are mixed into stored lead objects

The app currently stores UI styling fields alongside business data. This should be corrected during the Supabase migration to avoid persistence drift.

### 2. Dashboard reset behavior is incompatible with server persistence

The current dashboard uses `localStorage.clear()`. Once Supabase is the source of truth, this button must either:

- be removed, or
- be replaced with an explicit database reset action with proper permissions

It must not continue to imply a browser-only reset.

### 3. `lastContact` is not a real timestamp

Formatted text like `"Vừa xong"` cannot support sorting, filtering, or reliable reporting. The database should store timestamps and format them in the client.

### 4. Current login assumptions are public-only

The app currently assumes every route is public. Adding auth will affect layout bootstrapping, redirects, and owner selection, so the login shell should not be treated as production-ready.

## Rollout Plan

### Phase 1

1. Add Supabase project config and environment setup.
2. Create the `leads` table.
3. Add typed lead query and mutation helpers.
4. Replace localStorage-backed lead CRUD with Supabase-backed CRUD.
5. Update pages that assume in-memory-only lead access.
6. Remove or disable browser-local reset behavior.

### Phase 2

1. Add Supabase Auth with email/password.
2. Create `profiles` and profile bootstrap flow.
3. Protect app routes.
4. Convert owner handling to profile relations.
5. Add RLS policies for `leader` and `sales`.
6. Update lead forms and views to respect role-driven ownership.

## Success Criteria

The integration is successful when:

- lead data is persisted in Supabase instead of `localStorage`
- page refresh does not lose data
- direct navigation to a lead detail URL still works
- phase 2 login creates a real session
- `leader` can see all leads
- `sales` can see only their own leads
- the visible UI remains close to the current product

## Verification Notes

- Phase 1 used the explicit temporary anon RLS policy `phase1_anon_manage_leads`; phase 2 drops that policy in the ownership migration.
- The phase 2 ownership migration adds a trigger that keeps `owner_name` synced from `owner_id` and preserves `created_by` immutability on updates.
- `202604230001_admin_bootstrap.sql` adds `promote_user_to_leader(email)` as a safe bootstrap helper. Create the Supabase Auth user first, then promote that profile to `leader`; do not store default admin passwords in migrations.
- Accepted follow-up: login still does not preserve the deep-link `next` destination after redirect.
- Residual gap: there are no automated SQL/RLS regression tests yet; the policies were verified through code review and migration review only.
- Local verification may emit a Node engine warning if Node 20 is used against a package requirement of Node >=22.
