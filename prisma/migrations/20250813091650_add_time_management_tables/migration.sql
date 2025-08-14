-- CreateEnum
CREATE TYPE "public"."InputMethod" AS ENUM ('survey', 'direct');

-- CreateEnum
CREATE TYPE "public"."Priority" AS ENUM ('높음', '보통', '낮음');

-- CreateEnum
CREATE TYPE "public"."DayOfWeek" AS ENUM ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday');

-- CreateEnum
CREATE TYPE "public"."ActivityCategory" AS ENUM ('study', 'work', 'exercise', 'meal', 'rest', 'hobby', 'social', 'self-care', 'other');

-- CreateEnum
CREATE TYPE "public"."AttitudeType" AS ENUM ('preview', 'note', 'review', 'understand', 'remember', 'media');

-- AlterTable
ALTER TABLE "public"."career_personality_results" ADD COLUMN     "input_method" "public"."InputMethod" NOT NULL DEFAULT 'survey';

-- CreateTable
CREATE TABLE "public"."career_personality_analysis" (
    "id" BIGSERIAL NOT NULL,
    "career_result_id" BIGINT NOT NULL,
    "major_field" TEXT,
    "major_department" TEXT,
    "suitable_job" TEXT,
    "personality_traits" TEXT,
    "work_traits" TEXT,
    "learning_preference" TEXT,
    "comprehensive_profile" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "career_personality_analysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."study_subjects" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "textbook" VARCHAR(200) NOT NULL,
    "purpose" TEXT NOT NULL,
    "priority" "public"."Priority" NOT NULL DEFAULT '보통',
    "weekly_hours" INTEGER NOT NULL DEFAULT 0,
    "period" VARCHAR(100) NOT NULL,
    "role_performance" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "study_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."weekly_schedules" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "weekly_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."time_slots" (
    "id" UUID NOT NULL,
    "weekly_schedule_id" UUID NOT NULL,
    "day" "public"."DayOfWeek" NOT NULL,
    "start_time" VARCHAR(10) NOT NULL,
    "end_time" VARCHAR(10) NOT NULL,
    "activity" VARCHAR(100) NOT NULL,
    "category" "public"."ActivityCategory" NOT NULL DEFAULT 'study',
    "color" VARCHAR(10),
    "description" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "time_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."monthly_plans" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "date" DATE NOT NULL,
    "description" TEXT,
    "background_color" VARCHAR(10),
    "border_color" VARCHAR(10),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "monthly_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."daily_study_plans" (
    "id" UUID NOT NULL,
    "monthly_plan_id" UUID NOT NULL,
    "meta" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "daily_study_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."learning_attitudes" (
    "id" UUID NOT NULL,
    "daily_study_plan_id" UUID NOT NULL,
    "type" "public"."AttitudeType" NOT NULL,
    "is_checked" BOOLEAN NOT NULL DEFAULT false,
    "start_time" VARCHAR(10),
    "end_time" VARCHAR(10),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "learning_attitudes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."subject_contents" (
    "id" UUID NOT NULL,
    "daily_study_plan_id" UUID NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subject_contents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."weekly_plan_rows" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "week_label" VARCHAR(20) NOT NULL,
    "start_date" DATE,
    "end_date" DATE,
    "monday" TEXT NOT NULL DEFAULT '',
    "tuesday" TEXT NOT NULL DEFAULT '',
    "wednesday" TEXT NOT NULL DEFAULT '',
    "thursday" TEXT NOT NULL DEFAULT '',
    "friday" TEXT NOT NULL DEFAULT '',
    "saturday" TEXT NOT NULL DEFAULT '',
    "sunday" TEXT NOT NULL DEFAULT '',
    "monday_completed" BOOLEAN NOT NULL DEFAULT false,
    "tuesday_completed" BOOLEAN NOT NULL DEFAULT false,
    "wednesday_completed" BOOLEAN NOT NULL DEFAULT false,
    "thursday_completed" BOOLEAN NOT NULL DEFAULT false,
    "friday_completed" BOOLEAN NOT NULL DEFAULT false,
    "saturday_completed" BOOLEAN NOT NULL DEFAULT false,
    "sunday_completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "weekly_plan_rows_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "career_personality_analysis_career_result_id_key" ON "public"."career_personality_analysis"("career_result_id");

-- CreateIndex
CREATE INDEX "study_subjects_user_id_idx" ON "public"."study_subjects"("user_id");

-- CreateIndex
CREATE INDEX "weekly_schedules_user_id_idx" ON "public"."weekly_schedules"("user_id");

-- CreateIndex
CREATE INDEX "weekly_schedules_user_id_is_active_idx" ON "public"."weekly_schedules"("user_id", "is_active");

-- CreateIndex
CREATE INDEX "time_slots_weekly_schedule_id_idx" ON "public"."time_slots"("weekly_schedule_id");

-- CreateIndex
CREATE INDEX "time_slots_weekly_schedule_id_day_idx" ON "public"."time_slots"("weekly_schedule_id", "day");

-- CreateIndex
CREATE INDEX "monthly_plans_user_id_idx" ON "public"."monthly_plans"("user_id");

-- CreateIndex
CREATE INDEX "monthly_plans_user_id_date_idx" ON "public"."monthly_plans"("user_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_study_plans_monthly_plan_id_key" ON "public"."daily_study_plans"("monthly_plan_id");

-- CreateIndex
CREATE INDEX "learning_attitudes_daily_study_plan_id_idx" ON "public"."learning_attitudes"("daily_study_plan_id");

-- CreateIndex
CREATE UNIQUE INDEX "learning_attitudes_daily_study_plan_id_type_key" ON "public"."learning_attitudes"("daily_study_plan_id", "type");

-- CreateIndex
CREATE INDEX "subject_contents_daily_study_plan_id_idx" ON "public"."subject_contents"("daily_study_plan_id");

-- CreateIndex
CREATE INDEX "weekly_plan_rows_user_id_idx" ON "public"."weekly_plan_rows"("user_id");

-- CreateIndex
CREATE INDEX "weekly_plan_rows_user_id_week_label_idx" ON "public"."weekly_plan_rows"("user_id", "week_label");

-- AddForeignKey
ALTER TABLE "public"."career_personality_analysis" ADD CONSTRAINT "career_personality_analysis_career_result_id_fkey" FOREIGN KEY ("career_result_id") REFERENCES "public"."career_personality_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."study_subjects" ADD CONSTRAINT "study_subjects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."weekly_schedules" ADD CONSTRAINT "weekly_schedules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."time_slots" ADD CONSTRAINT "time_slots_weekly_schedule_id_fkey" FOREIGN KEY ("weekly_schedule_id") REFERENCES "public"."weekly_schedules"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."monthly_plans" ADD CONSTRAINT "monthly_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."daily_study_plans" ADD CONSTRAINT "daily_study_plans_monthly_plan_id_fkey" FOREIGN KEY ("monthly_plan_id") REFERENCES "public"."monthly_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."learning_attitudes" ADD CONSTRAINT "learning_attitudes_daily_study_plan_id_fkey" FOREIGN KEY ("daily_study_plan_id") REFERENCES "public"."daily_study_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."subject_contents" ADD CONSTRAINT "subject_contents_daily_study_plan_id_fkey" FOREIGN KEY ("daily_study_plan_id") REFERENCES "public"."daily_study_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."weekly_plan_rows" ADD CONSTRAINT "weekly_plan_rows_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
