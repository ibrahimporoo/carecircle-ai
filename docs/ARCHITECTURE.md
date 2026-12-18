# Architecture

## Layers

1. **UI** (`src/app/page.tsx`) – client component, role-aware rendering,
   large-type accessible design. Talks only to API routes.
2. **API routes** (`src/app/api/**`) – thin handlers: parse + Zod-validate,
   call agent/repository, return JSON. No business logic in routes.
3. **Agent** (`src/lib/agent.ts`) – deterministic German intent parsing,
   priority inference, lexical context ranking, weekly summary, guardrails
   (emergency/diagnosis escalation). Pure functions → unit-tested.
4. **AI provider** (`src/lib/ai-provider.ts`) – optional OpenAI/Gemini via
   `fetch`. Rephrase-only contract; timeouts and failures fall back to the
   deterministic answer. Escalations never reach an LLM.
5. **Repository** (`src/lib/repository.ts`) – storage interface. Demo:
   seeded in-memory state. Production: Prisma models mirror the same shapes.
6. **Validation** (`src/lib/validation.ts`) – Zod schemas shared by API and tests.

## Data model (production)

- `Family.context` / `Note.context`: **JSONB** for routines, preferences and
  structured extraction results that evolve faster than the schema.
- `Task.shared`: privacy flag controlled by the senior; enforced per role.
- `DocumentChunk.embedding`: `vector(1536)` (pgvector). Prisma exposes it as
  `Unsupported(...)`; similarity search uses `$queryRaw` with the `<=>`
  cosine operator and an IVFFlat index (`prisma/sql/pgvector.sql`).
- `AuditLog`: every agent action with actor, detail and sources used.

## Agent safety design

| Risk | Mitigation |
| --- | --- |
| Hallucinated facts | Answers composed only from ranked family notes/tasks/appointments; sources + confidence shown; explicit "I don't know" path |
| Medical advice | Diagnosis/dosage intents and emergency keywords short-circuit to human escalation (family, care service, 112) before any LLM call |
| Privacy leakage | Per-item `shared` flag; relatives/partners only receive shared items; no monitoring features |
| Untraceable automation | Audit log entry for every agent action (`/api/audit`) |
| Provider outage / no key | Deterministic local agent is the default; LLM is optional polish |

## From demo to production

1. Implement the repository interface with Prisma queries (same return types).
2. Add auth (e.g. Auth.js) and enforce `shared` + family scoping server-side.
3. Chunk notes on write, embed via provider API, store in `DocumentChunk`;
   switch `rankNotes` to hybrid lexical + pgvector ranking.
4. Move reminders to a job queue with quiet hours; add push notifications.
