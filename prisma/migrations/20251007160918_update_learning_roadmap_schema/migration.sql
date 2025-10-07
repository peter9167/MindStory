/*
  Warnings:

  - You are about to drop the `other_plan_metas` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `study_periods` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `subject_learnings` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."other_plan_metas" DROP CONSTRAINT "other_plan_metas_roadmap_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."study_periods" DROP CONSTRAINT "study_periods_roadmap_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."subject_learnings" DROP CONSTRAINT "subject_learnings_roadmap_id_fkey";

-- DropTable
DROP TABLE "public"."other_plan_metas";

-- DropTable
DROP TABLE "public"."study_periods";

-- DropTable
DROP TABLE "public"."subject_learnings";

-- CreateTable
CREATE TABLE "public"."study_goals" (
    "id" UUID NOT NULL,
    "roadmap_id" UUID NOT NULL,
    "target_rank" VARCHAR(100) NOT NULL DEFAULT '',
    "total_subject_score" VARCHAR(100) NOT NULL DEFAULT '',
    "strategic_subject_score" VARCHAR(100) NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "study_goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."subject_studies" (
    "id" UUID NOT NULL,
    "roadmap_id" UUID NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "is_custom_subject" BOOLEAN NOT NULL DEFAULT false,
    "study_content" TEXT NOT NULL,
    "study_amount" TEXT NOT NULL,
    "study_time" TEXT NOT NULL,
    "daily_goal" TEXT NOT NULL,
    "study_date" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subject_studies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."roadmap_other_plans" (
    "id" UUID NOT NULL,
    "roadmap_id" UUID NOT NULL,
    "plan" TEXT NOT NULL,
    "expected_time" TEXT NOT NULL,
    "focus_items" TEXT NOT NULL,
    "achievement_strategy" TEXT NOT NULL,
    "things_to_give_up" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "roadmap_other_plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "study_goals_roadmap_id_key" ON "public"."study_goals"("roadmap_id");

-- CreateIndex
CREATE INDEX "study_goals_roadmap_id_idx" ON "public"."study_goals"("roadmap_id");

-- CreateIndex
CREATE INDEX "subject_studies_roadmap_id_idx" ON "public"."subject_studies"("roadmap_id");

-- CreateIndex
CREATE INDEX "roadmap_other_plans_roadmap_id_idx" ON "public"."roadmap_other_plans"("roadmap_id");

-- AddForeignKey
ALTER TABLE "public"."study_goals" ADD CONSTRAINT "study_goals_roadmap_id_fkey" FOREIGN KEY ("roadmap_id") REFERENCES "public"."learning_roadmaps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."subject_studies" ADD CONSTRAINT "subject_studies_roadmap_id_fkey" FOREIGN KEY ("roadmap_id") REFERENCES "public"."learning_roadmaps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."roadmap_other_plans" ADD CONSTRAINT "roadmap_other_plans_roadmap_id_fkey" FOREIGN KEY ("roadmap_id") REFERENCES "public"."learning_roadmaps"("id") ON DELETE CASCADE ON UPDATE CASCADE;
