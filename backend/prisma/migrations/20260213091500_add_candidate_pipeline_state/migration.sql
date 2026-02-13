-- Migration: add candidate.pipeline_state and normalise pipeline stage names

ALTER TABLE "Candidates"
  ADD COLUMN IF NOT EXISTS "pipelineState" TEXT NOT NULL DEFAULT 'Nouveau';

-- Backfill / normalise existing pipeline stage names to the new canonical set
UPDATE "PipelineStage" SET "name" = 'Nouveau' WHERE LOWER("name") IN ('nouveaux','nouveau');
UPDATE "PipelineStage" SET "name" = 'À évaluer' WHERE LOWER("name") LIKE '%évaluer%' OR LOWER("name") LIKE '%eval%';
UPDATE "PipelineStage" SET "name" = 'Préselectionnés' WHERE LOWER("name") LIKE '%shortlist%' OR LOWER("name") LIKE '%preselect%' OR LOWER("name") LIKE '%préselection%';
UPDATE "PipelineStage" SET "name" = 'Entretien' WHERE LOWER("name") LIKE '%entretien%';
UPDATE "PipelineStage" SET "name" = 'Embauchés' WHERE LOWER("name") LIKE '%embauch%' OR LOWER("name") LIKE '%offre%';

-- NOTE: application-level pipeline_items remain unchanged (we only normalise readable stage names)
