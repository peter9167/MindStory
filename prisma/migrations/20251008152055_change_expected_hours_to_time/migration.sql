/*
  Warnings:

  - The `expected_hours` column on the `study_plans` table is being changed from INT to TIME.
  - Existing data will be converted (e.g., 3 hours -> '03:00:00').

*/
-- Step 1: Add a temporary column
ALTER TABLE "public"."study_plans" ADD COLUMN "expected_hours_temp" TIME;

-- Step 2: Convert existing INT values (hours) to TIME format
-- Example: 3 -> '03:00:00', 10 -> '10:00:00'
UPDATE "public"."study_plans"
SET "expected_hours_temp" = MAKE_TIME("expected_hours", 0, 0)
WHERE "expected_hours" IS NOT NULL;

-- Step 3: Drop the old column
ALTER TABLE "public"."study_plans" DROP COLUMN "expected_hours";

-- Step 4: Rename the temp column to the original name
ALTER TABLE "public"."study_plans" RENAME COLUMN "expected_hours_temp" TO "expected_hours";
