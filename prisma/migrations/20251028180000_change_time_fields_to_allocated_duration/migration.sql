-- AlterTable: DailySubjectStudy
-- Add allocatedDuration column
ALTER TABLE "daily_subject_studies" ADD COLUMN "allocated_duration" INTEGER;

-- Convert existing data: allocatedDuration = endTime - startTime
UPDATE "daily_subject_studies"
SET "allocated_duration" = "end_time" - "start_time"
WHERE "start_time" IS NOT NULL AND "end_time" IS NOT NULL;

-- Drop old columns
ALTER TABLE "daily_subject_studies" DROP COLUMN "start_time";
ALTER TABLE "daily_subject_studies" DROP COLUMN "end_time";


-- AlterTable: SubjectContent
-- Add allocatedDuration column
ALTER TABLE "subject_contents" ADD COLUMN "allocated_duration" INTEGER;

-- Convert existing data: allocatedDuration = endTime - startTime
UPDATE "subject_contents"
SET "allocated_duration" = "end_time" - "start_time"
WHERE "start_time" IS NOT NULL AND "end_time" IS NOT NULL;

-- Drop old columns
ALTER TABLE "subject_contents" DROP COLUMN "start_time";
ALTER TABLE "subject_contents" DROP COLUMN "end_time";


-- AlterTable: WeeklyPlan
-- Add allocatedDuration column
ALTER TABLE "weekly_plans" ADD COLUMN "allocated_duration" INTEGER;

-- Convert existing data: allocatedDuration = endTime - startTime
UPDATE "weekly_plans"
SET "allocated_duration" = "end_time" - "start_time"
WHERE "start_time" IS NOT NULL AND "end_time" IS NOT NULL;

-- Drop old columns
ALTER TABLE "weekly_plans" DROP COLUMN "start_time";
ALTER TABLE "weekly_plans" DROP COLUMN "end_time";


-- AlterTable: DailyPlan
-- Add allocatedDuration column
ALTER TABLE "daily_plans" ADD COLUMN "allocated_duration" INTEGER;

-- Convert existing data: allocatedDuration = endTime - startTime
UPDATE "daily_plans"
SET "allocated_duration" = "end_time" - "start_time"
WHERE "start_time" IS NOT NULL AND "end_time" IS NOT NULL;

-- Drop old columns
ALTER TABLE "daily_plans" DROP COLUMN "start_time";
ALTER TABLE "daily_plans" DROP COLUMN "end_time";
