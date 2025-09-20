/*
  Warnings:

  - You are about to drop the column `activity_type` on the `time_slots` table. All the data in the column will be lost.
  - You are about to drop the column `notes` on the `time_slots` table. All the data in the column will be lost.
  - You are about to drop the column `priority` on the `time_slots` table. All the data in the column will be lost.
  - You are about to drop the column `is_template` on the `weekly_schedules` table. All the data in the column will be lost.
  - You are about to drop the column `total_study_hours` on the `weekly_schedules` table. All the data in the column will be lost.
  - You are about to drop the `study_time_entries` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."study_time_entries" DROP CONSTRAINT "study_time_entries_session_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."study_time_entries" DROP CONSTRAINT "study_time_entries_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."study_time_entries" DROP CONSTRAINT "study_time_entries_weekly_schedule_id_fkey";

-- DropIndex
DROP INDEX "public"."time_slots_activity_type_idx";

-- DropIndex
DROP INDEX "public"."weekly_schedules_user_id_is_template_idx";

-- AlterTable
ALTER TABLE "public"."time_slots" DROP COLUMN "activity_type",
DROP COLUMN "notes",
DROP COLUMN "priority",
ADD COLUMN     "study_hours" DOUBLE PRECISION;

-- AlterTable
ALTER TABLE "public"."weekly_schedules" DROP COLUMN "is_template",
DROP COLUMN "total_study_hours";

-- DropTable
DROP TABLE "public"."study_time_entries";

-- DropEnum
DROP TYPE "public"."StudyTimeType";

-- CreateIndex
CREATE INDEX "time_slots_is_fixed_idx" ON "public"."time_slots"("is_fixed");
