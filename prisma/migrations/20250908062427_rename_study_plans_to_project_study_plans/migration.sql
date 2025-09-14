/*
  Warnings:

  - You are about to drop the `study_plans` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."study_plans" DROP CONSTRAINT "study_plans_project_plan_id_fkey";

-- AlterTable
ALTER TABLE "public"."study_subjects" ALTER COLUMN "period_start_date" SET DATA TYPE DATE,
ALTER COLUMN "period_end_date" SET DATA TYPE DATE;

-- DropTable
DROP TABLE "public"."study_plans";

-- DropEnum
DROP TYPE "public"."DifficultyLevel";

-- DropEnum
DROP TYPE "public"."LearningObjectiveType";

-- DropEnum
DROP TYPE "public"."PriorityLevel";

-- DropEnum
DROP TYPE "public"."SessionType";

-- DropEnum
DROP TYPE "public"."StudyStatus";

-- DropEnum
DROP TYPE "public"."TimeManagementStage";

-- CreateTable
CREATE TABLE "public"."project_study_plans" (
    "id" UUID NOT NULL,
    "project_plan_id" UUID NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "learning_content" TEXT NOT NULL,
    "resources" TEXT,
    "expected_hours" INTEGER NOT NULL DEFAULT 0,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "project_study_plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "project_study_plans_project_plan_id_idx" ON "public"."project_study_plans"("project_plan_id");

-- AddForeignKey
ALTER TABLE "public"."project_study_plans" ADD CONSTRAINT "project_study_plans_project_plan_id_fkey" FOREIGN KEY ("project_plan_id") REFERENCES "public"."project_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
