-- Run once against the production database (after `prisma migrate dev`).
-- The docker-compose image (pgvector/pgvector:pg17) ships the extension.

CREATE EXTENSION IF NOT EXISTS vector;

-- Approximate nearest-neighbour index for cosine similarity.
CREATE INDEX IF NOT EXISTS document_chunk_embedding_idx
  ON "DocumentChunk" USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- Example semantic context search (called via Prisma $queryRaw):
--   SELECT dc.content, n.title, n.source,
--          1 - (dc.embedding <=> $1::vector) AS similarity
--   FROM "DocumentChunk" dc
--   JOIN "Note" n ON n.id = dc."noteId"
--   WHERE n."familyId" = $2
--   ORDER BY dc.embedding <=> $1::vector
--   LIMIT 5;
