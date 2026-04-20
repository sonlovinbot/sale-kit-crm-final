# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Vite dev server on port 8080 (host "::", HMR overlay disabled)
npm run build        # Production build
npm run build:dev    # Build in development mode (keeps lovable-tagger output)
npm run lint         # ESLint (flat config in eslint.config.js)
npm run test         # Vitest single run (jsdom, globals enabled)
npm run test:watch   # Vitest watch mode
npx vitest run src/path/to/file.test.ts   # Run a single test file
```

Both `bun.lockb` and `package-lock.json` are committed — the README uses `npm install`, so prefer npm unless the user specifies otherwise. Don't "fix" the duplicate lockfiles.

## Architecture

**Stack:** Vite + React 18 + TypeScript, React Router v6, TailwindCSS, shadcn/ui (Radix primitives under `src/components/ui/` — 49 components already scaffolded), TanStack Query, `sonner` + shadcn toaster for notifications, `react-hook-form` + zod, `lucide-react` icons.

**Path alias:** `@/*` → `src/*` (configured in `vite.config.ts`, `tsconfig.json`, `vitest.config.ts`, and `components.json`).

### Lead state is the spine of the app

All CRM data flows through `LeadProvider` in [src/contexts/LeadContext.tsx](src/contexts/LeadContext.tsx):

- Single source of truth for leads across Dashboard, Leads list, LeadDetail, and SaleGuru — **no page fetches its own lead data**, they all call `useLeads()`.
- Persistence is **localStorage only** under the key `vibe_leads_data_v1`. There is no backend; reloading the browser restores from that key, and clearing it wipes the app state. The two-effect pattern (load once with an `isLoaded` gate, then write on every change) is deliberate — don't collapse it, or you'll overwrite saved data with `[]` on first render.
- `Lead.id` is `Date.now().toString()`. Any new creation path must keep ids unique (don't call `addLead` in a tight loop).
- `TanStack Query` is wired up in `App.tsx` but currently only used as a provider — lead CRUD goes through context, not queries. When adding a real backend, migrate reads/writes into queries/mutations rather than layering them on top of the context.

### Routing & layout

[src/App.tsx](src/App.tsx) mounts the router inside `LeadProvider`, so every route has access to leads. Routes: `/login` (default redirect target), `/dashboard`, `/leads`, `/leads/:id`, `/sale-guru`. **There is no real auth** — `Login` just calls `navigate("/dashboard")`. Treat every route as public until auth is actually built.

[src/components/AppLayout.tsx](src/components/AppLayout.tsx) wraps authenticated pages with sidebar + top nav. Wrap new pages in `<AppLayout>` to match the rest of the app.

### Sale Guru AI is mock-only

[src/pages/SaleGuru.tsx](src/pages/SaleGuru.tsx) reads the selected lead's `notes` field from `LeadContext` and renders pre-baked script cards — there is no LLM call. The README's roadmap explicitly flags "integrate real LLM API" as a future task.

### Styling system

Tailwind config in [tailwind.config.ts](tailwind.config.ts) defines a **custom Material-You-style design token set** driven by HSL CSS variables in [src/index.css](src/index.css): `surface`, `surface-container-{low,high,lowest,highest}`, `on-surface`, `on-surface-variant`, `primary-container`, `primary-fixed`, `tertiary`, `navy`, `outline`, `outline-variant`, etc. Use these tokens instead of raw Tailwind colors so the theme stays coherent. Fonts: `font-headline` (Be Vietnam Pro), `font-body` / `font-label` (Inter).

### Language / content

UI copy is in **Vietnamese** (status values like `"Mới"`, `"Đang liên hệ"`, owner names, button labels). Preserve Vietnamese strings when editing unless the user asks to translate.

### Dev-only tooling

`vite.config.ts` injects `lovable-tagger` only in development mode — it adds DOM attributes for the Lovable platform. Don't remove it; just be aware it shows up in `build:dev` output but not in production builds.

### Tests

Vitest with `jsdom`, globals on, setup at [src/test/setup.ts](src/test/setup.ts) (polyfills `window.matchMedia` for Radix). Test files are picked up from `src/**/*.{test,spec}.{ts,tsx}`. Only one example test exists today.
