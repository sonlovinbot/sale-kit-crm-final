# Sale Guru AI Design

Date: 2026-04-23
Status: Approved for planning

## Goal

Add a production-ready `Sale Guru AI` feature that generates personalized sales scripts for a selected lead using OpenRouter. The user flow is:

1. Salesperson or leader opens `Sale Guru AI`.
2. User selects a lead from a dropdown backed by the existing `leads` table.
3. User selects a sales stage: `Tiếp cận`, `Chăm sóc`, `Xử lý từ chối`, `Tư vấn`, or `Chốt`.
4. User clicks `Sinh kịch bản`.
5. The server reads lead data from Supabase, generates a personalized script via OpenRouter, stores the result as an immutable snapshot, and returns it to the UI.

The generated script must include:

- Opening message
- SPIN-style discovery questions
- Handling for 2-3 likely objections
- Suggested next steps

The AI must personalize the script using existing lead fields, especially `name`, `company`, `problem`, `current_state`, `notes`, `status`, and follow-up timing data.

## Scope

### In Scope

- Replace the current mock `Sale Guru AI` screen with a real AI-backed flow
- Use the current `leads` table as the personalization source
- Call OpenRouter from a Next.js server route
- Persist each generation in a dedicated table as an immutable snapshot
- Allow `leader` to use the feature across all visible leads
- Allow `sales` to use the feature only for leads they already have permission to access
- Show generation history per lead
- Support copying generated blocks from the UI

### Out of Scope

- Editing generated scripts after creation
- Dedicated `lead_interactions` or `activity` tables
- Background queue or async job processing
- Fine-tuning, prompt A/B testing, or multi-model orchestration
- Automatic sending to email, Zalo, WhatsApp, or CRM outreach channels

## Current Project Context

The codebase already has:

- A `Sale Guru AI` route and screen
- Supabase authentication and profile roles (`leader`, `sales`)
- Row-level security on `leads`
- A lead model with fields sufficient for phase one personalization

The current `Sale Guru` screen is only a mock. It reads leads on the client and renders hard-coded suggestions based on `lead.notes`. It does not call an AI model, does not persist outputs, and does not have a generation history model.

## Recommended Approach

Use a server-first generation flow.

Why this approach:

- The OpenRouter API key remains server-side only
- The server can enforce permissions using the current authenticated Supabase user
- Prompt construction stays authoritative and consistent
- The system can persist an audit-friendly snapshot of both input context and AI output
- This aligns with the current Next.js App Router architecture

Alternatives considered but not chosen:

- Client sends full lead context to the backend: rejected because the client becomes the source of truth for sensitive context
- Background jobs: rejected for phase one because it adds unnecessary complexity before the request volume or latency profile justifies it

## Architecture

### Frontend

Refactor the existing `src/screens/SaleGuru.tsx` into three areas:

1. Input area
   - Lead dropdown
   - Stage selector
   - Lead context summary
   - `Sinh kịch bản` button

2. Current result area
   - Displays the latest generated script returned from the server
   - Shows metadata such as stage, creation time, and creator
   - Provides copy actions for individual blocks

3. History area
   - Lists previous immutable generations for the selected lead
   - Allows viewing a previous snapshot without editing it

The frontend sends only:

- `leadId`
- `stage`

It does not send raw lead context to the model endpoint.

### Backend

Add a Next.js API route:

- `POST /api/sale-guru/generate`

Responsibilities:

1. Authenticate the current user
2. Validate request payload
3. Load the requested lead from Supabase under the current user context
4. Build the AI prompt from the lead data
5. Call OpenRouter
6. Validate and normalize the AI response into a strict structured format
7. Persist an immutable generation snapshot into Supabase
8. Return the saved generation to the client

Optional supporting read path:

- Direct Supabase query hooks for generation history
- Or a GET route if the team wants to keep all reads behind Next.js routes

Phase one should prefer the existing Supabase query pattern for reads unless route-only consistency is required.

## Data Model

Add a new table:

`public.ai_script_generations`

### Columns

- `id uuid primary key default gen_random_uuid()`
- `lead_id uuid not null references public.leads(id) on delete cascade`
- `stage text not null`
- `prompt_version text not null default 'v1'`
- `input_snapshot jsonb not null`
- `output_script jsonb not null`
- `model text not null`
- `provider text not null default 'openrouter'`
- `created_by uuid not null references public.profiles(id)`
- `created_at timestamptz not null default now()`

`stage` should be constrained to these exact values:

- `Tiếp cận`
- `Chăm sóc`
- `Xử lý từ chối`
- `Tư vấn`
- `Chốt`

This should be enforced consistently in:

- Request validation
- Database check constraint
- Frontend stage selector
- Prompt builder

### Purpose of snapshots

`input_snapshot` preserves the exact lead context used during generation. This matters because:

- Lead fields can change later
- The team needs to understand why the AI produced a specific result
- Older generations should remain understandable even when the lead record evolves

`output_script` stores the normalized structured AI response.

### Suggested indexes

- `(lead_id, created_at desc)`
- `(created_by, created_at desc)`

## Access Control and RLS

The feature should follow the existing role model:

- `leader` can generate and view scripts for any lead they can see
- `sales` can generate and view scripts only for leads they can see through current lead ownership policies

RLS policies for `ai_script_generations` should be based on lead visibility, not only authorship.

Practical rules:

- Select: allowed if the current user can select the associated lead
- Insert: allowed if the current user can select the associated lead and `created_by = auth.uid()` mapped profile
- Update: not needed for phase one
- Delete: not needed for phase one

The application should keep generations immutable at both UI and policy levels.

## AI Request and Response Contract

### Request

```ts
type GenerateSaleGuruRequest = {
  leadId: string;
  stage: "Tiếp cận" | "Chăm sóc" | "Xử lý từ chối" | "Tư vấn" | "Chốt";
};
```

### Persisted Output Shape

```ts
type SaleGuruScript = {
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

This structure is preferred over free-form text because it:

- Keeps UI rendering deterministic
- Makes validation practical
- Allows block-level copy actions
- Supports future exports to other channels without reparsing text

## Prompt Design

### System Prompt Requirements

The system prompt should instruct the model to:

- Act as a practical sales coach
- Write in natural Vietnamese
- Personalize only from supplied context
- Avoid inventing business details not present in the lead data
- Return strict JSON following the required output schema
- Produce 2-3 realistic objections relevant to the lead context and selected stage

### User Context Payload

The prompt context should include:

- Lead name
- Company
- Problem
- Current state
- Notes
- Lead status
- Last contact timestamp
- Expected close date if present
- Selected stage

### Personalization Rules

- If `company` exists, scripts may reference the company explicitly
- If `problem` and `current_state` are populated, SPIN questions should anchor on those facts
- If `notes` contain richer context, objections and next steps should prioritize it
- If context is weak, the model must stay generic and the output should explicitly indicate low-context personalization

## UI Design

### Input Panel

- Lead dropdown using current lead query
- Stage pills for:
  - `Tiếp cận`
  - `Chăm sóc`
  - `Xử lý từ chối`
  - `Tư vấn`
  - `Chốt`
- Lead context summary showing the most relevant fields
- Warning state when personalization quality is likely low because `problem`, `current_state`, and `notes` are sparse

### Result Panel

Render the normalized script as structured cards:

- `Mẫu mở đầu`
- `Câu hỏi SPIN`
- `Xử lý từ chối`
- `Gợi ý bước tiếp theo`

Each block should support copy actions.

Metadata shown near the result:

- Generation time
- Selected stage
- Creator name if available
- Model name

### History Panel

- Filtered to the selected lead
- Sorted newest first
- Clicking a history item loads that immutable snapshot into the result view
- No inline editing

## Error Handling

The system must handle these cases explicitly:

- User is not authenticated
- User does not have access to the selected lead
- Lead does not exist
- OpenRouter request times out or fails
- Model returns malformed JSON
- Request is submitted multiple times in parallel

Planned handling:

- Request validation at the route boundary
- Output validation with a schema parser such as `zod`
- One controlled retry when the model output is structurally invalid
- Disabled submit button during active generation
- User-facing error messages that distinguish permission issues, provider failures, and invalid AI output

## Operational Concerns

### Secrets

Store server-only environment variables:

- `OPENROUTER_API_KEY`
- `OPENROUTER_MODEL`

Do not expose these as `NEXT_PUBLIC_*`.

### Logging

- Avoid logging full prompt text with customer data in production
- Log high-level request metadata and failure reasons only

### Cost Control

Phase one should keep context tight and avoid passing unnecessary lead fields or duplicate instructions.

## Testing Strategy

### Unit Tests

- Prompt builder transforms lead data into the expected model input
- Output parser rejects malformed structures
- Low-context detection behaves consistently

### Integration Tests

- API route returns 401 for unauthenticated access
- API route returns 403 when the user lacks lead access
- API route persists a generation on successful AI response
- History query shows only permitted generations

### UI Tests

- Selecting a different lead resets the active generation view
- Generate button loading and disabled states behave correctly
- Copy actions target the expected text blocks
- History click restores the selected snapshot

## Phased Delivery Plan

### Phase 1

- Add schema and RLS for `ai_script_generations`
- Add server route to generate and persist scripts
- Refactor `Sale Guru AI` screen to use the real API
- Add per-lead history display

### Later Enhancements

- Dedicated `lead_interactions` table for richer context
- Prompt version management UI
- Manual pinning or bookmarking of favorite generations
- Regenerate variants from the same lead and stage
- Channel-specific outputs such as email, Zalo, or call script format

## Risks and Tradeoffs

- Without a dedicated interactions table, personalization quality depends heavily on `problem`, `current_state`, and `notes`
- AI output quality will vary by model and prompt version, so schema validation and retry behavior are mandatory
- If the team expects high generation volume or large prompts, the current synchronous route may eventually need a queue-based redesign

## Final Recommendation

Implement `Sale Guru AI` as a server-driven OpenRouter integration backed by immutable generation snapshots. Use existing lead data for phase one personalization, enforce access through the current Supabase permission model, and keep the frontend focused on selection, generation, viewing, and reuse of scripts rather than editing.
