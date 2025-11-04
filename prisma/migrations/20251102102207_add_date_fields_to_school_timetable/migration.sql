/*
  Warnings:

  - Added the required column `end_date` to the `school_timetables` table without a default value. This is not possible if the table is not empty.
  - Added the required column `name` to the `school_timetables` table without a default value. This is not possible if the table is not empty.
  - Added the required column `start_date` to the `school_timetables` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "public"."school_timetables_user_id_session_id_key";

-- AlterTable
ALTER TABLE "public"."school_timetables" ADD COLUMN     "end_date" DATE NOT NULL,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "name" VARCHAR(100) NOT NULL,
ADD COLUMN     "start_date" DATE NOT NULL;

-- CreateIndex
CREATE INDEX "school_timetables_start_date_end_date_idx" ON "public"."school_timetables"("start_date", "end_date");
