-- AlterTable
ALTER TABLE "public"."time_management_sessions" ADD COLUMN     "self_observation_completed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "strategic_subjects_completed" BOOLEAN NOT NULL DEFAULT false;
