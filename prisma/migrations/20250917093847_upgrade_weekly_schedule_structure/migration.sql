-- CreateEnum
CREATE TYPE "public"."StudyTimeType" AS ENUM ('fixed_time', 'available_time', 'study_time', 'break_time');

-- AlterTable
ALTER TABLE "public"."time_slots" ADD COLUMN     "activity_type" "public"."ActivityCategory" NOT NULL DEFAULT 'other',
ADD COLUMN     "is_fixed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "notes" VARCHAR(500),
ADD COLUMN     "priority" "public"."Priority" DEFAULT '보통',
ALTER COLUMN "activity" SET DATA TYPE VARCHAR(200);

-- AlterTable
ALTER TABLE "public"."weekly_schedules" ADD COLUMN     "is_template" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "total_study_hours" DOUBLE PRECISION;

-- CreateTable
CREATE TABLE "public"."study_time_entries" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID,
    "weekly_schedule_id" UUID,
    "day" "public"."DayOfWeek" NOT NULL,
    "start_time" VARCHAR(10) NOT NULL,
    "end_time" VARCHAR(10) NOT NULL,
    "activity" VARCHAR(200) NOT NULL,
    "activity_type" "public"."ActivityCategory" NOT NULL DEFAULT 'study',
    "time_type" "public"."StudyTimeType" NOT NULL DEFAULT 'study_time',
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "actual_start_time" VARCHAR(10),
    "actual_end_time" VARCHAR(10),
    "notes" VARCHAR(500),
    "study_hours" DOUBLE PRECISION,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "study_time_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "study_time_entries_user_id_idx" ON "public"."study_time_entries"("user_id");

-- CreateIndex
CREATE INDEX "study_time_entries_session_id_idx" ON "public"."study_time_entries"("session_id");

-- CreateIndex
CREATE INDEX "study_time_entries_weekly_schedule_id_idx" ON "public"."study_time_entries"("weekly_schedule_id");

-- CreateIndex
CREATE INDEX "study_time_entries_user_id_session_id_idx" ON "public"."study_time_entries"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "study_time_entries_user_id_day_start_time_idx" ON "public"."study_time_entries"("user_id", "day", "start_time");

-- CreateIndex
CREATE INDEX "study_time_entries_activity_type_time_type_idx" ON "public"."study_time_entries"("activity_type", "time_type");

-- CreateIndex
CREATE INDEX "study_time_entries_is_completed_time_type_idx" ON "public"."study_time_entries"("is_completed", "time_type");

-- CreateIndex
CREATE UNIQUE INDEX "study_time_entries_user_id_session_id_day_start_time_end_ti_key" ON "public"."study_time_entries"("user_id", "session_id", "day", "start_time", "end_time");

-- CreateIndex
CREATE INDEX "time_slots_weekly_schedule_id_day_start_time_idx" ON "public"."time_slots"("weekly_schedule_id", "day", "start_time");

-- CreateIndex
CREATE INDEX "time_slots_activity_type_idx" ON "public"."time_slots"("activity_type");

-- CreateIndex
CREATE INDEX "weekly_schedules_user_id_is_template_idx" ON "public"."weekly_schedules"("user_id", "is_template");

-- AddForeignKey
ALTER TABLE "public"."study_time_entries" ADD CONSTRAINT "study_time_entries_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."study_time_entries" ADD CONSTRAINT "study_time_entries_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."study_time_entries" ADD CONSTRAINT "study_time_entries_weekly_schedule_id_fkey" FOREIGN KEY ("weekly_schedule_id") REFERENCES "public"."weekly_schedules"("id") ON DELETE SET NULL ON UPDATE CASCADE;
