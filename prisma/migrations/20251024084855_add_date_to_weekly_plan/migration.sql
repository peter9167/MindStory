/*
  Warnings:

  - You are about to drop the column `time` on the `daily_subject_studies` table. All the data in the column will be lost.
  - You are about to drop the column `plan_type` on the `monthly_plans` table. All the data in the column will be lost.
  - You are about to drop the column `reflection` on the `monthly_plans` table. All the data in the column will be lost.
  - You are about to drop the column `remember_score` on the `monthly_plans` table. All the data in the column will be lost.
  - You are about to drop the column `understand_score` on the `monthly_plans` table. All the data in the column will be lost.
  - You are about to drop the column `week_end_date` on the `monthly_plans` table. All the data in the column will be lost.
  - You are about to drop the column `week_start_date` on the `monthly_plans` table. All the data in the column will be lost.
  - You are about to drop the column `execution_order` on the `subject_contents` table. All the data in the column will be lost.
  - You are about to drop the column `satisfaction` on the `subject_contents` table. All the data in the column will be lost.
  - You are about to drop the column `study_amount` on the `subject_contents` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "public"."monthly_plans_plan_type_idx";

-- AlterTable
ALTER TABLE "public"."daily_subject_studies" DROP COLUMN "time",
ADD COLUMN     "end_time" INTEGER,
ADD COLUMN     "start_time" INTEGER;

-- AlterTable
ALTER TABLE "public"."monthly_plans" DROP COLUMN "plan_type",
DROP COLUMN "reflection",
DROP COLUMN "remember_score",
DROP COLUMN "understand_score",
DROP COLUMN "week_end_date",
DROP COLUMN "week_start_date",
ADD COLUMN     "class_score" SMALLINT,
ADD COLUMN     "posture_score" SMALLINT;

-- AlterTable
ALTER TABLE "public"."subject_contents" DROP COLUMN "execution_order",
DROP COLUMN "satisfaction",
DROP COLUMN "study_amount",
ADD COLUMN     "learning_content" TEXT;

-- CreateTable
CREATE TABLE "public"."weekly_plans" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID,
    "week_start_date" DATE NOT NULL,
    "week_end_date" DATE NOT NULL,
    "date" DATE NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "textbook" VARCHAR(200),
    "learning_content" TEXT,
    "start_time" INTEGER,
    "end_time" INTEGER,
    "satisfaction" SMALLINT,
    "source_subject_content_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "weekly_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."daily_plans" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID,
    "date" DATE NOT NULL,
    "weekly_plan_id" UUID,
    "subject" VARCHAR(100) NOT NULL,
    "textbook" VARCHAR(200),
    "learning_content" TEXT,
    "start_time" INTEGER,
    "end_time" INTEGER,
    "execution_order" SMALLINT,
    "progress" SMALLINT,
    "self_study_story" TEXT,
    "core_talk" TEXT,
    "meta" TEXT,
    "reflection" TEXT,
    "source_weekly_plan_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "daily_plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "weekly_plans_user_id_idx" ON "public"."weekly_plans"("user_id");

-- CreateIndex
CREATE INDEX "weekly_plans_session_id_idx" ON "public"."weekly_plans"("session_id");

-- CreateIndex
CREATE INDEX "weekly_plans_user_id_session_id_idx" ON "public"."weekly_plans"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "weekly_plans_week_start_date_week_end_date_idx" ON "public"."weekly_plans"("week_start_date", "week_end_date");

-- CreateIndex
CREATE INDEX "weekly_plans_source_subject_content_id_idx" ON "public"."weekly_plans"("source_subject_content_id");

-- CreateIndex
CREATE INDEX "daily_plans_user_id_idx" ON "public"."daily_plans"("user_id");

-- CreateIndex
CREATE INDEX "daily_plans_session_id_idx" ON "public"."daily_plans"("session_id");

-- CreateIndex
CREATE INDEX "daily_plans_user_id_session_id_idx" ON "public"."daily_plans"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "daily_plans_date_idx" ON "public"."daily_plans"("date");

-- CreateIndex
CREATE INDEX "daily_plans_weekly_plan_id_idx" ON "public"."daily_plans"("weekly_plan_id");

-- CreateIndex
CREATE INDEX "daily_plans_source_weekly_plan_id_idx" ON "public"."daily_plans"("source_weekly_plan_id");

-- AddForeignKey
ALTER TABLE "public"."weekly_plans" ADD CONSTRAINT "weekly_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."weekly_plans" ADD CONSTRAINT "weekly_plans_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."daily_plans" ADD CONSTRAINT "daily_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."daily_plans" ADD CONSTRAINT "daily_plans_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."daily_plans" ADD CONSTRAINT "daily_plans_weekly_plan_id_fkey" FOREIGN KEY ("weekly_plan_id") REFERENCES "public"."weekly_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;
