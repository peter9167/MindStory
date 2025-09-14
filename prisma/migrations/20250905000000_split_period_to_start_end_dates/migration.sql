-- CreateEnum
CREATE TYPE "TimeManagementStage" AS ENUM ('NOT_STARTED', 'BASIC_SETUP', 'TIME_TRACKING', 'ANALYSIS', 'OPTIMIZATION');

-- CreateEnum
CREATE TYPE "LearningObjectiveType" AS ENUM ('KNOWLEDGE', 'SKILL', 'ATTITUDE', 'EXPERIENCE');

-- CreateEnum
CREATE TYPE "DifficultyLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT');

-- CreateEnum
CREATE TYPE "StudyStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'ON_HOLD');

-- CreateEnum
CREATE TYPE "PriorityLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "SessionType" AS ENUM ('STUDY', 'PRACTICE', 'REVIEW', 'PROJECT');

-- AddColumn to existing study_subjects table
ALTER TABLE "study_subjects" ADD COLUMN     "period_start_date" TIMESTAMP(3);
ALTER TABLE "study_subjects" ADD COLUMN     "period_end_date" TIMESTAMP(3);

-- Migrate existing period data (assuming period format is "YYYY-MM-DD to YYYY-MM-DD")
UPDATE "study_subjects" 
SET 
    "period_start_date" = CASE 
        WHEN "period" ~ '^\d{4}-\d{2}-\d{2} to \d{4}-\d{2}-\d{2}$' 
        THEN (split_part("period", ' to ', 1))::timestamp
        ELSE NULL
    END,
    "period_end_date" = CASE 
        WHEN "period" ~ '^\d{4}-\d{2}-\d{2} to \d{4}-\d{2}-\d{2}$' 
        THEN (split_part("period", ' to ', 2))::timestamp
        ELSE NULL
    END
WHERE "period" IS NOT NULL;

-- DropColumn
ALTER TABLE "study_subjects" DROP COLUMN "period";