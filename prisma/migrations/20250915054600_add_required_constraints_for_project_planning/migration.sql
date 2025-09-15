/*
  Warnings:

  - You are about to drop the column `category` on the `time_slots` table. All the data in the column will be lost.
  - You are about to drop the column `color` on the `time_slots` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `time_slots` table. All the data in the column will be lost.
  - You are about to drop the column `is_active` on the `weekly_schedules` table. All the data in the column will be lost.
  - You are about to drop the `project_study_plans` table. If the table is not empty, all the data it contains will be lost.
  - Made the column `strategy` on table `project_plans` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "public"."project_study_plans" DROP CONSTRAINT "project_study_plans_project_plan_id_fkey";

-- DropIndex
DROP INDEX "public"."weekly_schedules_user_id_is_active_idx";

-- AlterTable
ALTER TABLE "public"."project_plans" ALTER COLUMN "strategy" SET NOT NULL;

-- AlterTable
ALTER TABLE "public"."study_subjects" ADD COLUMN     "progress_status" VARCHAR(20) NOT NULL DEFAULT '현재까지';

-- AlterTable
ALTER TABLE "public"."time_slots" DROP COLUMN "category",
DROP COLUMN "color",
DROP COLUMN "description";

-- AlterTable
ALTER TABLE "public"."weekly_schedules" DROP COLUMN "is_active";

-- DropTable
DROP TABLE "public"."project_study_plans";

-- CreateTable
CREATE TABLE "public"."study_plans" (
    "id" UUID NOT NULL,
    "project_plan_id" UUID NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "learning_content" TEXT NOT NULL,
    "target_goal" TEXT NOT NULL,
    "resources" TEXT NOT NULL,
    "expected_hours" INTEGER NOT NULL,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "study_plans_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "study_plans_project_plan_id_idx" ON "public"."study_plans"("project_plan_id");

-- AddForeignKey
ALTER TABLE "public"."study_plans" ADD CONSTRAINT "study_plans_project_plan_id_fkey" FOREIGN KEY ("project_plan_id") REFERENCES "public"."project_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
