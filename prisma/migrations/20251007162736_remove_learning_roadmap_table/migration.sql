/*
  Warnings:

  - You are about to drop the column `roadmap_id` on the `roadmap_other_plans` table. All the data in the column will be lost.
  - You are about to drop the column `roadmap_id` on the `study_goals` table. All the data in the column will be lost.
  - You are about to drop the column `roadmap_id` on the `subject_studies` table. All the data in the column will be lost.
  - You are about to drop the `learning_roadmaps` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[session_id]` on the table `study_goals` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `session_id` to the `roadmap_other_plans` table without a default value. This is not possible if the table is not empty.
  - Added the required column `user_id` to the `roadmap_other_plans` table without a default value. This is not possible if the table is not empty.
  - Added the required column `session_id` to the `study_goals` table without a default value. This is not possible if the table is not empty.
  - Added the required column `user_id` to the `study_goals` table without a default value. This is not possible if the table is not empty.
  - Added the required column `session_id` to the `subject_studies` table without a default value. This is not possible if the table is not empty.
  - Added the required column `user_id` to the `subject_studies` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."learning_roadmaps" DROP CONSTRAINT "learning_roadmaps_session_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."learning_roadmaps" DROP CONSTRAINT "learning_roadmaps_user_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."roadmap_other_plans" DROP CONSTRAINT "roadmap_other_plans_roadmap_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."study_goals" DROP CONSTRAINT "study_goals_roadmap_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."subject_studies" DROP CONSTRAINT "subject_studies_roadmap_id_fkey";

-- DropIndex
DROP INDEX "public"."roadmap_other_plans_roadmap_id_idx";

-- DropIndex
DROP INDEX "public"."study_goals_roadmap_id_idx";

-- DropIndex
DROP INDEX "public"."study_goals_roadmap_id_key";

-- DropIndex
DROP INDEX "public"."subject_studies_roadmap_id_idx";

-- AlterTable
ALTER TABLE "public"."roadmap_other_plans" DROP COLUMN "roadmap_id",
ADD COLUMN     "session_id" UUID NOT NULL,
ADD COLUMN     "user_id" UUID NOT NULL;

-- AlterTable
ALTER TABLE "public"."study_goals" DROP COLUMN "roadmap_id",
ADD COLUMN     "session_id" UUID NOT NULL,
ADD COLUMN     "user_id" UUID NOT NULL;

-- AlterTable
ALTER TABLE "public"."subject_studies" DROP COLUMN "roadmap_id",
ADD COLUMN     "session_id" UUID NOT NULL,
ADD COLUMN     "user_id" UUID NOT NULL;

-- DropTable
DROP TABLE "public"."learning_roadmaps";

-- CreateIndex
CREATE INDEX "roadmap_other_plans_user_id_idx" ON "public"."roadmap_other_plans"("user_id");

-- CreateIndex
CREATE INDEX "roadmap_other_plans_session_id_idx" ON "public"."roadmap_other_plans"("session_id");

-- CreateIndex
CREATE INDEX "roadmap_other_plans_user_id_session_id_idx" ON "public"."roadmap_other_plans"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "study_goals_user_id_idx" ON "public"."study_goals"("user_id");

-- CreateIndex
CREATE INDEX "study_goals_session_id_idx" ON "public"."study_goals"("session_id");

-- CreateIndex
CREATE INDEX "study_goals_user_id_session_id_idx" ON "public"."study_goals"("user_id", "session_id");

-- CreateIndex
CREATE UNIQUE INDEX "study_goals_session_id_key" ON "public"."study_goals"("session_id");

-- CreateIndex
CREATE INDEX "subject_studies_user_id_idx" ON "public"."subject_studies"("user_id");

-- CreateIndex
CREATE INDEX "subject_studies_session_id_idx" ON "public"."subject_studies"("session_id");

-- CreateIndex
CREATE INDEX "subject_studies_user_id_session_id_idx" ON "public"."subject_studies"("user_id", "session_id");

-- AddForeignKey
ALTER TABLE "public"."study_goals" ADD CONSTRAINT "study_goals_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."study_goals" ADD CONSTRAINT "study_goals_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."subject_studies" ADD CONSTRAINT "subject_studies_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."subject_studies" ADD CONSTRAINT "subject_studies_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."roadmap_other_plans" ADD CONSTRAINT "roadmap_other_plans_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."roadmap_other_plans" ADD CONSTRAINT "roadmap_other_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
