-- DropForeignKey
ALTER TABLE "daily_plans" DROP CONSTRAINT IF EXISTS "daily_plans_user_id_fkey";

-- DropForeignKey
ALTER TABLE "daily_subject_studies" DROP CONSTRAINT IF EXISTS "daily_subject_studies_user_id_fkey";

-- DropForeignKey
ALTER TABLE "roadmap_other_plans" DROP CONSTRAINT IF EXISTS "roadmap_other_plans_user_id_fkey";

-- DropForeignKey
ALTER TABLE "strategic_subject_selections" DROP CONSTRAINT IF EXISTS "strategic_subject_selections_user_id_fkey";

-- DropForeignKey
ALTER TABLE "study_plans" DROP CONSTRAINT IF EXISTS "study_plans_project_goal_id_fkey";

-- DropForeignKey
ALTER TABLE "weekly_plans" DROP CONSTRAINT IF EXISTS "weekly_plans_user_id_fkey";

-- DropIndex
DROP INDEX IF EXISTS "daily_plans_user_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "daily_plans_user_id_session_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "daily_subject_studies_user_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "daily_subject_studies_user_id_session_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "roadmap_other_plans_user_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "roadmap_other_plans_user_id_session_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "strategic_subject_selections_user_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "strategic_subject_selections_user_id_session_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "study_plans_project_goal_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "weekly_plans_user_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "weekly_plans_user_id_session_id_idx";

-- AlterTable
ALTER TABLE "daily_plans" DROP COLUMN IF EXISTS "user_id";

-- AlterTable
ALTER TABLE "daily_subject_studies" DROP COLUMN IF EXISTS "user_id";

-- AlterTable
ALTER TABLE "roadmap_other_plans" DROP COLUMN IF EXISTS "user_id";

-- AlterTable
ALTER TABLE "strategic_subject_selections" DROP COLUMN IF EXISTS "user_id";

-- AlterTable
ALTER TABLE "study_plans" DROP COLUMN IF EXISTS "project_goal_id";

-- AlterTable
ALTER TABLE "weekly_plans" DROP COLUMN IF EXISTS "user_id";
