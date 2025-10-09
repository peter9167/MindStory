/*
  Warnings:

  - The `weekly_hours` column on the `study_subjects` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "public"."study_subjects" DROP COLUMN "weekly_hours",
ADD COLUMN     "weekly_hours" TIME;
