/*
  Warnings:

  - You are about to drop the column `study_amount` on the `daily_subject_studies` table. All the data in the column will be lost.
  - The `daily_goal` column on the `daily_subject_studies` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `satisfaction` on the `weekly_plans` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."daily_plans" ADD COLUMN     "publisher" VARCHAR(100);

-- AlterTable
ALTER TABLE "public"."daily_subject_studies" DROP COLUMN "study_amount",
ADD COLUMN     "study_chapters" TEXT NOT NULL DEFAULT '',
ADD COLUMN     "study_date" JSONB,
ADD COLUMN     "study_pages" TEXT NOT NULL DEFAULT '',
DROP COLUMN "daily_goal",
ADD COLUMN     "daily_goal" INTEGER;

-- AlterTable
ALTER TABLE "public"."study_goals" ADD COLUMN     "session_end_date" VARCHAR(20) NOT NULL DEFAULT '',
ADD COLUMN     "session_goal" VARCHAR(500) NOT NULL DEFAULT '',
ADD COLUMN     "session_name" VARCHAR(200) NOT NULL DEFAULT '',
ADD COLUMN     "session_start_date" VARCHAR(20) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE "public"."study_subjects" ALTER COLUMN "priority" DROP NOT NULL,
ALTER COLUMN "priority" DROP DEFAULT,
ALTER COLUMN "role_performance" DROP NOT NULL,
ALTER COLUMN "learning_period" DROP DEFAULT;

-- AlterTable
ALTER TABLE "public"."subject_contents" ADD COLUMN     "chapter" VARCHAR(50),
ADD COLUMN     "pages" VARCHAR(50),
ADD COLUMN     "publisher" VARCHAR(200);

-- AlterTable
ALTER TABLE "public"."time_management_sessions" ADD COLUMN     "disabled_sections" JSONB,
ADD COLUMN     "end_date" DATE,
ADD COLUMN     "start_date" DATE;

-- AlterTable
ALTER TABLE "public"."weekly_plans" DROP COLUMN "satisfaction",
ADD COLUMN     "end_time" INTEGER,
ADD COLUMN     "execution_order" SMALLINT,
ADD COLUMN     "publisher" VARCHAR(200),
ADD COLUMN     "source_daily_study_id" UUID,
ADD COLUMN     "start_time" INTEGER,
ADD COLUMN     "study_chapters" TEXT,
ADD COLUMN     "study_pages" TEXT;

-- CreateIndex
CREATE INDEX "weekly_plans_source_daily_study_id_idx" ON "public"."weekly_plans"("source_daily_study_id");
