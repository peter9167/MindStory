/*
  Warnings:

  - You are about to drop the column `observation_name` on the `self_observations` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."self_observations" DROP COLUMN "observation_name";

-- AlterTable
ALTER TABLE "public"."study_plans" ADD COLUMN     "project_goal_id" UUID;

-- AlterTable
ALTER TABLE "public"."time_slots" ADD COLUMN     "net_study_duration" INTEGER DEFAULT 0;

-- CreateIndex
CREATE INDEX "study_plans_project_goal_id_idx" ON "public"."study_plans"("project_goal_id");

-- AddForeignKey
ALTER TABLE "public"."study_plans" ADD CONSTRAINT "study_plans_project_goal_id_fkey" FOREIGN KEY ("project_goal_id") REFERENCES "public"."project_goals"("id") ON DELETE SET NULL ON UPDATE CASCADE;
