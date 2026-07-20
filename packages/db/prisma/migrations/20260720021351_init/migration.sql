-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "default";

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "trigger";

-- CreateEnum
CREATE TYPE "trigger"."SourceTier" AS ENUM ('free_firehose', 'primary_source', 'surgical_paid');

-- CreateEnum
CREATE TYPE "trigger"."SourceTransport" AS ENUM ('rss', 'rest');

-- CreateEnum
CREATE TYPE "default"."EntityType" AS ENUM ('commodity', 'macro', 'company', 'person', 'sector');

-- CreateEnum
CREATE TYPE "default"."RelationKind" AS ENUM ('factual', 'causal');

-- CreateEnum
CREATE TYPE "default"."RelationDirection" AS ENUM ('positive', 'negative', 'neutral');

-- CreateEnum
CREATE TYPE "default"."ThesisStatus" AS ENUM ('intact', 'at_risk', 'broken');

-- CreateTable
CREATE TABLE "trigger"."sources" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "tier" "trigger"."SourceTier" NOT NULL,
    "transport" "trigger"."SourceTransport" NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "config" JSONB NOT NULL DEFAULT '{}',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sources_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trigger"."source_cursors" (
    "source_id" UUID NOT NULL,
    "last_published_at" TIMESTAMPTZ,
    "last_run_at" TIMESTAMPTZ,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "source_cursors_pkey" PRIMARY KEY ("source_id")
);

-- CreateTable
CREATE TABLE "trigger"."raw_events" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "source_id" UUID NOT NULL,
    "raw" JSONB NOT NULL,
    "fetched_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dedup_key" TEXT NOT NULL,
    "processed" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "raw_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trigger"."articles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "story_id" UUID NOT NULL,
    "dedup_key" TEXT NOT NULL,
    "source_id" UUID NOT NULL,
    "url" TEXT NOT NULL,
    "canonical_url" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT,
    "published_at" TIMESTAMPTZ NOT NULL,
    "ingested_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tickers" TEXT[],
    "sentiment" DECIMAL(65,30),
    "first_seen_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "articles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "trigger"."article_clusters" (
    "story_id" UUID NOT NULL,
    "representative_article_id" UUID NOT NULL,
    "member_count" INTEGER NOT NULL DEFAULT 1,
    "first_seen_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "article_clusters_pkey" PRIMARY KEY ("story_id")
);

-- CreateTable
CREATE TABLE "default"."entities" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "label" TEXT NOT NULL,
    "type" "default"."EntityType" NOT NULL,
    "external_id" TEXT,
    "aliases" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "source" TEXT NOT NULL DEFAULT 'wikidata',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "entities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "default"."entity_relations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "from_id" UUID NOT NULL,
    "to_id" UUID NOT NULL,
    "label" TEXT NOT NULL,
    "kind" "default"."RelationKind" NOT NULL DEFAULT 'factual',
    "direction" "default"."RelationDirection" NOT NULL DEFAULT 'neutral',
    "weight" DECIMAL(4,3) NOT NULL DEFAULT 1.0,
    "source" TEXT NOT NULL DEFAULT 'wikidata',
    "evidence" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "entity_relations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "default"."macro_indicators" (
    "id" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "unit" TEXT,
    "source" TEXT NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "impact_note" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "macro_indicators_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "default"."macro_observations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "indicator_id" TEXT NOT NULL,
    "numeric_value" DECIMAL(12,4),
    "display_value" TEXT NOT NULL,
    "delta" TEXT NOT NULL,
    "delta_sign" INTEGER NOT NULL,
    "observed_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source_url" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "macro_observations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "default"."thesis_notes" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "ticker" TEXT NOT NULL,
    "sector" TEXT,
    "thesis" TEXT NOT NULL,
    "thesis_bullets" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "target_price" DECIMAL(12,2) NOT NULL,
    "status" "default"."ThesisStatus" NOT NULL DEFAULT 'intact',
    "status_reason" TEXT NOT NULL,
    "thesis_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "thesis_notes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sources_name_key" ON "trigger"."sources"("name");

-- CreateIndex
CREATE INDEX "raw_events_dedup_key_idx" ON "trigger"."raw_events"("dedup_key");

-- CreateIndex
CREATE INDEX "raw_events_processed_idx" ON "trigger"."raw_events"("processed");

-- CreateIndex
CREATE INDEX "raw_events_source_id_idx" ON "trigger"."raw_events"("source_id");

-- CreateIndex
CREATE UNIQUE INDEX "articles_dedup_key_key" ON "trigger"."articles"("dedup_key");

-- CreateIndex
CREATE INDEX "articles_story_id_idx" ON "trigger"."articles"("story_id");

-- CreateIndex
CREATE INDEX "articles_published_at_idx" ON "trigger"."articles"("published_at");

-- CreateIndex
CREATE INDEX "articles_source_id_idx" ON "trigger"."articles"("source_id");

-- CreateIndex
CREATE UNIQUE INDEX "entities_external_id_key" ON "default"."entities"("external_id");

-- CreateIndex
CREATE INDEX "entities_type_idx" ON "default"."entities"("type");

-- CreateIndex
CREATE INDEX "entity_relations_from_id_idx" ON "default"."entity_relations"("from_id");

-- CreateIndex
CREATE INDEX "entity_relations_to_id_idx" ON "default"."entity_relations"("to_id");

-- CreateIndex
CREATE INDEX "entity_relations_kind_idx" ON "default"."entity_relations"("kind");

-- CreateIndex
CREATE UNIQUE INDEX "entity_relations_from_id_to_id_label_kind_key" ON "default"."entity_relations"("from_id", "to_id", "label", "kind");

-- CreateIndex
CREATE INDEX "macro_indicators_category_order_idx" ON "default"."macro_indicators"("category", "display_order");

-- CreateIndex
CREATE INDEX "macro_observations_indicator_observed_idx" ON "default"."macro_observations"("indicator_id", "observed_at");

-- CreateIndex
CREATE UNIQUE INDEX "thesis_notes_ticker_key" ON "default"."thesis_notes"("ticker");

-- AddForeignKey
ALTER TABLE "trigger"."source_cursors" ADD CONSTRAINT "source_cursors_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "trigger"."sources"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trigger"."raw_events" ADD CONSTRAINT "raw_events_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "trigger"."sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "trigger"."articles" ADD CONSTRAINT "articles_source_id_fkey" FOREIGN KEY ("source_id") REFERENCES "trigger"."sources"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "default"."entity_relations" ADD CONSTRAINT "entity_relations_from_id_fkey" FOREIGN KEY ("from_id") REFERENCES "default"."entities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "default"."entity_relations" ADD CONSTRAINT "entity_relations_to_id_fkey" FOREIGN KEY ("to_id") REFERENCES "default"."entities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "default"."macro_observations" ADD CONSTRAINT "macro_observations_indicator_id_fkey" FOREIGN KEY ("indicator_id") REFERENCES "default"."macro_indicators"("id") ON DELETE CASCADE ON UPDATE CASCADE;
