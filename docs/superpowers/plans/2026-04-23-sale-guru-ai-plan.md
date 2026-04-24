# Sale Guru AI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a real `Sale Guru AI` flow that generates personalized sales scripts from lead data via OpenRouter, stores immutable generation snapshots in Supabase, and displays per-lead history in the existing Next.js app.

**Architecture:** Keep generation server-first. The client sends only `leadId` and `stage` to a Next.js route handler; the server loads the lead through the authenticated Supabase session, builds the prompt, calls OpenRouter, validates the JSON response, persists an immutable snapshot, and returns the saved record. Read-side history stays on the existing browser-query pattern with Supabase and React Query.

**Tech Stack:** Next.js App Router, TypeScript, Supabase SSR/browser clients, Supabase RLS + SQL migrations, React Query, Zod, Vitest, Testing Library

---

## File Map

### Database and generated types

- Create: `supabase/migrations/202604230004_sale_guru_ai_generations.sql`
- Modify: `src/lib/supabase/database.types.ts`

### Sale Guru domain

- Create: `src/lib/sale-guru/types.ts`
- Create: `src/lib/sale-guru/schema.ts`
- Create: `src/lib/sale-guru/context.ts`
- Create: `src/lib/sale-guru/prompt.ts`
- Create: `src/lib/sale-guru/openrouter.ts`
- Create: `src/lib/sale-guru/api.ts`
- Create: `src/lib/sale-guru/prompt.test.ts`
- Create: `src/lib/sale-guru/schema.test.ts`
- Create: `src/lib/sale-guru/api.test.ts`

### API route and env

- Create: `src/app/api/sale-guru/generate/route.ts`
- Create: `src/app/api/sale-guru/generate/route.test.ts`
- Modify: `src/lib/supabase/env.ts`
- Modify: `src/lib/supabase/env.test.ts`

### Frontend query and screen

- Create: `src/hooks/use-sale-guru-query.ts`
- Modify: `src/screens/SaleGuru.tsx`
- Create: `src/screens/SaleGuru.test.tsx`

## Shared Constants

Keep these values consistent across request validation, DB check constraints, UI pills, and prompt builder:

```ts
export const SALE_GURU_STAGES = [
  "Tiếp cận",
  "Chăm sóc",
  "Xử lý từ chối",
  "Tư vấn",
  "Chốt",
] as const;

export type SaleGuruStage = (typeof SALE_GURU_STAGES)[number];
```

## Task 1: Add the database table and generated TypeScript surface

**Files:**
- Create: `supabase/migrations/202604230004_sale_guru_ai_generations.sql`
- Modify: `src/lib/supabase/database.types.ts`
- Test: SQL verification via `supabase db reset` or `supabase db push --dry-run`

- [ ] **Step 1: Write the migration for immutable AI generations**

```sql
create table if not exists public.ai_script_generations (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  stage text not null check (stage in ('Tiếp cận', 'Chăm sóc', 'Xử lý từ chối', 'Tư vấn', 'Chốt')),
  prompt_version text not null default 'v1',
  input_snapshot jsonb not null,
  output_script jsonb not null,
  model text not null,
  provider text not null default 'openrouter',
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists ai_script_generations_lead_created_at_idx
  on public.ai_script_generations (lead_id, created_at desc);

create index if not exists ai_script_generations_created_by_created_at_idx
  on public.ai_script_generations (created_by, created_at desc);

alter table public.ai_script_generations enable row level security;

drop policy if exists ai_script_generations_select_visible_leads on public.ai_script_generations;
create policy ai_script_generations_select_visible_leads
on public.ai_script_generations
for select
to authenticated
using (
  exists (
    select 1
    from public.leads
    where leads.id = ai_script_generations.lead_id
  )
);

drop policy if exists ai_script_generations_insert_visible_leads on public.ai_script_generations;
create policy ai_script_generations_insert_visible_leads
on public.ai_script_generations
for insert
to authenticated
with check (
  created_by = auth.uid()
  and exists (
    select 1
    from public.leads
    where leads.id = ai_script_generations.lead_id
  )
);
```

- [ ] **Step 2: Dry-run the migration locally**

Run: `npx supabase db push --dry-run`

Expected: the new `ai_script_generations` table and policies appear without SQL syntax errors.

- [ ] **Step 3: Extend `database.types.ts` for the new table**

```ts
ai_script_generations: {
  Row: {
    id: string;
    lead_id: string;
    stage: "Tiếp cận" | "Chăm sóc" | "Xử lý từ chối" | "Tư vấn" | "Chốt";
    prompt_version: string;
    input_snapshot: Json;
    output_script: Json;
    model: string;
    provider: string;
    created_by: string;
    created_at: string;
  };
  Insert: {
    id?: string;
    lead_id: string;
    stage: "Tiếp cận" | "Chăm sóc" | "Xử lý từ chối" | "Tư vấn" | "Chốt";
    prompt_version?: string;
    input_snapshot: Json;
    output_script: Json;
    model: string;
    provider?: string;
    created_by: string;
    created_at?: string;
  };
  Update: Partial<Database["public"]["Tables"]["ai_script_generations"]["Insert"]>;
};
```

- [ ] **Step 4: Typecheck the generated table surface**

Run: `npx tsc --noEmit`

Expected: PASS with no missing `ai_script_generations` table type errors.

- [ ] **Step 5: Commit the schema step**

```bash
git add supabase/migrations/202604230004_sale_guru_ai_generations.sql src/lib/supabase/database.types.ts
git commit -m "feat: add sale guru ai generations schema"
```

## Task 2: Add Sale Guru domain types, validation, and prompt building

**Files:**
- Create: `src/lib/sale-guru/types.ts`
- Create: `src/lib/sale-guru/schema.ts`
- Create: `src/lib/sale-guru/context.ts`
- Create: `src/lib/sale-guru/prompt.ts`
- Create: `src/lib/sale-guru/prompt.test.ts`
- Create: `src/lib/sale-guru/schema.test.ts`

- [ ] **Step 1: Write the failing schema validation tests**

```ts
import { describe, expect, it } from "vitest";

import { saleGuruScriptSchema } from "@/lib/sale-guru/schema";

describe("saleGuruScriptSchema", () => {
  it("accepts a valid normalized script", () => {
    expect(() =>
      saleGuruScriptSchema.parse({
        openingMessage: "Chào anh Nam, em thấy bên ACME đang cần chuẩn hóa pipeline.",
        spinQuestions: {
          situation: ["Hiện tại team đang xử lý lead bằng cách nào?"],
          problem: ["Điểm nghẽn lớn nhất trong follow-up là gì?"],
          implication: ["Nếu tiếp tục như hiện tại thì tỷ lệ rơi lead ảnh hưởng ra sao?"],
          needPayoff: ["Nếu team có quy trình rõ hơn thì ưu tiên đầu tiên sẽ là gì?"],
        },
        objectionHandling: [
          {
            objection: "Bên anh chưa ưu tiên lúc này.",
            response: "Mình có thể bắt đầu bằng một bước nhỏ để giảm rủi ro thay đổi.",
            followUpQuestion: "Nếu chỉ thử trên một nhóm nhỏ thì anh thấy vướng nhất ở đâu?",
          },
        ],
        nextSteps: ["Hẹn lịch gọi 20 phút trong tuần này."],
        personalizationNotes: ["Dựa trên problem và currentState của lead."],
        tone: "consultative",
      }),
    ).not.toThrow();
  });

  it("rejects malformed objection items", () => {
    expect(() =>
      saleGuruScriptSchema.parse({
        openingMessage: "x",
        spinQuestions: {
          situation: ["a"],
          problem: ["b"],
          implication: ["c"],
          needPayoff: ["d"],
        },
        objectionHandling: [{ objection: "Thiếu field" }],
        nextSteps: ["e"],
        personalizationNotes: ["f"],
        tone: "warm",
      }),
    ).toThrow();
  });
});
```

- [ ] **Step 2: Implement the shared stage constants and data shapes**

```ts
import type { Lead } from "@/lib/leads/types";

export const SALE_GURU_STAGES = [
  "Tiếp cận",
  "Chăm sóc",
  "Xử lý từ chối",
  "Tư vấn",
  "Chốt",
] as const;

export type SaleGuruStage = (typeof SALE_GURU_STAGES)[number];

export type SaleGuruInputSnapshot = Pick<
  Lead,
  | "id"
  | "name"
  | "company"
  | "phone"
  | "email"
  | "problem"
  | "currentState"
  | "notes"
  | "status"
  | "lastContactAt"
  | "expectedCloseDate"
  | "ownerId"
  | "ownerName"
> & {
  selectedStage: SaleGuruStage;
};

export type SaleGuruScript = {
  openingMessage: string;
  spinQuestions: {
    situation: string[];
    problem: string[];
    implication: string[];
    needPayoff: string[];
  };
  objectionHandling: {
    objection: string;
    response: string;
    followUpQuestion: string;
  }[];
  nextSteps: string[];
  personalizationNotes: string[];
  tone: string;
};
```

- [ ] **Step 3: Implement the Zod schemas and low-context helper**

```ts
import { z } from "zod";

import { SALE_GURU_STAGES } from "@/lib/sale-guru/types";

export const saleGuruStageSchema = z.enum(SALE_GURU_STAGES);

export const saleGuruGenerateRequestSchema = z.object({
  leadId: z.string().uuid(),
  stage: saleGuruStageSchema,
});

export const saleGuruScriptSchema = z.object({
  openingMessage: z.string().min(1),
  spinQuestions: z.object({
    situation: z.array(z.string().min(1)).min(1),
    problem: z.array(z.string().min(1)).min(1),
    implication: z.array(z.string().min(1)).min(1),
    needPayoff: z.array(z.string().min(1)).min(1),
  }),
  objectionHandling: z.array(
    z.object({
      objection: z.string().min(1),
      response: z.string().min(1),
      followUpQuestion: z.string().min(1),
    }),
  ).min(2).max(3),
  nextSteps: z.array(z.string().min(1)).min(1),
  personalizationNotes: z.array(z.string().min(1)).min(1),
  tone: z.string().min(1),
});
```

- [ ] **Step 4: Write the failing prompt tests**

```ts
import { describe, expect, it } from "vitest";

import { buildSaleGuruPrompt, createSaleGuruInputSnapshot } from "@/lib/sale-guru/prompt";
import type { Lead } from "@/lib/leads/types";

const lead: Lead = {
  id: "lead_1",
  name: "Nguyen Van Nam",
  company: "ACME",
  phone: "0900000000",
  email: "nam@acme.vn",
  problem: "Lead bị bỏ quên sau báo giá",
  currentState: "Team sale follow-up bằng spreadsheet",
  source: "Referral",
  status: "Đã báo giá",
  notes: "Khách đang lo về tốc độ phản hồi và quy trình nhắc lịch.",
  ownerId: "user_1",
  ownerName: "Pham Lan",
  lastContactAt: "2026-04-20T10:00:00.000Z",
  expectedCloseDate: "2026-04-28",
  createdAt: "2026-04-01T00:00:00.000Z",
  updatedAt: "2026-04-01T00:00:00.000Z",
};

describe("buildSaleGuruPrompt", () => {
  it("includes lead facts and selected stage", () => {
    const snapshot = createSaleGuruInputSnapshot(lead, "Tư vấn");
    const prompt = buildSaleGuruPrompt(snapshot);

    expect(prompt.user).toContain("Nguyen Van Nam");
    expect(prompt.user).toContain("ACME");
    expect(prompt.user).toContain("Tư vấn");
    expect(prompt.user).toContain("Lead bị bỏ quên sau báo giá");
  });
});
```

- [ ] **Step 5: Implement snapshot creation and prompt building**

```ts
import type { Lead } from "@/lib/leads/types";
import type { SaleGuruInputSnapshot, SaleGuruStage } from "@/lib/sale-guru/types";

export function createSaleGuruInputSnapshot(
  lead: Lead,
  stage: SaleGuruStage,
): SaleGuruInputSnapshot {
  return {
    id: lead.id,
    name: lead.name,
    company: lead.company,
    phone: lead.phone,
    email: lead.email,
    problem: lead.problem,
    currentState: lead.currentState,
    notes: lead.notes,
    status: lead.status,
    lastContactAt: lead.lastContactAt,
    expectedCloseDate: lead.expectedCloseDate,
    ownerId: lead.ownerId,
    ownerName: lead.ownerName,
    selectedStage: stage,
  };
}

export function buildSaleGuruPrompt(snapshot: SaleGuruInputSnapshot) {
  return {
    system: [
      "Bạn là một trợ lý sales B2B/B2C thực chiến.",
      "Viết tiếng Việt tự nhiên, rõ ràng, không sáo rỗng.",
      "Chỉ dùng dữ liệu được cung cấp, không bịa thêm chi tiết doanh nghiệp.",
      "Trả về JSON hợp lệ theo schema được yêu cầu.",
    ].join(" "),
    user: JSON.stringify(
      {
        lead: snapshot,
        outputRules: {
          openingMessage: "string",
          spinQuestions: {
            situation: ["string"],
            problem: ["string"],
            implication: ["string"],
            needPayoff: ["string"],
          },
          objectionHandling: [
            {
              objection: "string",
              response: "string",
              followUpQuestion: "string",
            },
          ],
          nextSteps: ["string"],
          personalizationNotes: ["string"],
          tone: "string",
        },
      },
      null,
      2,
    ),
  };
}
```

- [ ] **Step 6: Run focused unit tests**

Run: `npm run test -- src/lib/sale-guru/schema.test.ts src/lib/sale-guru/prompt.test.ts`

Expected: PASS with 2 test files green.

- [ ] **Step 7: Commit the domain layer**

```bash
git add src/lib/sale-guru/types.ts src/lib/sale-guru/schema.ts src/lib/sale-guru/context.ts src/lib/sale-guru/prompt.ts src/lib/sale-guru/prompt.test.ts src/lib/sale-guru/schema.test.ts
git commit -m "feat: add sale guru prompt and schema layer"
```

## Task 3: Add OpenRouter env handling and persistence helpers

**Files:**
- Modify: `src/lib/supabase/env.ts`
- Modify: `src/lib/supabase/env.test.ts`
- Create: `src/lib/sale-guru/openrouter.ts`
- Create: `src/lib/sale-guru/api.ts`
- Create: `src/lib/sale-guru/api.test.ts`

- [ ] **Step 1: Write failing env tests for OpenRouter config**

```ts
it("returns the configured OpenRouter env", () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
  vi.stubEnv("OPENROUTER_API_KEY", "or-key");
  vi.stubEnv("OPENROUTER_MODEL", "openai/gpt-5-mini");

  expect(getSupabaseEnv()).toEqual({
    supabaseUrl: "https://example.supabase.co",
    supabaseAnonKey: "anon-key",
    openRouterApiKey: "or-key",
    openRouterModel: "openai/gpt-5-mini",
  });
});
```

- [ ] **Step 2: Extend env loading to include server-only OpenRouter values**

```ts
export type SupabaseEnv = {
  supabaseUrl: string;
  supabaseAnonKey: string;
  openRouterApiKey: string;
  openRouterModel: string;
};

function requireEnv(
  name:
    | "NEXT_PUBLIC_SUPABASE_URL"
    | "NEXT_PUBLIC_SUPABASE_ANON_KEY"
    | "OPENROUTER_API_KEY"
    | "OPENROUTER_MODEL",
  value: string | undefined,
) {
  if (!value) {
    throw new Error(`Missing required Supabase env var: ${name}`);
  }

  return value;
}
```

- [ ] **Step 3: Write the failing persistence helper test**

```ts
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/browser", () => ({
  getSupabaseBrowserClient: () => ({
    from: vi.fn(),
  }),
}));

describe("listSaleGuruGenerationsByLead", () => {
  it("orders lead generations newest first", async () => {
    const rows = [{ id: "gen_1", lead_id: "lead_1", stage: "Tư vấn", created_at: "2026-04-23T10:00:00.000Z" }];
    const orderMock = vi.fn().mockResolvedValue({ data: rows, error: null });
    const eqMock = vi.fn(() => ({ order: orderMock }));
    const selectMock = vi.fn(() => ({ eq: eqMock }));
    const fromMock = vi.fn(() => ({ select: selectMock }));

    vi.mocked((await import("@/lib/supabase/browser")).getSupabaseBrowserClient).mockReturnValue({
      from: fromMock,
    } as never);

    const { listSaleGuruGenerationsByLead } = await import("@/lib/sale-guru/api");
    const result = await listSaleGuruGenerationsByLead("lead_1");

    expect(fromMock).toHaveBeenCalledWith("ai_script_generations");
    expect(eqMock).toHaveBeenCalledWith("lead_id", "lead_1");
    expect(result).toHaveLength(1);
  });
});
```

- [ ] **Step 4: Implement the OpenRouter caller and browser-side history API**

```ts
import { getSupabaseEnv } from "@/lib/supabase/env";
import { saleGuruScriptSchema } from "@/lib/sale-guru/schema";

export async function generateSaleGuruScript(prompt: { system: string; user: string }) {
  const { openRouterApiKey, openRouterModel } = getSupabaseEnv();

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${openRouterApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: openRouterModel,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: prompt.system },
        { role: "user", content: prompt.user },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter request failed with status ${response.status}`);
  }

  const payload = await response.json();
  const content = payload.choices?.[0]?.message?.content;
  const parsed = saleGuruScriptSchema.parse(JSON.parse(content));

  return {
    model: payload.model ?? openRouterModel,
    script: parsed,
  };
}
```

```ts
import type { Database } from "@/lib/supabase/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser";

type GenerationRow = Database["public"]["Tables"]["ai_script_generations"]["Row"];

export async function listSaleGuruGenerationsByLead(leadId: string) {
  const { data, error } = await getSupabaseBrowserClient()
    .from("ai_script_generations")
    .select("*")
    .eq("lead_id", leadId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as GenerationRow[];
}
```

- [ ] **Step 5: Run the focused tests**

Run: `npm run test -- src/lib/supabase/env.test.ts src/lib/sale-guru/api.test.ts`

Expected: PASS with env and history API tests green.

- [ ] **Step 6: Commit the infrastructure layer**

```bash
git add src/lib/supabase/env.ts src/lib/supabase/env.test.ts src/lib/sale-guru/openrouter.ts src/lib/sale-guru/api.ts src/lib/sale-guru/api.test.ts
git commit -m "feat: add sale guru openrouter and api helpers"
```

## Task 4: Implement the authenticated generation route

**Files:**
- Create: `src/app/api/sale-guru/generate/route.ts`
- Create: `src/app/api/sale-guru/generate/route.test.ts`
- Modify: `src/lib/sale-guru/api.ts`

- [ ] **Step 1: Write the failing route tests**

```ts
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth/get-session-profile", () => ({
  getSessionProfile: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(),
}));

vi.mock("@/lib/sale-guru/openrouter", () => ({
  generateSaleGuruScript: vi.fn(),
}));

describe("POST /api/sale-guru/generate", () => {
  it("returns 401 when the user is not authenticated", async () => {
    const { POST } = await import("@/app/api/sale-guru/generate/route");
    const response = await POST(
      new Request("http://localhost/api/sale-guru/generate", {
        method: "POST",
        body: JSON.stringify({ leadId: crypto.randomUUID(), stage: "Tư vấn" }),
      }),
    );

    expect(response.status).toBe(401);
  });
});
```

- [ ] **Step 2: Implement the route with strict validation**

```ts
import { NextResponse } from "next/server";

import { getSessionProfile } from "@/lib/auth/get-session-profile";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { saleGuruGenerateRequestSchema } from "@/lib/sale-guru/schema";
import { createSaleGuruInputSnapshot, buildSaleGuruPrompt } from "@/lib/sale-guru/prompt";
import { generateSaleGuruScript } from "@/lib/sale-guru/openrouter";

export async function POST(request: Request) {
  const profile = await getSessionProfile();

  if (!profile) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = saleGuruGenerateRequestSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid request" }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: lead, error: leadError } = await supabase
    .from("leads")
    .select("*")
    .eq("id", parsed.data.leadId)
    .maybeSingle();

  if (leadError) {
    return NextResponse.json({ message: leadError.message }, { status: 500 });
  }

  if (!lead) {
    return NextResponse.json({ message: "Lead not found" }, { status: 404 });
  }

  const snapshot = createSaleGuruInputSnapshot(
    {
      id: lead.id,
      name: lead.name,
      company: lead.company,
      phone: lead.phone,
      email: lead.email,
      problem: lead.problem,
      currentState: lead.current_state,
      source: lead.source,
      status: lead.status,
      notes: lead.notes,
      ownerId: lead.owner_id,
      ownerName: lead.owner_name,
      lastContactAt: lead.last_contact_at,
      expectedCloseDate: lead.expected_close_date,
      createdAt: lead.created_at,
      updatedAt: lead.updated_at,
    },
    parsed.data.stage,
  );

  const result = await generateSaleGuruScript(buildSaleGuruPrompt(snapshot));

  const { data: saved, error: insertError } = await supabase
    .from("ai_script_generations")
    .insert({
      lead_id: lead.id,
      stage: parsed.data.stage,
      prompt_version: "v1",
      input_snapshot: snapshot,
      output_script: result.script,
      model: result.model,
      provider: "openrouter",
      created_by: profile.id,
    })
    .select("*")
    .single();

  if (insertError) {
    return NextResponse.json({ message: insertError.message }, { status: 500 });
  }

  return NextResponse.json({ generation: saved }, { status: 200 });
}
```

- [ ] **Step 3: Add one malformed-output retry before failing**

```ts
async function generateWithSingleRetry(prompt: { system: string; user: string }) {
  try {
    return await generateSaleGuruScript(prompt);
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("JSON")) {
      throw error;
    }

    return generateSaleGuruScript({
      ...prompt,
      system: `${prompt.system} Trả về JSON hợp lệ tuyệt đối, không thêm markdown, không thêm prose.`,
    });
  }
}
```

- [ ] **Step 4: Run route tests**

Run: `npm run test -- src/app/api/sale-guru/generate/route.test.ts`

Expected: PASS with at least unauthenticated, not-found, and success cases green.

- [ ] **Step 5: Commit the route**

```bash
git add src/app/api/sale-guru/generate/route.ts src/app/api/sale-guru/generate/route.test.ts src/lib/sale-guru/api.ts
git commit -m "feat: add sale guru generation route"
```

## Task 5: Add generation history query hooks

**Files:**
- Create: `src/hooks/use-sale-guru-query.ts`
- Modify: `src/lib/sale-guru/api.ts`
- Test: `src/lib/sale-guru/api.test.ts`

- [ ] **Step 1: Write the failing hook smoke test through API mocks**

```ts
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/sale-guru/api", () => ({
  listSaleGuruGenerationsByLead: vi.fn().mockResolvedValue([{ id: "gen_1" }]),
}));

describe("useSaleGuruGenerationsQuery", () => {
  it("loads generations for a lead", async () => {
    const client = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useSaleGuruGenerationsQuery("lead_1"), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Implement the dedicated query keys and hooks**

```ts
"use client";

import { useQuery } from "@tanstack/react-query";

import { listSaleGuruGenerationsByLead } from "@/lib/sale-guru/api";

export const saleGuruKeys = {
  all: ["sale-guru-generations"] as const,
  byLead: (leadId: string) => ["sale-guru-generations", leadId] as const,
};

export function useSaleGuruGenerationsQuery(leadId: string) {
  return useQuery({
    queryKey: saleGuruKeys.byLead(leadId),
    queryFn: () => listSaleGuruGenerationsByLead(leadId),
    enabled: Boolean(leadId),
  });
}
```

- [ ] **Step 3: Add a client helper for route submission**

```ts
import type { SaleGuruStage } from "@/lib/sale-guru/types";

export async function requestSaleGuruGeneration(input: {
  leadId: string;
  stage: SaleGuruStage;
}) {
  const response = await fetch("/api/sale-guru/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const payload = await response.json();

  if (!response.ok) {
    throw new Error(payload.message ?? "Không sinh được kịch bản");
  }

  return payload.generation;
}
```

- [ ] **Step 4: Run focused tests**

Run: `npm run test -- src/lib/sale-guru/api.test.ts`

Expected: PASS with browser history API and route submit helper coverage green.

- [ ] **Step 5: Commit the query layer**

```bash
git add src/hooks/use-sale-guru-query.ts src/lib/sale-guru/api.ts src/lib/sale-guru/api.test.ts
git commit -m "feat: add sale guru query hooks"
```

## Task 6: Refactor the Sale Guru screen to use the real flow

**Files:**
- Modify: `src/screens/SaleGuru.tsx`
- Create: `src/screens/SaleGuru.test.tsx`

- [ ] **Step 1: Write the failing screen test for generation flow**

```ts
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/hooks/use-leads-query", () => ({
  useLeadsQuery: () => ({
    data: [
      {
        id: "lead_1",
        name: "Nguyen Van Nam",
        company: "ACME",
        phone: "0900000000",
        email: "nam@acme.vn",
        problem: "Lead bị bỏ quên",
        currentState: "Spreadsheet",
        source: "Referral",
        status: "Đã báo giá",
        notes: "Khách phản hồi chậm sau báo giá",
        ownerId: "user_1",
        ownerName: "Pham Lan",
        lastContactAt: "2026-04-20T10:00:00.000Z",
        expectedCloseDate: "2026-04-28",
        createdAt: "2026-04-01T00:00:00.000Z",
        updatedAt: "2026-04-01T00:00:00.000Z",
      },
    ],
    isPending: false,
    isError: false,
  }),
}));

vi.mock("@/hooks/use-sale-guru-query", () => ({
  useSaleGuruGenerationsQuery: () => ({
    data: [],
    isPending: false,
    isError: false,
  }),
}));

describe("SaleGuru", () => {
  it("shows generated blocks after clicking generate", async () => {
    render(<SaleGuru />);

    await userEvent.click(screen.getByRole("button", { name: /sinh kịch bản/i }));

    expect(await screen.findByText(/Mẫu mở đầu/i)).toBeInTheDocument();
    expect(screen.getByText(/Xử lý từ chối/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Replace the mock screen state with real request + history state**

```ts
const [selectedLeadId, setSelectedLeadId] = useState("");
const [selectedStage, setSelectedStage] = useState<SaleGuruStage>("Chăm sóc");
const [activeGeneration, setActiveGeneration] = useState<GenerationRow | null>(null);
const [isGenerating, setIsGenerating] = useState(false);

const { data: leads = [] } = useLeadsQuery();
const { data: generations = [] } = useSaleGuruGenerationsQuery(selectedLeadId);

async function handleGenerate() {
  if (!selectedLeadId) return;

  setIsGenerating(true);
  try {
    const generation = await requestSaleGuruGeneration({
      leadId: selectedLeadId,
      stage: selectedStage,
    });
    setActiveGeneration(generation);
  } finally {
    setIsGenerating(false);
  }
}
```

- [ ] **Step 3: Render the lead context summary and low-context warning**

```ts
const selectedLead = leads.find((lead) => lead.id === selectedLeadId);
const lowContext = !selectedLead?.problem.trim() && !selectedLead?.currentState.trim() && selectedLead?.notes.trim().length < 20;
```

```tsx
{selectedLead && (
  <div className="rounded-2xl bg-surface-container-lowest p-4 border border-outline-variant/20">
    <p className="font-bold text-navy">{selectedLead.name} • {selectedLead.company || "Cá nhân"}</p>
    <p className="text-sm text-on-surface-variant">Vấn đề: {selectedLead.problem || "Chưa có"}</p>
    <p className="text-sm text-on-surface-variant">Thực trạng: {selectedLead.currentState || "Chưa có"}</p>
    <p className="text-sm text-on-surface-variant">Ghi chú: {selectedLead.notes || "Chưa có"}</p>
  </div>
)}

{lowContext ? (
  <div className="rounded-xl bg-error-container text-on-error-container p-4 text-sm">
    Dữ liệu lead còn mỏng. Kịch bản AI sẽ thiên về hướng tổng quát hơn.
  </div>
) : null}
```

- [ ] **Step 4: Render structured result cards from `output_script`**

```tsx
{activeGeneration ? (
  <section className="space-y-6">
    <article className="rounded-2xl bg-surface-container-low p-6">
      <h3 className="font-bold text-navy">Mẫu mở đầu</h3>
      <p className="mt-3 text-sm leading-7">{activeGeneration.output_script.openingMessage}</p>
    </article>

    <article className="rounded-2xl bg-surface-container-low p-6">
      <h3 className="font-bold text-navy">Câu hỏi SPIN</h3>
      <ul className="mt-3 space-y-2 text-sm">
        {activeGeneration.output_script.spinQuestions.problem.map((item: string) => (
          <li key={item}>• {item}</li>
        ))}
      </ul>
    </article>

    <article className="rounded-2xl bg-surface-container-low p-6">
      <h3 className="font-bold text-navy">Xử lý từ chối</h3>
      <div className="mt-3 space-y-3">
        {activeGeneration.output_script.objectionHandling.map((item: { objection: string; response: string }) => (
          <div key={item.objection} className="rounded-xl bg-surface p-4">
            <p className="font-semibold">{item.objection}</p>
            <p className="mt-2 text-sm">{item.response}</p>
          </div>
        ))}
      </div>
    </article>
  </section>
) : null}
```

- [ ] **Step 5: Render immutable history for the selected lead**

```tsx
<aside className="space-y-3">
  <h3 className="font-bold text-navy">Lịch sử sinh gần đây</h3>
  {generations.map((generation) => (
    <button
      key={generation.id}
      type="button"
      onClick={() => setActiveGeneration(generation)}
      className="w-full rounded-xl border border-outline-variant/20 p-4 text-left hover:bg-surface-container-lowest"
    >
      <p className="font-semibold">{generation.stage}</p>
      <p className="text-xs text-on-surface-variant">{generation.created_at}</p>
    </button>
  ))}
</aside>
```

- [ ] **Step 6: Run screen tests**

Run: `npm run test -- src/screens/SaleGuru.test.tsx`

Expected: PASS with generation render and history interaction tests green.

- [ ] **Step 7: Commit the UI refactor**

```bash
git add src/screens/SaleGuru.tsx src/screens/SaleGuru.test.tsx
git commit -m "feat: wire sale guru screen to real ai flow"
```

## Task 7: End-to-end verification and developer notes

**Files:**
- Modify: `docs/superpowers/plans/2026-04-23-sale-guru-ai-plan.md` only if checklist corrections are needed after self-review

- [ ] **Step 1: Run the full automated verification suite**

Run: `npm run lint`

Expected: PASS

Run: `npx tsc --noEmit`

Expected: PASS

Run: `npm run test -- --run`

Expected: PASS with all Vitest suites green

Run: `npm run build`

Expected: PASS with Next.js production build succeeding

- [ ] **Step 2: Smoke-test the feature manually**

Run: `npm run dev`

Expected manual checks:

- Log in as a `sales` user and verify only owned leads appear in `Sale Guru AI`
- Log in as a `leader` user and verify broader lead visibility
- Generate a script for one lead and confirm a history entry appears immediately
- Refresh the page and confirm the saved generation remains visible
- Try an invalid or missing OpenRouter env locally and confirm the UI surfaces a clear error

- [ ] **Step 3: Push the schema change to Supabase**

Run: `npx supabase db push`

Expected: the remote database contains `ai_script_generations` and its policies.

- [ ] **Step 4: Final commit if verification required any fixes**

```bash
git add .
git commit -m "chore: finalize sale guru ai verification"
```

## Self-Review

Spec coverage check:

- Real AI-backed generation flow: Task 4 and Task 6
- OpenRouter via Next.js server route: Task 3 and Task 4
- Immutable snapshots in DB: Task 1 and Task 4
- Per-lead history: Task 3, Task 5, and Task 6
- Leader vs sales permissions: Task 1, Task 4, and Task 7 manual smoke tests
- Structured output with opening, SPIN, objections, next steps: Task 2 and Task 6
- Low-context handling: Task 2 and Task 6

Placeholder scan:

- No `TODO`, `TBD`, or “implement later” markers remain.
- Every code-changing task includes concrete file paths, example code, and an execution command.

Type consistency check:

- Shared types use `SaleGuruStage`, `SaleGuruScript`, and `SaleGuruInputSnapshot` consistently.
- Stage literals match the spec, DB constraint, validation schema, and UI.
