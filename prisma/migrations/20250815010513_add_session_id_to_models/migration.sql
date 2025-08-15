-- AlterTable
ALTER TABLE "public"."monthly_plans" ADD COLUMN     "session_id" UUID;

-- AlterTable
ALTER TABLE "public"."study_subjects" ADD COLUMN     "session_id" UUID;

-- AlterTable
ALTER TABLE "public"."weekly_plan_rows" ADD COLUMN     "session_id" UUID;

-- AlterTable
ALTER TABLE "public"."weekly_schedules" ADD COLUMN     "session_id" UUID;

-- CreateIndex
CREATE INDEX "monthly_plans_session_id_idx" ON "public"."monthly_plans"("session_id");

-- CreateIndex
CREATE INDEX "monthly_plans_user_id_session_id_idx" ON "public"."monthly_plans"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "study_subjects_session_id_idx" ON "public"."study_subjects"("session_id");

-- CreateIndex
CREATE INDEX "study_subjects_user_id_session_id_idx" ON "public"."study_subjects"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "weekly_plan_rows_session_id_idx" ON "public"."weekly_plan_rows"("session_id");

-- CreateIndex
CREATE INDEX "weekly_plan_rows_user_id_session_id_idx" ON "public"."weekly_plan_rows"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "weekly_schedules_session_id_idx" ON "public"."weekly_schedules"("session_id");

-- CreateIndex
CREATE INDEX "weekly_schedules_user_id_session_id_idx" ON "public"."weekly_schedules"("user_id", "session_id");

-- AddForeignKey
ALTER TABLE "public"."study_subjects" ADD CONSTRAINT "study_subjects_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."weekly_schedules" ADD CONSTRAINT "weekly_schedules_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."monthly_plans" ADD CONSTRAINT "monthly_plans_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."weekly_plan_rows" ADD CONSTRAINT "weekly_plan_rows_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;
