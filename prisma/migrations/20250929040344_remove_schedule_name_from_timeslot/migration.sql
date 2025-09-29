/*
  Warnings:

  - You are about to drop the column `schedule_name` on the `time_slots` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "public"."time_slots" DROP COLUMN "schedule_name";
