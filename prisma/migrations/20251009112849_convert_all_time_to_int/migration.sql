-- Convert TIME fields to INTEGER (minutes from midnight)

-- 1. study_subjects.weekly_hours: TIME → INTEGER
ALTER TABLE "study_subjects" ADD COLUMN "weekly_hours_new" INTEGER;
UPDATE "study_subjects"
SET "weekly_hours_new" = EXTRACT(HOUR FROM "weekly_hours") * 60 + EXTRACT(MINUTE FROM "weekly_hours")
WHERE "weekly_hours" IS NOT NULL;
ALTER TABLE "study_subjects" DROP COLUMN "weekly_hours";
ALTER TABLE "study_subjects" RENAME COLUMN "weekly_hours_new" TO "weekly_hours";

-- 2. study_plans.expected_hours: TIME → INTEGER
ALTER TABLE "study_plans" ADD COLUMN "expected_hours_new" INTEGER;
UPDATE "study_plans"
SET "expected_hours_new" = EXTRACT(HOUR FROM "expected_hours") * 60 + EXTRACT(MINUTE FROM "expected_hours")
WHERE "expected_hours" IS NOT NULL;
ALTER TABLE "study_plans" DROP COLUMN "expected_hours";
ALTER TABLE "study_plans" RENAME COLUMN "expected_hours_new" TO "expected_hours";

-- 3. self_observation_records.start_time: TIME → INTEGER (NOT NULL)
ALTER TABLE "self_observation_records" ADD COLUMN "start_time_new" INTEGER NOT NULL DEFAULT 0;
UPDATE "self_observation_records"
SET "start_time_new" = EXTRACT(HOUR FROM "start_time") * 60 + EXTRACT(MINUTE FROM "start_time");
ALTER TABLE "self_observation_records" DROP COLUMN "start_time";
ALTER TABLE "self_observation_records" RENAME COLUMN "start_time_new" TO "start_time";

-- 4. self_observation_records.end_time: TIME → INTEGER (NOT NULL)
ALTER TABLE "self_observation_records" ADD COLUMN "end_time_new" INTEGER NOT NULL DEFAULT 0;
UPDATE "self_observation_records"
SET "end_time_new" = EXTRACT(HOUR FROM "end_time") * 60 + EXTRACT(MINUTE FROM "end_time");
ALTER TABLE "self_observation_records" DROP COLUMN "end_time";
ALTER TABLE "self_observation_records" RENAME COLUMN "end_time_new" TO "end_time";

-- 5. daily_subject_studies.study_start_time: TIME → INTEGER
ALTER TABLE "daily_subject_studies" ADD COLUMN "study_start_time_new" INTEGER;
UPDATE "daily_subject_studies"
SET "study_start_time_new" = EXTRACT(HOUR FROM "study_start_time") * 60 + EXTRACT(MINUTE FROM "study_start_time")
WHERE "study_start_time" IS NOT NULL;
ALTER TABLE "daily_subject_studies" DROP COLUMN "study_start_time";
ALTER TABLE "daily_subject_studies" RENAME COLUMN "study_start_time_new" TO "study_start_time";

-- 6. daily_subject_studies.study_end_time: TIME → INTEGER
ALTER TABLE "daily_subject_studies" ADD COLUMN "study_end_time_new" INTEGER;
UPDATE "daily_subject_studies"
SET "study_end_time_new" = EXTRACT(HOUR FROM "study_end_time") * 60 + EXTRACT(MINUTE FROM "study_end_time")
WHERE "study_end_time" IS NOT NULL;
ALTER TABLE "daily_subject_studies" DROP COLUMN "study_end_time";
ALTER TABLE "daily_subject_studies" RENAME COLUMN "study_end_time_new" TO "study_end_time";

-- 7. subject_contents.start_time: TIME → INTEGER
ALTER TABLE "subject_contents" ADD COLUMN "start_time_new" INTEGER;
UPDATE "subject_contents"
SET "start_time_new" = EXTRACT(HOUR FROM "start_time") * 60 + EXTRACT(MINUTE FROM "start_time")
WHERE "start_time" IS NOT NULL;
ALTER TABLE "subject_contents" DROP COLUMN "start_time";
ALTER TABLE "subject_contents" RENAME COLUMN "start_time_new" TO "start_time";

-- 8. subject_contents.end_time: TIME → INTEGER
ALTER TABLE "subject_contents" ADD COLUMN "end_time_new" INTEGER;
UPDATE "subject_contents"
SET "end_time_new" = EXTRACT(HOUR FROM "end_time") * 60 + EXTRACT(MINUTE FROM "end_time")
WHERE "end_time" IS NOT NULL;
ALTER TABLE "subject_contents" DROP COLUMN "end_time";
ALTER TABLE "subject_contents" RENAME COLUMN "end_time_new" TO "end_time";
