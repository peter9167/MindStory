-- AlterTable
ALTER TABLE "public"."self_observation_records" ADD COLUMN     "is_auto_loaded" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "source_time_slot_id" UUID;

-- AlterTable
ALTER TABLE "public"."self_observations" ADD COLUMN     "observation_end_date" DATE,
ADD COLUMN     "observation_start_date" DATE;
