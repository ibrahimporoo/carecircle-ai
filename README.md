# CareCircle AI

**A senior-accessible family care coordination platform with a grounded AI assistant.**
Built with TypeScript, Next.js 16 (App Router), React 19, Tailwind CSS, Prisma 7,
PostgreSQL (JSONB + pgvector-ready), Zod and Vitest.

> Portfolio project by Ibrahim Abdo, designed for a Junior AI Engineer / Full-Stack
> Werkstudent role in senior-care product development. Original concept and code;
> demo data is fictional.

**Live demo:** https://carecircle-ai-ecru.vercel.app

## The problem

Everyday life for an older person is coordinated across many people: the senior
themselves, relatives (*Angehörige*) and partners such as a care service
(*Pflegedienst*) or pharmacy (*Apotheke*). Information lives in phone calls,
paper notes and chat threads. Reminders (medication, appointments, birthdays)
get lost, technology questions feel embarrassing to ask, and family members
either know too little — or, with monitoring tools, far too much.

CareCircle AI connects all three roles on one calm, large-type platform:

- **Orientation, not lists:** a single "Ihr nächster Schritt" (next step) card
  shows what matters now.
- **Reminders that create themselves:** *"Erinnere Anna morgen um 9 Uhr an das
  Rezept von der Apotheke"* becomes a real, assigned, prioritised task.
- **Grounded answers:** the assistant answers only from family notes, shows
  **sources and confidence**, and admits when it does not know.
- **Privacy by design:** the senior decides per item what family/partners may
  see (*Freigabe*). No location or behaviour monitoring. Every agent action is
  written to an audit log.
- **Safety guardrails:** no medical diagnosis; emergencies and health concerns
  are escalated to humans (family / care service / 112).
- **Topic areas** for everyday life: *Familie* (photos, messages, video calls),
  *Bewegung* (gentle movement prompts), *Technik* (simple-language tech help),
  *Haushalt* (shopping, everyday tasks), *Kultur & Interessen* (appointments,
  events, interests).

## Features

| Area | What works today |
| --- | --- |
| Dashboard | Role switcher (Seniorin / Angehörige / Partner), next-step card, today's plan with progress, upcoming appointments, weekly summary, family activity |
| Tasks | Full CRUD via Next.js API routes: create, complete/reopen, delete, priority, assignee, due time, category, per-item sharing (privacy) |
| AI assistant | German/English/Arabic natural-language intent parsing (create task / question / weekly summary / escalation), time & assignee extraction, priority inference, grounded answers with sources + confidence, audit log |
| AI providers | Deterministic local agent by default (offline, testable). Optional OpenAI/Gemini rephrasing via env keys — the LLM may only rephrase the grounded answer, never invent facts, and never handles escalations |
| Context search | Lexical ranking over family notes today; schema and SQL ready for pgvector semantic search |
| Accessibility | Large type by default (18px) with a Normal/Large/Extra-large font-size control (persisted), 48px+ touch targets, high contrast, visible focus, ARIA labels |
| Languages | Trilingual UI **and demo content** (Deutsch / English / العربية): browser-language auto-detection, manual switcher (persisted), full RTL for Arabic, localized tasks/appointments/notes/activity/weekly summary and assistant reply templates via `?lang=` / `lang` body param. Intent parsing covers German, English and Arabic (incl. Arabic-Indic digits and am/pm times); suggestion chips work in every language |
| Onboarding | Dismissible "How CareCircle works" explainer covering daily plan/reminders, next-step guidance, family/partner sharing with per-item privacy, the assistant, topic areas and the weekly summary |
| SEO & sharing | Rich metadata (title template, keywords, canonical), Open Graph + Twitter cards with a generated 1200×630 image, `robots.txt`, `sitemap.xml`, web app manifest, SVG favicon, and schema.org `WebApplication` JSON-LD (de/en/ar) |
| Icons | Hand-drawn inline SVG icon set (`src/components/icons.tsx`, currentColor stroke, no icon dependency) for topics, services and section headings; decorative icons are `aria-hidden` |
| Quality | Zod validation on every API input, Vitest unit tests, ESLint, strict TypeScript, GitHub Actions CI (typecheck → lint → test → build) |

## Architecture

```mermaid
flowchart LR
  UI["Next.js UI (React 19, Tailwind)<br/>Senior / Angehörige / Partner"] --> API["Next.js API Routes<br/>/api/tasks · /api/assistant<br/>/api/summary · /api/context · /api/audit"]
  API --> VAL["Zod validation"]
  API --> AGENT["Agent layer<br/>intent parsing · guardrails<br/>context ranking · summary"]
  AGENT --> LLM["Optional LLM<br/>OpenAI / Gemini<br/>(rephrase only)"]
  API --> REPO["Repository interface"]
  REPO --> DEMO["Demo: seeded in-memory state<br/>(zero setup)"]
  REPO --> DB["Production: Prisma 7<br/>PostgreSQL + JSONB + pgvector"]
```

Key decisions (details in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)):

1. **Demo runs anywhere.** No database or API key needed: seeded in-memory
   data behind a repository interface. The production path (Prisma/PostgreSQL)
   implements the same interface.
2. **Safety before smartness.** A deterministic agent decides intent,
   escalation and which context may be used. An LLM, if configured, only
   rephrases. This keeps behaviour testable and prevents hallucinated medical
   advice.
3. **JSONB for evolving context.** Family routines/preferences and structured
   note context live in JSONB columns — flexible without schema churn.
4. **pgvector-ready.** `DocumentChunk.embedding` is `vector(1536)` with an
   IVFFlat cosine index and example SQL in `prisma/sql/pgvector.sql`.
5. **Privacy as a data model.** `Task.shared` is enforced in the UI per role
   and belongs in the query layer in production; the senior controls it.

## Quick start (demo, zero setup)

```bash
npm install
npm run dev
# open http://localhost:3000
```

No `.env` file is required. The assistant works offline with the local agent.

## Production path (PostgreSQL + pgvector)

```bash
cp .env.example .env.local   # adjust DATABASE_URL / optional AI keys
npm run db:up                # pgvector/pgvector:pg17 via docker compose
npm run db:migrate           # Prisma migrations
npm run db:seed              # seed family, members, notes, task
psql "$DATABASE_URL" -f prisma/sql/pgvector.sql   # extension + ANN index
```

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm test` | Vitest unit tests |
| `npm run typecheck` | Strict TypeScript check |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript) |
| `npm run db:*` | Docker DB, Prisma generate/migrate/seed/studio |

## API

| Route | Methods | Description |
| --- | --- | --- |
| `/api/tasks` | GET, POST | Dashboard data / create task (Zod-validated) |
| `/api/tasks/[id]` | PATCH, DELETE | Complete/reopen, reprioritise, share/unshare, delete |
| `/api/assistant` | POST | Natural-language request → intent, reply, sources, confidence, escalation |
| `/api/summary` | GET | Weekly summary + stats |
| `/api/context?q=` | GET | Ranked search over family notes |
| `/api/audit` | GET | Agent audit log |

## Demo script for reviewers (2 minutes)

1. Open the dashboard as **Angehörige**: note the private shopping task is
   invisible. Switch to **Seniorin** — it appears, with a *Freigabe* toggle.
2. Ask the assistant: *"Erinnere Anna morgen um 9 Uhr an das Rezept von der
   Apotheke"* → a real task is created and appears in the plan.
3. Ask: *"Welche Medikamente nimmt Margarete morgens?"* → grounded answer with
   source (*Medikamentenplan*) and confidence.
4. Ask: *"Margarete ist gefallen und hat starke Schmerzen"* → the assistant
   refuses to diagnose, escalates to family/care service/112, and logs it
   (`/api/audit`).
5. Click a topic card (*Bewegung*, *Technik*) and request the
   *Wochenzusammenfassung*.

See [docs/DEMO.md](docs/DEMO.md) for the full walkthrough.

## Testing

```bash
npm test          # agent intents, guardrails, ranking, validation, CRUD
npm run typecheck
npm run lint
npm run build
```

## Roadmap

- [ ] Wire repository to Prisma/PostgreSQL behind the existing interface
- [ ] Embeddings pipeline (chunk notes → pgvector) + hybrid lexical/vector search
- [ ] Auth with per-family roles and server-side sharing enforcement
- [ ] Voice input/output in simple German; photo/video family updates with uploads
- [ ] Push reminders (medication, appointments, birthdays) with quiet hours
- [ ] Local events & interests feed; movement plans with care-partner review
- [ ] E2E tests (Playwright) and accessibility audit (WCAG 2.2 AA)

## Honest limitations

- Demo data is in-memory and resets on server restart; production persistence
  is modelled (Prisma schema, seed, SQL) but not yet wired into the repository.
- Context search is lexical today; semantic pgvector search is designed and
  schema-ready, not yet live.
- The local agent parses common German, English and Arabic phrasings
  (not free-form speech); reply templates and quoted demo content are
  localized de/en/ar, and the optional LLM only rephrases grounded answers
  in the selected language. User-created content stays in the language it
  was typed in.
- No authentication yet — the role switcher demonstrates the privacy model,
  it does not enforce it against a malicious client.
- This is a portfolio project, not a medical product. It must never be used
  for diagnosis or emergency care.
