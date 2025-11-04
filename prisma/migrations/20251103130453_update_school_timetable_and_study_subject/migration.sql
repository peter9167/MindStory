/*
  Warnings:

  - You are about to drop the column `end_date` on the `school_timetables` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `school_timetables` table. All the data in the column will be lost.
  - You are about to drop the column `start_date` on the `school_timetables` table. All the data in the column will be lost.
  - You are about to drop the column `textbook` on the `study_subjects` table. All the data in the column will be lost.
  - Added the required column `textbook_name` to the `study_subjects` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "public"."school_timetables_start_date_end_date_idx";

-- AlterTable
ALTER TABLE "public"."school_timetables" DROP COLUMN "end_date",
DROP COLUMN "name",
DROP COLUMN "start_date";

-- AlterTable
ALTER TABLE "public"."study_subjects" DROP COLUMN "textbook",
ADD COLUMN     "publisher" VARCHAR(100),
ADD COLUMN     "textbook_name" VARCHAR(200) NOT NULL;

-- CreateIndex
CREATE INDEX "school_timetables_is_active_idx" ON "public"."school_timetables"("is_active");
