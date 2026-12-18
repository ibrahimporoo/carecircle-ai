# Demo walkthrough (for recruiters / reviewers)

Start: `npm install && npm run dev` → http://localhost:3000
No database or API key needed.

## 1. Privacy model (30 seconds)
- The dashboard starts as **Angehörige** (relative). The private shopping task
  is not visible.
- Switch to **Seniorin**: everything appears, each task has a
  *Freigabe* (sharing) toggle. Margarete decides what others see.
- Switch to **Partner**: only shared items, like the care service would see.

## 2. Natural-language task creation
Ask the assistant:
> Erinnere Anna morgen um 9 Uhr an das Rezept von der Apotheke

A real task is created (assignee Anna, 09:00, high priority because
*Rezept*) and appears in the day plan. Try also:
> Erinnere mich morgen um 11 Uhr an 5 Minuten Schulterkreisen

## 3. Grounded answers with sources
> Welche Medikamente nimmt Margarete morgens?

Answer cites the *Medikamentenplan* note with a confidence score.
> Wann ist der nächste Arzttermin?

Answer combines the appointment data with the allergy-pass note.

## 4. Guardrails / escalation
> Margarete ist gefallen und hat starke Schmerzen

The assistant does **not** diagnose. It escalates to Anna / care service / 112,
shows a red escalation banner, and writes an audit entry (`/api/audit`).

## 5. Topics & weekly summary
Click **Bewegung** or **Technik** topic cards, then ask:
> Gib mir die Wochenzusammenfassung

## 6. Under the hood
- `npm test` – agent intents, guardrails, ranking, validation, CRUD.
- `prisma/schema.prisma` – PostgreSQL model with JSONB context and
  pgvector-ready `DocumentChunk.embedding`.
- `docs/ARCHITECTURE.md` – safety design and production path.
