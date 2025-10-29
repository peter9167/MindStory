-- AlterTable
ALTER TABLE "public"."self_observation_records" ADD COLUMN     "activity_date" DATE,
ADD COLUMN     "is_fixed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "is_net_study" BOOLEAN NOT NULL DEFAULT false;
