-- AlterTable: Add planType field to MonthlyPlan
-- 1. Add plan_type column with default 'daily'
ALTER TABLE "monthly_plans" ADD COLUMN "plan_type" VARCHAR(20) NOT NULL DEFAULT 'daily';

-- 2. Create index for plan_type
CREATE INDEX "monthly_plans_plan_type_idx" ON "monthly_plans"("plan_type");

-- 3. Update existing records to have planType = 'daily'
-- (Already done by default value, but explicit for clarity)
UPDATE "monthly_plans" SET "plan_type" = 'daily' WHERE "plan_type" IS NULL OR "plan_type" = '';
