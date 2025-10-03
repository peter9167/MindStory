/*
  Warnings:

  - You are about to drop the column `net_study_duration` on the `time_slots` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."time_slots" DROP COLUMN "net_study_duration",
ADD COLUMN     "net_study_time_id" UUID;

-- CreateTable
CREATE TABLE "public"."net_study_times" (
    "id" UUID NOT NULL,
    "date" DATE NOT NULL,
    "duration" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "net_study_times_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "net_study_times_date_key" ON "public"."net_study_times"("date");

-- CreateIndex
CREATE INDEX "net_study_times_date_idx" ON "public"."net_study_times"("date");

-- CreateIndex
CREATE INDEX "time_slots_net_study_time_id_idx" ON "public"."time_slots"("net_study_time_id");

-- AddForeignKey
ALTER TABLE "public"."time_slots" ADD CONSTRAINT "time_slots_net_study_time_id_fkey" FOREIGN KEY ("net_study_time_id") REFERENCES "public"."net_study_times"("id") ON DELETE SET NULL ON UPDATE CASCADE;
