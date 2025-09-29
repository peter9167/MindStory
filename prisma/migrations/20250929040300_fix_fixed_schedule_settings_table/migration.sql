/*
  Warnings:

  - You are about to drop the `weekly_schedules` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "public"."time_slots" DROP CONSTRAINT "time_slots_weekly_schedule_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."weekly_schedules" DROP CONSTRAINT "weekly_schedules_session_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."weekly_schedules" DROP CONSTRAINT "weekly_schedules_user_id_fkey";

-- DropTable
DROP TABLE "public"."weekly_schedules";

-- CreateTable
CREATE TABLE "public"."fixed_schedule_settings" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID,
    "name" VARCHAR(100) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "weekly_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "weekly_schedules_session_id_idx" ON "public"."fixed_schedule_settings"("session_id");

-- CreateIndex
CREATE INDEX "weekly_schedules_user_id_idx" ON "public"."fixed_schedule_settings"("user_id");

-- CreateIndex
CREATE INDEX "weekly_schedules_user_id_session_id_idx" ON "public"."fixed_schedule_settings"("user_id", "session_id");

-- AddForeignKey
ALTER TABLE "public"."fixed_schedule_settings" ADD CONSTRAINT "weekly_schedules_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."fixed_schedule_settings" ADD CONSTRAINT "weekly_schedules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."time_slots" ADD CONSTRAINT "time_slots_weekly_schedule_id_fkey" FOREIGN KEY ("weekly_schedule_id") REFERENCES "public"."fixed_schedule_settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
