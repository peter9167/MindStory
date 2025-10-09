/*
  Warnings:

  - The `end_time` column on the `subject_contents` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `start_time` column on the `subject_contents` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the `subject_studies` table. If the table is not empty, all the data it contains will be lost.
  - Changed the type of `start_time` on the `self_observation_records` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `end_time` on the `self_observation_records` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- DropForeignKey
ALTER TABLE "public"."subject_studies" DROP CONSTRAINT "subject_studies_session_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."subject_studies" DROP CONSTRAINT "subject_studies_user_id_fkey";

-- AlterTable
ALTER TABLE "public"."self_observation_records" DROP COLUMN "start_time",
ADD COLUMN     "start_time" TIME NOT NULL,
DROP COLUMN "end_time",
ADD COLUMN     "end_time" TIME NOT NULL;

-- AlterTable
ALTER TABLE "public"."subject_contents" DROP COLUMN "end_time",
ADD COLUMN     "end_time" TIME,
DROP COLUMN "start_time",
ADD COLUMN     "start_time" TIME;

-- DropTable
DROP TABLE "public"."subject_studies";

-- CreateTable
CREATE TABLE "public"."daily_subject_studies" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "is_custom_subject" BOOLEAN NOT NULL DEFAULT false,
    "study_content" TEXT NOT NULL,
    "study_amount" TEXT NOT NULL,
    "study_start_time" TIME,
    "study_end_time" TIME,
    "daily_goal" TEXT NOT NULL,
    "study_date" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "daily_subject_studies_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "daily_subject_studies_user_id_idx" ON "public"."daily_subject_studies"("user_id");

-- CreateIndex
CREATE INDEX "daily_subject_studies_session_id_idx" ON "public"."daily_subject_studies"("session_id");

-- CreateIndex
CREATE INDEX "daily_subject_studies_user_id_session_id_idx" ON "public"."daily_subject_studies"("user_id", "session_id");

-- AddForeignKey
ALTER TABLE "public"."daily_subject_studies" ADD CONSTRAINT "daily_subject_studies_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."daily_subject_studies" ADD CONSTRAINT "daily_subject_studies_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
