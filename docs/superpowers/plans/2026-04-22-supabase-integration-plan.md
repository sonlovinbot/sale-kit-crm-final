# Supabase Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace browser-only lead persistence with Supabase-backed storage, then add Supabase Auth and `leader | sales` role-based access without redesigning the current UI.

**Architecture:** Phase 1 moves lead CRUD from `localStorage` into Supabase using TanStack Query while keeping the existing screens and modal UX mostly intact. Phase 2 adds Supabase Auth, `profiles`, server-side route protection, relational ownership, and RLS; ownership is represented as `owner_name` in phase 1 and migrated to `owner_id` once authenticated profiles exist.

**Tech Stack:** Next.js App Router, React 18, TypeScript, TanStack Query, Supabase (`@supabase/supabase-js`, `@supabase/ssr`), Vitest, Testing Library

---

## File Structure

- `package.json`
  - Add testing scripts and Supabase dependencies.
- `vitest.config.ts`
  - Configure jsdom tests and `@/` path alias.
- `src/test/setup.ts`
  - Register `@testing-library/jest-dom`.
- `src/lib/leads/types.ts`
  - Canonical frontend types for lead status, lead record, and form payloads.
- `src/lib/leads/presentation.ts`
  - Pure UI helpers such as status-to-class mapping and last-contact formatting.
- `src/lib/leads/api.ts`
  - Supabase CRUD functions and row-to-domain mapping.
- `src/lib/profiles/api.ts`
  - Profile listing and profile lookup helpers for phase 2.
- `src/lib/auth/get-session-profile.ts`
  - Server-side session/profile loading for route protection.
- `src/lib/auth/permissions.ts`
  - Pure role and ownership decision helpers.
- `src/lib/supabase/database.types.ts`
  - Hand-maintained Supabase type surface used by the app.
- `src/lib/supabase/env.ts`
  - Runtime env validation for Supabase keys.
- `src/lib/supabase/browser.ts`
  - Cached browser Supabase client.
- `src/lib/supabase/server.ts`
  - Server Supabase client for App Router.
- `src/lib/supabase/middleware.ts`
  - Supabase session refresh helper for middleware.
- `src/hooks/use-leads-query.ts`
  - TanStack Query hooks for list/detail/create/update/delete lead flows.
- `src/hooks/use-profiles-query.ts`
  - TanStack Query hook for owner dropdown options in phase 2.
- `src/contexts/LeadContext.tsx`
  - Reduced to modal state only.
- `src/components/AddLeadModal.tsx`
  - Form UI wired to query mutations in phase 1, then profile-backed ownership in phase 2.
- `src/components/AppLayout.tsx`
  - Client shell that receives the authenticated profile in phase 2.
- `src/screens/Dashboard.tsx`
  - Query-driven aggregates; remove browser reset behavior.
- `src/screens/Leads.tsx`
  - Query-driven list view and delete mutation handling.
- `src/screens/LeadDetail.tsx`
  - Query-driven detail fetch by URL id.
- `src/screens/SaleGuru.tsx`
  - Query-backed lead selection instead of local-only state.
- `src/screens/Login.tsx`
  - Replace mock navigation with `signInWithPassword`.
- `src/app/(app)/layout.tsx`
  - Server-side auth guard for authenticated routes.
- `.env.example`
  - Document required Supabase env vars.
- `middleware.ts`
  - Session refresh integration for Next.js.
- `supabase/migrations/202604220001_phase1_leads.sql`
  - Phase 1 `leads` schema with `owner_name`.
- `supabase/migrations/202604220002_profiles_auth.sql`
  - `profiles` table and profile bootstrap trigger.
- `supabase/migrations/202604220003_lead_ownership_rls.sql`
  - Ownership migration and RLS policies.

### Task 1: Add Test Harness And Lead Presentation Primitives

**Files:**
- Modify: `package.json`
- Create: `vitest.config.ts`
- Create: `src/test/setup.ts`
- Create: `src/lib/leads/types.ts`
- Create: `src/lib/leads/presentation.ts`
- Create: `src/lib/leads/presentation.test.ts`

- [ ] **Step 1: Add test tooling to `package.json`**

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "@testing-library/jest-dom": "^6.6.3",
    "@testing-library/react": "^16.1.0",
    "@testing-library/user-event": "^14.5.2",
    "jsdom": "^25.0.1",
    "vitest": "^2.1.5"
  }
}
```

Run: `npm install`
Expected: npm installs the new test packages and updates `package-lock.json`.

- [ ] **Step 2: Create the Vitest config and setup file**

```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    globals: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
```

```ts
// src/test/setup.ts
import "@testing-library/jest-dom/vitest";
```

- [ ] **Step 3: Write the failing presentation test**

```ts
// src/lib/leads/presentation.test.ts
import {
  formatLeadLastContact,
  getLeadStatusClass,
  PHASE_ONE_OWNER_OPTIONS,
} from "@/lib/leads/presentation";

describe("lead presentation helpers", () => {
  it("maps Vietnamese statuses to the current badge classes", () => {
    expect(getLeadStatusClass("Mới")).toBe("bg-tertiary-fixed text-tertiary");
    expect(getLeadStatusClass("Đang liên hệ")).toBe("bg-purple-100 text-purple-700");
    expect(getLeadStatusClass("Đã báo giá")).toBe("bg-primary-fixed text-primary");
    expect(getLeadStatusClass("Đã chốt")).toBe("bg-green-100 text-green-700");
    expect(getLeadStatusClass("Thất bại")).toBe("bg-gray-100 text-gray-600");
  });

  it("formats null timestamps as an empty-state label", () => {
    expect(formatLeadLastContact(null)).toBe("Chưa cập nhật");
  });

  it("keeps the existing demo owners for phase 1 forms", () => {
    expect(PHASE_ONE_OWNER_OPTIONS).toEqual([
      "Lê Thu Thảo",
      "Nguyễn Minh",
      "Phạm Lan Anh",
    ]);
  });
});
```

- [ ] **Step 4: Run the test to verify it fails**

Run: `npm run test -- src/lib/leads/presentation.test.ts`
Expected: FAIL with `Cannot find module '@/lib/leads/presentation'`.

- [ ] **Step 5: Implement the lead types and presentation helpers**

```ts
// src/lib/leads/types.ts
export type LeadStatus =
  | "Mới"
  | "Đang liên hệ"
  | "Đã báo giá"
  | "Đã chốt"
  | "Thất bại";

export type Lead = {
  id: string;
  name: string;
  company: string;
  phone: string;
  status: LeadStatus;
  notes: string;
  ownerName: string;
  lastContactAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LeadFormValues = {
  name: string;
  company: string;
  phone: string;
  status: LeadStatus;
  notes: string;
  ownerName: string;
};
```

```ts
// src/lib/leads/presentation.ts
import { formatDistanceToNowStrict } from "date-fns";
import { vi } from "date-fns/locale";
import type { LeadStatus } from "@/lib/leads/types";

export const PHASE_ONE_OWNER_OPTIONS = [
  "Lê Thu Thảo",
  "Nguyễn Minh",
  "Phạm Lan Anh",
] as const;

export function getLeadStatusClass(status: LeadStatus) {
  switch (status) {
    case "Mới":
      return "bg-tertiary-fixed text-tertiary";
    case "Đang liên hệ":
      return "bg-purple-100 text-purple-700";
    case "Đã báo giá":
      return "bg-primary-fixed text-primary";
    case "Đã chốt":
      return "bg-green-100 text-green-700";
    case "Thất bại":
    default:
      return "bg-gray-100 text-gray-600";
  }
}

export function formatLeadLastContact(value: string | null) {
  if (!value) {
    return "Chưa cập nhật";
  }

  return formatDistanceToNowStrict(new Date(value), {
    addSuffix: true,
    locale: vi,
  });
}
```

- [ ] **Step 6: Run the test suite and lint**

Run: `npm run test -- src/lib/leads/presentation.test.ts && npm run lint`
Expected: PASS for the Vitest file and no ESLint errors.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json vitest.config.ts src/test/setup.ts src/lib/leads/types.ts src/lib/leads/presentation.ts src/lib/leads/presentation.test.ts
git commit -m "test: add lead presentation test harness"
```

### Task 2: Add Supabase Env Validation, Browser Client, And Phase 1 SQL Schema

**Files:**
- Modify: `package.json`
- Create: `.env.example`
- Create: `src/lib/supabase/env.ts`
- Create: `src/lib/supabase/env.test.ts`
- Create: `src/lib/supabase/database.types.ts`
- Create: `src/lib/supabase/browser.ts`
- Create: `supabase/migrations/202604220001_phase1_leads.sql`

- [ ] **Step 1: Add Supabase packages**

```json
{
  "dependencies": {
    "@supabase/ssr": "^0.5.2",
    "@supabase/supabase-js": "^2.49.8"
  }
}
```

Run: `npm install`
Expected: npm adds the Supabase packages and updates `package-lock.json`.

- [ ] **Step 2: Write the failing env test**

```ts
// src/lib/supabase/env.test.ts
import { getSupabaseEnv } from "@/lib/supabase/env";

describe("getSupabaseEnv", () => {
  it("returns the public url and anon key when both exist", () => {
    expect(
      getSupabaseEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key",
      }),
    ).toEqual({
      url: "https://demo.supabase.co",
      anonKey: "anon-key",
    });
  });

  it("throws a clear error when env is incomplete", () => {
    expect(() =>
      getSupabaseEnv({
        NEXT_PUBLIC_SUPABASE_URL: "https://demo.supabase.co",
      }),
    ).toThrow("Missing Supabase environment variables");
  });
});
```

- [ ] **Step 3: Run the env test to verify it fails**

Run: `npm run test -- src/lib/supabase/env.test.ts`
Expected: FAIL with `Cannot find module '@/lib/supabase/env'`.

- [ ] **Step 4: Implement env parsing, browser client, and minimal database types**

```ts
// src/lib/supabase/env.ts
type EnvSource = Record<string, string | undefined>;

export function getSupabaseEnv(source: EnvSource = process.env) {
  const url = source.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = source.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error("Missing Supabase environment variables");
  }

  return { url, anonKey };
}
```

```ts
// src/lib/supabase/database.types.ts
export type Database = {
  public: {
    Tables: {
      leads: {
        Row: {
          id: string;
          name: string;
          company: string;
          phone: string;
          status: string;
          notes: string;
          owner_name: string;
          last_contact_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          company?: string;
          phone: string;
          status: string;
          notes?: string;
          owner_name: string;
          last_contact_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["leads"]["Insert"]>;
      };
    };
  };
};
```

```ts
// src/lib/supabase/browser.ts
import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

let browserClient: SupabaseClient<Database> | undefined;

export function getSupabaseBrowserClient() {
  if (!browserClient) {
    const { url, anonKey } = getSupabaseEnv();
    browserClient = createBrowserClient<Database>(url, anonKey);
  }

  return browserClient;
}
```

```env
# .env.example
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

- [ ] **Step 5: Add the phase 1 leads migration**

```sql
-- supabase/migrations/202604220001_phase1_leads.sql
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text not null default '',
  phone text not null,
  status text not null check (status in ('Mới', 'Đang liên hệ', 'Đã báo giá', 'Đã chốt', 'Thất bại')),
  notes text not null default '',
  owner_name text not null,
  last_contact_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists leads_created_at_idx on public.leads (created_at desc);
create index if not exists leads_owner_name_idx on public.leads (owner_name);

drop trigger if exists set_leads_updated_at on public.leads;
create trigger set_leads_updated_at
before update on public.leads
for each row
execute function public.set_updated_at();
```

- [ ] **Step 6: Run the env test and lint**

Run: `npm run test -- src/lib/supabase/env.test.ts && npm run lint`
Expected: PASS for the env test and no ESLint errors.

- [ ] **Step 7: Commit**

```bash
git add package.json package-lock.json .env.example src/lib/supabase/env.ts src/lib/supabase/env.test.ts src/lib/supabase/database.types.ts src/lib/supabase/browser.ts supabase/migrations/202604220001_phase1_leads.sql
git commit -m "feat: add supabase phase one foundation"
```

### Task 3: Add Phase 1 Lead API And TanStack Query Hooks

**Files:**
- Create: `src/lib/leads/api.ts`
- Create: `src/lib/leads/api.test.ts`
- Create: `src/hooks/use-leads-query.ts`

- [ ] **Step 1: Write the failing lead API test**

```ts
// src/lib/leads/api.test.ts
import { mapLeadRowToLead, toLeadInsertPayload } from "@/lib/leads/api";

describe("lead api helpers", () => {
  it("maps a Supabase row into the frontend lead shape", () => {
    expect(
      mapLeadRowToLead({
        id: "lead-1",
        name: "Nguyễn Văn A",
        company: "Acme",
        phone: "0900000001",
        status: "Mới",
        notes: "Cần demo vào tuần sau",
        owner_name: "Nguyễn Minh",
        last_contact_at: "2026-04-22T08:00:00.000Z",
        created_at: "2026-04-22T08:00:00.000Z",
        updated_at: "2026-04-22T08:00:00.000Z",
      }).ownerName,
    ).toBe("Nguyễn Minh");
  });

  it("creates an insert payload with canonical column names", () => {
    expect(
      toLeadInsertPayload({
        name: "Nguyễn Văn A",
        company: "Acme",
        phone: "0900000001",
        status: "Mới",
        notes: "Cần demo vào tuần sau",
        ownerName: "Nguyễn Minh",
      }),
    ).toMatchObject({
      name: "Nguyễn Văn A",
      owner_name: "Nguyễn Minh",
      last_contact_at: expect.any(String),
    });
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- src/lib/leads/api.test.ts`
Expected: FAIL with `Cannot find module '@/lib/leads/api'`.

- [ ] **Step 3: Implement the lead API helper module**

```ts
// src/lib/leads/api.ts
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { Database } from "@/lib/supabase/database.types";
import type { Lead, LeadFormValues } from "@/lib/leads/types";

type LeadRow = Database["public"]["Tables"]["leads"]["Row"];
type LeadInsert = Database["public"]["Tables"]["leads"]["Insert"];
type LeadUpdate = Database["public"]["Tables"]["leads"]["Update"];

export function mapLeadRowToLead(row: LeadRow): Lead {
  return {
    id: row.id,
    name: row.name,
    company: row.company,
    phone: row.phone,
    status: row.status as Lead["status"],
    notes: row.notes,
    ownerName: row.owner_name,
    lastContactAt: row.last_contact_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toLeadInsertPayload(values: LeadFormValues): LeadInsert {
  return {
    name: values.name,
    company: values.company || "",
    phone: values.phone,
    status: values.status,
    notes: values.notes,
    owner_name: values.ownerName,
    last_contact_at: new Date().toISOString(),
  };
}

export function toLeadUpdatePayload(values: LeadFormValues): LeadUpdate {
  return {
    name: values.name,
    company: values.company || "",
    phone: values.phone,
    status: values.status,
    notes: values.notes,
    owner_name: values.ownerName,
    last_contact_at: new Date().toISOString(),
  };
}

export async function listLeads() {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []).map(mapLeadRowToLead);
}

export async function getLeadById(id: string) {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("leads")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapLeadRowToLead(data) : null;
}

export async function createLead(values: LeadFormValues) {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("leads")
    .insert(toLeadInsertPayload(values))
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapLeadRowToLead(data);
}

export async function updateLead(id: string, values: LeadFormValues) {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("leads")
    .update(toLeadUpdatePayload(values))
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapLeadRowToLead(data);
}

export async function deleteLead(id: string) {
  const supabase = getSupabaseBrowserClient();
  const { error } = await supabase.from("leads").delete().eq("id", id);

  if (error) {
    throw error;
  }
}
```

- [ ] **Step 4: Add the query hooks**

```ts
// src/hooks/use-leads-query.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createLead,
  deleteLead,
  getLeadById,
  listLeads,
  updateLead,
} from "@/lib/leads/api";
import type { LeadFormValues } from "@/lib/leads/types";

export const leadsKeys = {
  all: ["leads"] as const,
  detail: (id: string) => ["leads", id] as const,
};

export function useLeadsQuery() {
  return useQuery({
    queryKey: leadsKeys.all,
    queryFn: listLeads,
  });
}

export function useLeadQuery(id: string) {
  return useQuery({
    queryKey: leadsKeys.detail(id),
    queryFn: () => getLeadById(id),
    enabled: Boolean(id),
  });
}

export function useCreateLeadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: LeadFormValues) => createLead(values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadsKeys.all });
    },
  });
}

export function useUpdateLeadMutation(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (values: LeadFormValues) => updateLead(id, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadsKeys.all });
      queryClient.invalidateQueries({ queryKey: leadsKeys.detail(id) });
    },
  });
}

export function useDeleteLeadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteLead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: leadsKeys.all });
    },
  });
}
```

- [ ] **Step 5: Run tests and lint**

Run: `npm run test -- src/lib/leads/api.test.ts && npm run lint`
Expected: PASS for the helper test and no ESLint errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib/leads/api.ts src/lib/leads/api.test.ts src/hooks/use-leads-query.ts
git commit -m "feat: add supabase lead query layer"
```

### Task 4: Refactor `LeadContext` To Modal-Only State And Wire `AddLeadModal` To Mutations

**Files:**
- Modify: `src/contexts/LeadContext.tsx`
- Modify: `src/components/AddLeadModal.tsx`
- Create: `src/contexts/LeadContext.test.tsx`

- [ ] **Step 1: Write the failing modal context test**

```tsx
// src/contexts/LeadContext.test.tsx
import { renderHook, act } from "@testing-library/react";
import { LeadProvider, useLeadModal } from "@/contexts/LeadContext";
import type { Lead } from "@/lib/leads/types";

const wrapper = ({ children }: { children: React.ReactNode }) => (
  <LeadProvider>{children}</LeadProvider>
);

describe("LeadProvider", () => {
  it("opens and closes the modal while preserving the editing lead", () => {
    const sampleLead: Lead = {
      id: "lead-1",
      name: "Nguyễn Văn A",
      company: "Acme",
      phone: "0900000001",
      status: "Mới",
      notes: "Cần demo vào tuần sau",
      ownerName: "Nguyễn Minh",
      lastContactAt: null,
      createdAt: "2026-04-22T08:00:00.000Z",
      updatedAt: "2026-04-22T08:00:00.000Z",
    };

    const { result } = renderHook(() => useLeadModal(), { wrapper });

    act(() => {
      result.current.openModal(sampleLead);
    });

    expect(result.current.isModalOpen).toBe(true);
    expect(result.current.editingLead?.id).toBe("lead-1");

    act(() => {
      result.current.closeModal();
    });

    expect(result.current.isModalOpen).toBe(false);
    expect(result.current.editingLead).toBeNull();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- src/contexts/LeadContext.test.tsx`
Expected: FAIL because `useLeadModal` does not exist yet.

- [ ] **Step 3: Implement the modal-only context**

```tsx
// src/contexts/LeadContext.tsx
"use client";

import React, { createContext, useContext, useState } from "react";
import type { Lead } from "@/lib/leads/types";

type LeadModalContextValue = {
  isModalOpen: boolean;
  editingLead: Lead | null;
  openModal: (lead?: Lead) => void;
  closeModal: () => void;
};

const LeadContext = createContext<LeadModalContextValue | undefined>(undefined);

export function LeadProvider({ children }: { children: React.ReactNode }) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  function openModal(lead?: Lead) {
    setEditingLead(lead ?? null);
    setIsModalOpen(true);
  }

  function closeModal() {
    setIsModalOpen(false);
    setEditingLead(null);
  }

  return (
    <LeadContext.Provider
      value={{ isModalOpen, editingLead, openModal, closeModal }}
    >
      {children}
    </LeadContext.Provider>
  );
}

export function useLeadModal() {
  const context = useContext(LeadContext);

  if (!context) {
    throw new Error("useLeadModal must be used within a LeadProvider");
  }

  return context;
}
```

- [ ] **Step 4: Update `AddLeadModal` to use form values and mutations**

```tsx
// src/components/AddLeadModal.tsx
"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useLeadModal } from "@/contexts/LeadContext";
import { PHASE_ONE_OWNER_OPTIONS } from "@/lib/leads/presentation";
import type { LeadFormValues } from "@/lib/leads/types";
import {
  useCreateLeadMutation,
  useUpdateLeadMutation,
} from "@/hooks/use-leads-query";

const EMPTY_FORM: LeadFormValues = {
  name: "",
  company: "",
  phone: "",
  status: "Mới",
  ownerName: "Lê Thu Thảo",
  notes: "",
};

const AddLeadModal = () => {
  const { isModalOpen, editingLead, closeModal } = useLeadModal();
  const createLeadMutation = useCreateLeadMutation();
  const updateLeadMutation = useUpdateLeadMutation(editingLead?.id ?? "");
  const [formData, setFormData] = useState<LeadFormValues>(EMPTY_FORM);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    if (editingLead) {
      setFormData({
        name: editingLead.name,
        company: editingLead.company,
        phone: editingLead.phone,
        status: editingLead.status,
        ownerName: editingLead.ownerName,
        notes: editingLead.notes,
      });
      return;
    }

    setFormData(EMPTY_FORM);
  }, [editingLead, isModalOpen]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    if (editingLead) {
      await updateLeadMutation.mutateAsync(formData);
    } else {
      await createLeadMutation.mutateAsync(formData);
    }

    closeModal();
  }

  if (!isModalOpen) {
    return null;
  }

  return (
    <form onSubmit={handleSubmit}>
      <select
        value={formData.ownerName}
        onChange={(event) =>
          setFormData((current) => ({
            ...current,
            ownerName: event.target.value,
          }))
        }
      >
        {PHASE_ONE_OWNER_OPTIONS.map((ownerName) => (
          <option key={ownerName}>{ownerName}</option>
        ))}
      </select>
    </form>
  );
};

export default AddLeadModal;
```

- [ ] **Step 5: Run tests and lint**

Run: `npm run test -- src/contexts/LeadContext.test.tsx && npm run lint`
Expected: PASS for the modal context test and no ESLint errors.

- [ ] **Step 6: Commit**

```bash
git add src/contexts/LeadContext.tsx src/contexts/LeadContext.test.tsx src/components/AddLeadModal.tsx
git commit -m "refactor: separate lead modal state from data queries"
```

### Task 5: Migrate Screens To Query Hooks And Remove Browser-Reset Behavior

**Files:**
- Modify: `src/components/AppLayout.tsx`
- Modify: `src/screens/Leads.tsx`
- Modify: `src/screens/LeadDetail.tsx`
- Modify: `src/screens/Dashboard.tsx`
- Modify: `src/screens/SaleGuru.tsx`
- Create: `src/screens/LeadDetail.test.tsx`

- [ ] **Step 1: Write the failing lead detail screen test**

```tsx
// src/screens/LeadDetail.test.tsx
import { render, screen } from "@testing-library/react";
import LeadDetail from "@/screens/LeadDetail";

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "missing-id" }),
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/hooks/use-leads-query", () => ({
  useLeadQuery: () => ({
    data: null,
    isLoading: false,
  }),
}));

describe("LeadDetail", () => {
  it("renders the empty state when the lead does not exist", () => {
    render(<LeadDetail />);
    expect(screen.getByText("Không tìm thấy khách hàng")).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- src/screens/LeadDetail.test.tsx`
Expected: FAIL because `LeadDetail` still depends on `useLeads`.

- [ ] **Step 3: Update `AppLayout`, `Leads`, and `LeadDetail`**

```tsx
// src/components/AppLayout.tsx
import { useLeadModal } from "@/contexts/LeadContext";

const AppLayout = ({ children }: { children: React.ReactNode }) => {
  const { openModal } = useLeadModal();
  // keep the rest of the layout unchanged
};
```

```tsx
// src/screens/Leads.tsx
import { useLeadModal } from "@/contexts/LeadContext";
import { formatLeadLastContact, getLeadStatusClass } from "@/lib/leads/presentation";
import { useDeleteLeadMutation, useLeadsQuery } from "@/hooks/use-leads-query";

const Leads = () => {
  const { data: leads = [], isLoading } = useLeadsQuery();
  const deleteLeadMutation = useDeleteLeadMutation();
  const { openModal } = useLeadModal();

  async function handleDelete(id: string) {
    if (!window.confirm("Bạn có chắc muốn xóa khách hàng này?")) {
      return;
    }

    await deleteLeadMutation.mutateAsync(id);
  }

  if (isLoading) {
    return <div className="text-sm text-on-surface-variant">Đang tải khách hàng...</div>;
  }

  return leads.map((lead) => (
    <span key={lead.id} className={getLeadStatusClass(lead.status)}>
      {formatLeadLastContact(lead.lastContactAt)}
    </span>
  ));
};
```

```tsx
// src/screens/LeadDetail.tsx
import { useLeadQuery } from "@/hooks/use-leads-query";
import { formatLeadLastContact, getLeadStatusClass } from "@/lib/leads/presentation";

const LeadDetail = () => {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { data: lead, isLoading } = useLeadQuery(id);

  if (isLoading) {
    return <div className="p-20 text-center">Đang tải khách hàng...</div>;
  }

  if (!lead) {
    return <div>Không tìm thấy khách hàng</div>;
  }

  return (
    <div>
      <span className={getLeadStatusClass(lead.status)}>{lead.status}</span>
      <span>{formatLeadLastContact(lead.lastContactAt)}</span>
    </div>
  );
};
```

- [ ] **Step 4: Update `Dashboard` and `SaleGuru`, and remove the reset button**

```tsx
// src/screens/Dashboard.tsx
import { useLeadsQuery } from "@/hooks/use-leads-query";
import { formatLeadLastContact, getLeadStatusClass } from "@/lib/leads/presentation";

const Dashboard = () => {
  const { data: leads = [], isLoading } = useLeadsQuery();

  if (isLoading) {
    return <div className="text-sm text-on-surface-variant">Đang tải dashboard...</div>;
  }

  const activities = leads.slice(0, 4).map((lead) => ({
    name: lead.ownerName,
    action: `Đã cập nhật trạng thái (${lead.status}) cho`,
    target: lead.name,
    time: formatLeadLastContact(lead.lastContactAt),
    statusClass: getLeadStatusClass(lead.status),
  }));

  return (
    <div>
      {activities.map((activity) => (
        <p key={`${activity.name}-${activity.target}`}>{activity.action}</p>
      ))}
    </div>
  );
};
```

```tsx
// src/screens/SaleGuru.tsx
import { useLeadsQuery } from "@/hooks/use-leads-query";

const SaleGuru = () => {
  const { data: leads = [], isLoading } = useLeadsQuery();

  if (isLoading) {
    return <div className="text-sm text-on-surface-variant">Đang tải dữ liệu AI...</div>;
  }

  return (
    <select>
      {leads.map((lead) => (
        <option key={lead.id} value={lead.id}>
          {lead.name} - {lead.company || "Cá nhân"}
        </option>
      ))}
    </select>
  );
};
```

- [ ] **Step 5: Run targeted tests, then full app verification**

Run: `npm run test -- src/screens/LeadDetail.test.tsx && npm run lint && npm run build`
Expected: PASS for the component test, no lint errors, and a successful Next.js production build.

- [ ] **Step 6: Commit**

```bash
git add src/components/AppLayout.tsx src/screens/Leads.tsx src/screens/LeadDetail.tsx src/screens/Dashboard.tsx src/screens/SaleGuru.tsx src/screens/LeadDetail.test.tsx
git commit -m "feat: move crm screens to supabase queries"
```

### Task 6: Add Supabase Server Clients, Profiles Schema, And Permission Helpers For Phase 2

**Files:**
- Create: `src/lib/supabase/server.ts`
- Create: `src/lib/supabase/middleware.ts`
- Create: `src/lib/auth/get-session-profile.ts`
- Create: `src/lib/auth/permissions.ts`
- Create: `src/lib/auth/permissions.test.ts`
- Modify: `src/lib/supabase/database.types.ts`
- Create: `supabase/migrations/202604220002_profiles_auth.sql`
- Create: `middleware.ts`

- [ ] **Step 1: Write the failing permission test**

```ts
// src/lib/auth/permissions.test.ts
import { canAssignOwner, canManageLead, isLeader } from "@/lib/auth/permissions";

describe("auth permissions", () => {
  it("treats leader as the global manager", () => {
    expect(isLeader({ role: "leader" })).toBe(true);
    expect(canManageLead({ role: "leader" }, "someone-else")).toBe(true);
    expect(canAssignOwner({ role: "leader" })).toBe(true);
  });

  it("limits sales to their own ownership", () => {
    expect(isLeader({ role: "sales" })).toBe(false);
    expect(canManageLead({ id: "sales-1", role: "sales" }, "sales-1")).toBe(true);
    expect(canManageLead({ id: "sales-1", role: "sales" }, "sales-2")).toBe(false);
    expect(canAssignOwner({ role: "sales" })).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- src/lib/auth/permissions.test.ts`
Expected: FAIL with `Cannot find module '@/lib/auth/permissions'`.

- [ ] **Step 3: Extend database types and add permission helpers**

```ts
// src/lib/supabase/database.types.ts
export type Database = {
  public: {
    Tables: {
      leads: {
        Row: {
          id: string;
          name: string;
          company: string;
          phone: string;
          status: string;
          notes: string;
          owner_name: string;
          owner_id: string | null;
          created_by: string | null;
          last_contact_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          company?: string;
          phone: string;
          status: string;
          notes?: string;
          owner_name: string;
          owner_id?: string | null;
          created_by?: string | null;
          last_contact_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["leads"]["Insert"]>;
      };
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: "leader" | "sales";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role?: "leader" | "sales";
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
      };
    };
  };
};
```

```ts
// src/lib/auth/permissions.ts
export type SessionProfile = {
  id?: string;
  role: "leader" | "sales";
};

export function isLeader(profile: SessionProfile) {
  return profile.role === "leader";
}

export function canManageLead(profile: SessionProfile, ownerId: string | null) {
  return profile.role === "leader" || profile.id === ownerId;
}

export function canAssignOwner(profile: SessionProfile) {
  return profile.role === "leader";
}
```

- [ ] **Step 4: Add server and middleware Supabase clients plus the profiles migration**

```ts
// src/lib/supabase/server.ts
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

export function createSupabaseServerClient() {
  const cookieStore = cookies();
  const { url, anonKey } = getSupabaseEnv();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll() {},
    },
  });
}
```

```ts
// src/lib/supabase/middleware.ts
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseEnv } from "@/lib/supabase/env";

export async function updateSupabaseSession(request: NextRequest) {
  const response = NextResponse.next({ request });
  const { url, anonKey } = getSupabaseEnv();

  const supabase = createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookies) {
        cookies.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  await supabase.auth.getUser();

  return response;
}
```

```ts
// src/lib/auth/get-session-profile.ts
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getSessionProfile() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (error) {
    throw error;
  }

  return profile;
}
```

```ts
// middleware.ts
import type { NextRequest } from "next/server";
import { updateSupabaseSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSupabaseSession(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
```

```sql
-- supabase/migrations/202604220002_profiles_auth.sql
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'sales' check (role in ('leader', 'sales')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'sales'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();
```

- [ ] **Step 5: Run tests and lint**

Run: `npm run test -- src/lib/auth/permissions.test.ts && npm run lint`
Expected: PASS for the permissions test and no ESLint errors.

- [ ] **Step 6: Commit**

```bash
git add src/lib/supabase/server.ts src/lib/supabase/middleware.ts src/lib/auth/get-session-profile.ts src/lib/auth/permissions.ts src/lib/auth/permissions.test.ts src/lib/supabase/database.types.ts supabase/migrations/202604220002_profiles_auth.sql middleware.ts
git commit -m "feat: add supabase auth server foundation"
```

### Task 7: Protect App Routes And Replace Mock Login With Email/Password Auth

**Files:**
- Modify: `src/screens/Login.tsx`
- Modify: `src/app/(app)/layout.tsx`
- Modify: `src/components/AppLayout.tsx`
- Create: `src/screens/Login.test.tsx`

- [ ] **Step 1: Write the failing login test**

```tsx
// src/screens/Login.test.tsx
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Login from "@/screens/Login";

const replace = vi.fn();
const signInWithPassword = vi.fn().mockResolvedValue({ error: null });

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
}));

vi.mock("@/lib/supabase/browser", () => ({
  getSupabaseBrowserClient: () => ({
    auth: {
      signInWithPassword,
    },
  }),
}));

describe("Login", () => {
  it("signs in with email and password, then redirects to dashboard", async () => {
    const user = userEvent.setup();
    render(<Login />);

    await user.type(screen.getByLabelText("Email Address"), "leader@example.com");
    await user.type(screen.getByLabelText("Password"), "secret123");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "leader@example.com",
      password: "secret123",
    });
    expect(replace).toHaveBeenCalledWith("/dashboard");
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- src/screens/Login.test.tsx`
Expected: FAIL because the current login screen only does `router.push("/dashboard")`.

- [ ] **Step 3: Guard the `(app)` route group on the server**

```tsx
// src/app/(app)/layout.tsx
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import AppLayout from "@/components/AppLayout";
import { getSessionProfile } from "@/lib/auth/get-session-profile";

export default async function AppGroupLayout({
  children,
}: {
  children: ReactNode;
}) {
  const profile = await getSessionProfile();

  if (!profile) {
    redirect("/login");
  }

  return <AppLayout profile={profile}>{children}</AppLayout>;
}
```

- [ ] **Step 4: Update `AppLayout` and `Login`**

```tsx
// src/components/AppLayout.tsx
"use client";

import { useLeadModal } from "@/contexts/LeadContext";
import type { Database } from "@/lib/supabase/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

const AppLayout = ({
  children,
  profile,
}: {
  children: React.ReactNode;
  profile: Profile;
}) => {
  const { openModal } = useLeadModal();

  return (
    <div>
      <div>{profile.full_name}</div>
      <div>{profile.role === "leader" ? "Leader" : "Sales"}</div>
      {children}
    </div>
  );
};

export default AppLayout;
```

```tsx
// src/screens/Login.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

const Login = () => {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setIsSubmitting(false);

    if (error) {
      setErrorMessage("Đăng nhập thất bại. Vui lòng kiểm tra email và mật khẩu.");
      return;
    }

    router.replace("/dashboard");
  }

  return (
    <form onSubmit={handleSubmit}>
      <label htmlFor="email">Email Address</label>
      <input id="email" value={email} onChange={(event) => setEmail(event.target.value)} />
      <label htmlFor="password">Password</label>
      <input id="password" value={password} onChange={(event) => setPassword(event.target.value)} />
      {errorMessage ? <p>{errorMessage}</p> : null}
      <button type="submit" disabled={isSubmitting}>Sign in</button>
    </form>
  );
};

export default Login;
```

- [ ] **Step 5: Run tests and full app verification**

Run: `npm run test -- src/screens/Login.test.tsx && npm run lint && npm run build`
Expected: PASS for the login test, no lint errors, and a successful production build.

- [ ] **Step 6: Commit**

```bash
git add src/screens/Login.tsx src/screens/Login.test.tsx src/app/(app)/layout.tsx src/components/AppLayout.tsx
git commit -m "feat: add authenticated app shell"
```

### Task 8: Migrate Ownership To Profiles, Add RLS, And Update Owner UI

**Files:**
- Create: `src/lib/profiles/api.ts`
- Create: `src/hooks/use-profiles-query.ts`
- Modify: `src/lib/leads/types.ts`
- Modify: `src/lib/leads/api.ts`
- Modify: `src/components/AddLeadModal.tsx`
- Modify: `src/components/AppLayout.tsx`
- Modify: `src/screens/Leads.tsx`
- Modify: `src/screens/LeadDetail.tsx`
- Create: `supabase/migrations/202604220003_lead_ownership_rls.sql`
- Create: `src/lib/profiles/api.test.ts`

- [ ] **Step 1: Write the failing profile API test**

```ts
// src/lib/profiles/api.test.ts
import { toOwnerOptions } from "@/lib/profiles/api";

describe("profile api helpers", () => {
  it("maps profiles into owner options sorted by full name", () => {
    expect(
      toOwnerOptions([
        { id: "2", email: "b@example.com", full_name: "Nguyễn Minh", role: "sales", created_at: "", updated_at: "" },
        { id: "1", email: "a@example.com", full_name: "Lê Thu Thảo", role: "leader", created_at: "", updated_at: "" },
      ]),
    ).toEqual([
      { label: "Lê Thu Thảo", value: "1" },
      { label: "Nguyễn Minh", value: "2" },
    ]);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `npm run test -- src/lib/profiles/api.test.ts`
Expected: FAIL with `Cannot find module '@/lib/profiles/api'`.

- [ ] **Step 3: Add profile query helpers and update lead types**

```ts
// src/lib/profiles/api.ts
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { Database } from "@/lib/supabase/database.types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export function toOwnerOptions(profiles: Profile[]) {
  return [...profiles]
    .sort((left, right) => left.full_name.localeCompare(right.full_name, "vi"))
    .map((profile) => ({
      label: profile.full_name,
      value: profile.id,
    }));
}

export async function listProfiles() {
  const supabase = getSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .order("full_name", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}
```

```ts
// src/hooks/use-profiles-query.ts
import { useQuery } from "@tanstack/react-query";
import { listProfiles } from "@/lib/profiles/api";

export function useProfilesQuery() {
  return useQuery({
    queryKey: ["profiles"],
    queryFn: listProfiles,
  });
}
```

```ts
// src/lib/leads/types.ts
export type Lead = {
  id: string;
  name: string;
  company: string;
  phone: string;
  status: LeadStatus;
  notes: string;
  ownerId: string | null;
  ownerName: string;
  lastContactAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LeadFormValues = {
  name: string;
  company: string;
  phone: string;
  status: LeadStatus;
  notes: string;
  ownerId: string;
  ownerName: string;
};
```

- [ ] **Step 4: Add the ownership migration and RLS policies**

```sql
-- supabase/migrations/202604220003_lead_ownership_rls.sql
alter table public.leads
  add column if not exists owner_id uuid references public.profiles(id),
  add column if not exists created_by uuid references public.profiles(id);

drop policy if exists phase1_anon_manage_leads on public.leads;

do $$
begin
  if exists (
    select 1
    from public.leads lead
    left join public.profiles profile
      on profile.full_name = lead.owner_name
    where profile.id is null
  ) then
    raise exception 'Cannot backfill owner_id because one or more owner_name values do not match profiles.full_name';
  end if;
end;
$$;

update public.leads lead
set owner_id = profile.id,
    created_by = coalesce(lead.created_by, profile.id)
from public.profiles profile
where profile.full_name = lead.owner_name;

alter table public.leads
  alter column owner_id set not null,
  alter column created_by set not null;

alter table public.leads enable row level security;
alter table public.profiles enable row level security;

create or replace function public.current_profile_role()
returns text
language sql
stable
as $$
  select role from public.profiles where id = auth.uid()
$$;

create policy "profiles_self_or_leader_select"
on public.profiles
for select
using (id = auth.uid() or public.current_profile_role() = 'leader');

create policy "leader_all_leads"
on public.leads
for all
using (public.current_profile_role() = 'leader')
with check (public.current_profile_role() = 'leader');

create policy "sales_own_leads"
on public.leads
for all
using (owner_id = auth.uid())
with check (owner_id = auth.uid());
```

- [ ] **Step 5: Update lead mapping and owner selection UI**

```ts
// src/lib/leads/api.ts
export function mapLeadRowToLead(row: LeadRow): Lead {
  return {
    id: row.id,
    name: row.name,
    company: row.company,
    phone: row.phone,
    status: row.status as Lead["status"],
    notes: row.notes,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    lastContactAt: row.last_contact_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toLeadInsertPayload(values: LeadFormValues): LeadInsert {
  return {
    name: values.name,
    company: values.company || "",
    phone: values.phone,
    status: values.status,
    notes: values.notes,
    owner_name: values.ownerName,
    owner_id: values.ownerId,
    created_by: values.ownerId,
    last_contact_at: new Date().toISOString(),
  };
}
```

```tsx
// src/components/AddLeadModal.tsx
import { useProfilesQuery } from "@/hooks/use-profiles-query";
import { canAssignOwner } from "@/lib/auth/permissions";
import { toOwnerOptions } from "@/lib/profiles/api";

const AddLeadModal = ({ profile }: { profile: { id: string; role: "leader" | "sales" } }) => {
  const { data: profiles = [] } = useProfilesQuery();
  const ownerOptions = toOwnerOptions(profiles);
  const canChooseOwner = canAssignOwner(profile);

  useEffect(() => {
    if (!canChooseOwner) {
      const selfProfile = profiles.find((item) => item.id === profile.id);
      if (selfProfile) {
        setFormData((current) => ({
          ...current,
          ownerId: selfProfile.id,
          ownerName: selfProfile.full_name,
        }));
      }
    }
  }, [canChooseOwner, profile.id, profiles]);

  return (
    <select
      disabled={!canChooseOwner}
      value={formData.ownerId}
      onChange={(event) => {
        const selected = profiles.find((item) => item.id === event.target.value);
        if (!selected) return;

        setFormData((current) => ({
          ...current,
          ownerId: selected.id,
          ownerName: selected.full_name,
        }));
      }}
    >
      {ownerOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
};
```

```tsx
// src/components/AppLayout.tsx
<AddLeadModal profile={profile} />
```

- [ ] **Step 6: Run tests, lint, and build**

Run: `npm run test -- src/lib/profiles/api.test.ts && npm run lint && npm run build`
Expected: PASS for the profile helper test, no lint errors, and a successful production build.

- [ ] **Step 7: Commit**

```bash
git add src/lib/profiles/api.ts src/lib/profiles/api.test.ts src/hooks/use-profiles-query.ts src/lib/leads/types.ts src/lib/leads/api.ts src/components/AddLeadModal.tsx src/components/AppLayout.tsx src/screens/Leads.tsx src/screens/LeadDetail.tsx supabase/migrations/202604220003_lead_ownership_rls.sql
git commit -m "feat: add profile-based ownership and rls"
```

### Task 9: End-To-End Verification And Docs Cleanup

**Files:**
- Modify: `docs/superpowers/specs/2026-04-22-supabase-integration-design.md`
- Modify: `docs/superpowers/plans/2026-04-22-supabase-integration-plan.md`

- [ ] **Step 1: Re-read the spec and confirm every requirement landed in code**

```md
- Phase 1 Supabase CRUD replaces `localStorage`
- Direct lead detail fetch works on refresh
- Dashboard reset button no longer clears browser storage
- Email/password auth works
- `leader` can see all leads
- `sales` can only manage owned leads
- Owner selection is profile-backed in phase 2
```

- [ ] **Step 2: Run the full verification suite**

Run: `npm run test && npm run lint && npm run build`
Expected: all tests pass, ESLint passes, and the Next.js production build succeeds.

- [ ] **Step 3: Run a manual smoke test in development**

Run: `npm run dev`
Expected: the app starts on the local Next.js dev server, `/login` signs in with a valid Supabase account, `/dashboard` loads persisted leads from Supabase, and a sales user cannot open another user's lead after RLS is active.

- [ ] **Step 4: Update the docs if the implementation differs in any small but intentional way**

```md
## Verification Notes

- Keep `owner_name` as a compatibility column only until the team confirms all existing rows have valid `owner_id`.
- If the middleware matcher changes, update both the spec and this plan so route protection stays aligned with the code.
```

- [ ] **Step 5: Commit**

```bash
git add docs/superpowers/specs/2026-04-22-supabase-integration-design.md docs/superpowers/plans/2026-04-22-supabase-integration-plan.md
git commit -m "docs: finalize supabase rollout verification notes"
```

## Verification Notes

- Phase 1 used the explicit temporary anon RLS policy `phase1_anon_manage_leads`, and the phase 2 migration removes it.
- The phase 2 ownership migration adds the trigger that syncs `owner_name` from `owner_id` and keeps `created_by` immutable after insert.
- The admin bootstrap migration adds `public.promote_user_to_leader(email)`. Apply migrations with `npx supabase db push`, create the Auth user in Supabase, then run `select public.promote_user_to_leader('admin@example.com');`.
- Accepted follow-up: login still does not preserve the deep-link `next` destination.
- Residual gap: there are no automated SQL/RLS regression tests yet; those policies were validated by code review and migration review only.
- Local verification may show a Node engine warning if Node 20 is used while the package requires Node >=22.
