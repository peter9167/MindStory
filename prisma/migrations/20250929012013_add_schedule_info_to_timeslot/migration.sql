-- AlterTable
ALTER TABLE "public"."time_slots" ADD COLUMN     "schedule_end_date" DATE,
ADD COLUMN     "schedule_name" VARCHAR(100),
ADD COLUMN     "schedule_start_date" DATE;
