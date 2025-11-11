/*
  Warnings:

  - You are about to drop the column `sort_order` on the `study_subjects` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "public"."study_subjects_user_id_session_id_sort_order_idx";

-- AlterTable
ALTER TABLE "public"."fixed_schedule_settings" ALTER COLUMN "start_date" DROP NOT NULL,
ALTER COLUMN "end_date" DROP NOT NULL;

-- AlterTable
ALTER TABLE "public"."study_subjects" DROP COLUMN "sort_order";
