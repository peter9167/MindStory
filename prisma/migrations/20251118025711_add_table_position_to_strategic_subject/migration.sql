/*
  Warnings:

  - You are about to drop the column `schedule` on the `school_timetables` table. All the data in the column will be lost.
  - The `session_end_date` column on the `study_goals` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `session_start_date` column on the `study_goals` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- DropIndex
DROP INDEX "public"."timetable_cells_session_id_idx";

-- DropIndex
DROP INDEX "public"."timetable_cells_user_id_idx";

-- DropIndex
DROP INDEX "public"."timetable_cells_user_id_session_id_idx";

-- AlterTable
ALTER TABLE "public"."school_timetables" DROP COLUMN "schedule";

-- AlterTable
ALTER TABLE "public"."strategic_subjects" ADD COLUMN     "table_position" VARCHAR(10) NOT NULL DEFAULT 'left';

-- AlterTable
ALTER TABLE "public"."study_goals" DROP COLUMN "session_end_date",
ADD COLUMN     "session_end_date" DATE,
DROP COLUMN "session_start_date",
ADD COLUMN     "session_start_date" DATE;
