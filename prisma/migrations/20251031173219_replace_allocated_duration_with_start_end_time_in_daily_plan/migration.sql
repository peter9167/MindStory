-- AlterTable: Replace allocatedDuration with startTime and endTime in daily_plans
ALTER TABLE "daily_plans" DROP COLUMN "allocated_duration";

ALTER TABLE "daily_plans" ADD COLUMN "start_time" INTEGER;
ALTER TABLE "daily_plans" ADD COLUMN "end_time" INTEGER;
