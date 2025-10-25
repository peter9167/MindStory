-- AlterTable: Update DailySubjectStudy structure
-- 1. Add new columns with default values
ALTER TABLE "daily_subject_studies" ADD COLUMN "textbook" TEXT NOT NULL DEFAULT '';
ALTER TABLE "daily_subject_studies" ADD COLUMN "learning_content" TEXT NOT NULL DEFAULT '';
ALTER TABLE "daily_subject_studies" ADD COLUMN "time" INTEGER;

-- 2. Migrate existing data: copy study_content to learning_content
UPDATE "daily_subject_studies" SET "learning_content" = COALESCE("study_content", '');

-- 3. Optionally migrate time data: calculate time as (end_time - start_time)
UPDATE "daily_subject_studies"
SET "time" = ("study_end_time" - "study_start_time")
WHERE "study_start_time" IS NOT NULL AND "study_end_time" IS NOT NULL;

-- 4. Drop old columns
ALTER TABLE "daily_subject_studies" DROP COLUMN "study_content";
ALTER TABLE "daily_subject_studies" DROP COLUMN "study_start_time";
ALTER TABLE "daily_subject_studies" DROP COLUMN "study_end_time";
