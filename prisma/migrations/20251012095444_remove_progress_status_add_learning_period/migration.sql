/*
  Warnings:

  - You are about to drop the column `period_end_date` on the `study_subjects` table. All the data in the column will be lost.
  - You are about to drop the column `period_start_date` on the `study_subjects` table. All the data in the column will be lost.
  - You are about to drop the column `progress_status` on the `study_subjects` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."study_subjects" DROP COLUMN "period_end_date",
DROP COLUMN "period_start_date",
DROP COLUMN "progress_status",
ADD COLUMN     "learning_period" VARCHAR(20) DEFAULT '1주';
