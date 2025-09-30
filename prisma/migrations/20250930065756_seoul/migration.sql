-- CreateEnum
CREATE TYPE "public"."UserType" AS ENUM ('general', 'camp');

-- CreateEnum
CREATE TYPE "public"."OAuthProvider" AS ENUM ('google', 'kakao', 'naver');

-- CreateEnum
CREATE TYPE "public"."Priority" AS ENUM ('높음', '보통', '낮음');

-- CreateEnum
CREATE TYPE "public"."DayOfWeek" AS ENUM ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday');

-- CreateEnum
CREATE TYPE "public"."ActivityCategory" AS ENUM ('study', 'work', 'exercise', 'meal', 'rest', 'hobby', 'social', 'self-care', 'other');

-- CreateTable
CREATE TABLE "public"."users" (
    "id" UUID NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "profile_img_url" VARCHAR(500),
    "school" VARCHAR(100),
    "grade" VARCHAR(50),
    "address" VARCHAR(255),
    "phone_number" VARCHAR(20),
    "oauth_provider" "public"."OAuthProvider" NOT NULL,
    "oauth_id" VARCHAR(255) NOT NULL,
    "user_type" "public"."UserType",
    "profile_completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."refresh_tokens" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."time_management_sessions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "current_step" INTEGER NOT NULL DEFAULT 1,
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "time_management_completed" BOOLEAN NOT NULL DEFAULT false,
    "project_planning_completed" BOOLEAN NOT NULL DEFAULT false,
    "fixed_schedule_completed" BOOLEAN NOT NULL DEFAULT false,
    "self_observation_completed" BOOLEAN NOT NULL DEFAULT false,
    "strategic_subjects_completed" BOOLEAN NOT NULL DEFAULT false,
    "learning_roadmap_completed" BOOLEAN NOT NULL DEFAULT false,
    "monthly_planning_completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "time_management_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."study_subjects" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID,
    "subject" VARCHAR(100) NOT NULL,
    "textbook" VARCHAR(200) NOT NULL,
    "purpose" TEXT NOT NULL,
    "priority" "public"."Priority" NOT NULL DEFAULT '보통',
    "weekly_hours" INTEGER NOT NULL DEFAULT 0,
    "role_performance" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "period_start_date" DATE,
    "period_end_date" DATE,
    "progress_status" VARCHAR(20) NOT NULL DEFAULT '현재까지',

    CONSTRAINT "study_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."project_plans" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "project_name" VARCHAR(200) NOT NULL,
    "strategy" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "project_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."project_goals" (
    "id" UUID NOT NULL,
    "project_plan_id" UUID NOT NULL,
    "category" VARCHAR(100) NOT NULL,
    "goal" TEXT NOT NULL,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "project_goals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."study_plans" (
    "id" UUID NOT NULL,
    "project_plan_id" UUID NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "learning_content" TEXT NOT NULL,
    "target_goal" TEXT NOT NULL,
    "resources" TEXT NOT NULL,
    "expected_hours" INTEGER NOT NULL,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "project_goal_id" UUID,

    CONSTRAINT "study_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."other_plans" (
    "id" UUID NOT NULL,
    "project_plan_id" UUID NOT NULL,
    "plan_content" TEXT NOT NULL,
    "expected_period_start_date" DATE,
    "expected_period_end_date" DATE,
    "confirmed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "other_plans_pkey" PRIMARY KEY ("id")
);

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

-- CreateTable
CREATE TABLE "public"."time_slots" (
    "id" UUID NOT NULL,
    "weekly_schedule_id" UUID NOT NULL,
    "start_date_time" TIMESTAMPTZ(6) NOT NULL,
    "end_date_time" TIMESTAMPTZ(6) NOT NULL,
    "activity" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "is_fixed" BOOLEAN NOT NULL DEFAULT false,
    "study_hours" DOUBLE PRECISION,
    "net_study_duration" INTEGER DEFAULT 0,

    CONSTRAINT "time_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."self_observations" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "observation_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "self_observations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."self_observation_records" (
    "id" UUID NOT NULL,
    "self_observation_id" UUID NOT NULL,
    "activity" VARCHAR(200) NOT NULL,
    "start_time" VARCHAR(10) NOT NULL,
    "end_time" VARCHAR(10) NOT NULL,
    "satisfaction_level" SMALLINT NOT NULL,
    "obstacle_factors" TEXT,
    "conversion_method" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "self_observation_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."strategic_subject_selections" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "grade_level" SMALLINT NOT NULL,
    "semester" SMALLINT NOT NULL,
    "exam_type" VARCHAR(50) NOT NULL,
    "education_stage" VARCHAR(50) NOT NULL,
    "rating_system" VARCHAR(20) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "strategic_subject_selections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."strategic_subjects" (
    "id" UUID NOT NULL,
    "strategic_selection_id" UUID NOT NULL,
    "subject_name" VARCHAR(100) NOT NULL,
    "score" INTEGER,
    "grade_level" VARCHAR(10) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "strategic_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."strategic_subject_plans" (
    "id" UUID NOT NULL,
    "strategic_selection_id" UUID NOT NULL,
    "rank_order" SMALLINT NOT NULL,
    "strategic_subject" VARCHAR(100) NOT NULL,
    "subject_name" VARCHAR(100) NOT NULL,
    "target_score" INTEGER,
    "grade_target" VARCHAR(10) NOT NULL,
    "study_materials" TEXT,
    "support_resources" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "strategic_subject_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."other_subjects" (
    "id" UUID NOT NULL,
    "strategic_selection_id" UUID NOT NULL,
    "subject_name" VARCHAR(100) NOT NULL,
    "score" INTEGER,
    "grade_level" VARCHAR(10) NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "other_subjects_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."exam_scopes" (
    "id" UUID NOT NULL,
    "strategic_selection_id" UUID NOT NULL,
    "subject_name" VARCHAR(100) NOT NULL,
    "expected_scope" TEXT NOT NULL,
    "page_count" INTEGER,
    "study_materials" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "exam_scopes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."learning_roadmaps" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "roadmap_title" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "learning_roadmaps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."study_periods" (
    "id" UUID NOT NULL,
    "roadmap_id" UUID NOT NULL,
    "period_type" VARCHAR(100) NOT NULL,
    "day_of_week" "public"."DayOfWeek" NOT NULL,
    "study_hours" INTEGER NOT NULL,
    "total_subjects" TEXT,
    "total_target_score" TEXT,
    "first_half_subjects" TEXT,
    "first_half_target_score" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "study_periods_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."subject_learnings" (
    "id" UUID NOT NULL,
    "roadmap_id" UUID NOT NULL,
    "subject_name" VARCHAR(100) NOT NULL,
    "learning_material" TEXT NOT NULL,
    "learning_amount" TEXT NOT NULL,
    "learning_time" TEXT NOT NULL,
    "learning_goal" TEXT NOT NULL,
    "learning_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subject_learnings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."other_plan_metas" (
    "id" UUID NOT NULL,
    "roadmap_id" UUID NOT NULL,
    "plan_name" VARCHAR(200) NOT NULL,
    "expected_timing" TEXT NOT NULL,
    "key_points" TEXT,
    "achievement_strategy" TEXT,
    "desired_outcomes" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "other_plan_metas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."monthly_plans" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID,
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
CREATE TABLE "public"."subject_contents" (
    "id" UUID NOT NULL,
    "daily_study_plan_id" UUID NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "content" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "subject_contents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "public"."users"("email");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "public"."users"("email");

-- CreateIndex
CREATE INDEX "users_oauth_provider_oauth_id_idx" ON "public"."users"("oauth_provider", "oauth_id");

-- CreateIndex
CREATE UNIQUE INDEX "users_oauth_provider_oauth_id_key" ON "public"."users"("oauth_provider", "oauth_id");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_key" ON "public"."refresh_tokens"("token");

-- CreateIndex
CREATE INDEX "refresh_tokens_user_id_idx" ON "public"."refresh_tokens"("user_id");

-- CreateIndex
CREATE INDEX "refresh_tokens_token_idx" ON "public"."refresh_tokens"("token");

-- CreateIndex
CREATE INDEX "time_management_sessions_user_id_idx" ON "public"."time_management_sessions"("user_id");

-- CreateIndex
CREATE INDEX "time_management_sessions_user_id_is_completed_idx" ON "public"."time_management_sessions"("user_id", "is_completed");

-- CreateIndex
CREATE INDEX "study_subjects_user_id_idx" ON "public"."study_subjects"("user_id");

-- CreateIndex
CREATE INDEX "study_subjects_session_id_idx" ON "public"."study_subjects"("session_id");

-- CreateIndex
CREATE INDEX "study_subjects_user_id_session_id_idx" ON "public"."study_subjects"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "project_plans_user_id_idx" ON "public"."project_plans"("user_id");

-- CreateIndex
CREATE INDEX "project_plans_session_id_idx" ON "public"."project_plans"("session_id");

-- CreateIndex
CREATE INDEX "project_plans_user_id_session_id_idx" ON "public"."project_plans"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "project_goals_project_plan_id_idx" ON "public"."project_goals"("project_plan_id");

-- CreateIndex
CREATE INDEX "study_plans_project_plan_id_idx" ON "public"."study_plans"("project_plan_id");

-- CreateIndex
CREATE INDEX "study_plans_project_goal_id_idx" ON "public"."study_plans"("project_goal_id");

-- CreateIndex
CREATE INDEX "other_plans_project_plan_id_idx" ON "public"."other_plans"("project_plan_id");

-- CreateIndex
CREATE INDEX "weekly_schedules_session_id_idx" ON "public"."fixed_schedule_settings"("session_id");

-- CreateIndex
CREATE INDEX "weekly_schedules_user_id_idx" ON "public"."fixed_schedule_settings"("user_id");

-- CreateIndex
CREATE INDEX "weekly_schedules_user_id_session_id_idx" ON "public"."fixed_schedule_settings"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "time_slots_weekly_schedule_id_idx" ON "public"."time_slots"("weekly_schedule_id");

-- CreateIndex
CREATE INDEX "time_slots_weekly_schedule_id_start_date_time_idx" ON "public"."time_slots"("weekly_schedule_id", "start_date_time");

-- CreateIndex
CREATE INDEX "time_slots_start_date_time_end_date_time_idx" ON "public"."time_slots"("start_date_time", "end_date_time");

-- CreateIndex
CREATE INDEX "time_slots_is_fixed_idx" ON "public"."time_slots"("is_fixed");

-- CreateIndex
CREATE INDEX "self_observations_user_id_idx" ON "public"."self_observations"("user_id");

-- CreateIndex
CREATE INDEX "self_observations_session_id_idx" ON "public"."self_observations"("session_id");

-- CreateIndex
CREATE INDEX "self_observations_user_id_session_id_idx" ON "public"."self_observations"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "self_observation_records_self_observation_id_idx" ON "public"."self_observation_records"("self_observation_id");

-- CreateIndex
CREATE INDEX "strategic_subject_selections_user_id_idx" ON "public"."strategic_subject_selections"("user_id");

-- CreateIndex
CREATE INDEX "strategic_subject_selections_session_id_idx" ON "public"."strategic_subject_selections"("session_id");

-- CreateIndex
CREATE INDEX "strategic_subject_selections_user_id_session_id_idx" ON "public"."strategic_subject_selections"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "strategic_subjects_strategic_selection_id_idx" ON "public"."strategic_subjects"("strategic_selection_id");

-- CreateIndex
CREATE INDEX "strategic_subject_plans_strategic_selection_id_idx" ON "public"."strategic_subject_plans"("strategic_selection_id");

-- CreateIndex
CREATE INDEX "other_subjects_strategic_selection_id_idx" ON "public"."other_subjects"("strategic_selection_id");

-- CreateIndex
CREATE INDEX "exam_scopes_strategic_selection_id_idx" ON "public"."exam_scopes"("strategic_selection_id");

-- CreateIndex
CREATE INDEX "learning_roadmaps_user_id_idx" ON "public"."learning_roadmaps"("user_id");

-- CreateIndex
CREATE INDEX "learning_roadmaps_session_id_idx" ON "public"."learning_roadmaps"("session_id");

-- CreateIndex
CREATE INDEX "learning_roadmaps_user_id_session_id_idx" ON "public"."learning_roadmaps"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "study_periods_roadmap_id_idx" ON "public"."study_periods"("roadmap_id");

-- CreateIndex
CREATE INDEX "subject_learnings_roadmap_id_idx" ON "public"."subject_learnings"("roadmap_id");

-- CreateIndex
CREATE INDEX "other_plan_metas_roadmap_id_idx" ON "public"."other_plan_metas"("roadmap_id");

-- CreateIndex
CREATE INDEX "monthly_plans_user_id_idx" ON "public"."monthly_plans"("user_id");

-- CreateIndex
CREATE INDEX "monthly_plans_session_id_idx" ON "public"."monthly_plans"("session_id");

-- CreateIndex
CREATE INDEX "monthly_plans_user_id_session_id_idx" ON "public"."monthly_plans"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "monthly_plans_user_id_date_idx" ON "public"."monthly_plans"("user_id", "date");

-- CreateIndex
CREATE UNIQUE INDEX "daily_study_plans_monthly_plan_id_key" ON "public"."daily_study_plans"("monthly_plan_id");

-- CreateIndex
CREATE INDEX "subject_contents_daily_study_plan_id_idx" ON "public"."subject_contents"("daily_study_plan_id");

-- AddForeignKey
ALTER TABLE "public"."refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."time_management_sessions" ADD CONSTRAINT "time_management_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."study_subjects" ADD CONSTRAINT "study_subjects_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."study_subjects" ADD CONSTRAINT "study_subjects_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_plans" ADD CONSTRAINT "project_plans_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_plans" ADD CONSTRAINT "project_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."project_goals" ADD CONSTRAINT "project_goals_project_plan_id_fkey" FOREIGN KEY ("project_plan_id") REFERENCES "public"."project_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."study_plans" ADD CONSTRAINT "study_plans_project_goal_id_fkey" FOREIGN KEY ("project_goal_id") REFERENCES "public"."project_goals"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."study_plans" ADD CONSTRAINT "study_plans_project_plan_id_fkey" FOREIGN KEY ("project_plan_id") REFERENCES "public"."project_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."other_plans" ADD CONSTRAINT "other_plans_project_plan_id_fkey" FOREIGN KEY ("project_plan_id") REFERENCES "public"."project_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."fixed_schedule_settings" ADD CONSTRAINT "weekly_schedules_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."fixed_schedule_settings" ADD CONSTRAINT "weekly_schedules_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."time_slots" ADD CONSTRAINT "time_slots_weekly_schedule_id_fkey" FOREIGN KEY ("weekly_schedule_id") REFERENCES "public"."fixed_schedule_settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."self_observations" ADD CONSTRAINT "self_observations_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."self_observations" ADD CONSTRAINT "self_observations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."self_observation_records" ADD CONSTRAINT "self_observation_records_self_observation_id_fkey" FOREIGN KEY ("self_observation_id") REFERENCES "public"."self_observations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."strategic_subject_selections" ADD CONSTRAINT "strategic_subject_selections_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."strategic_subject_selections" ADD CONSTRAINT "strategic_subject_selections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."strategic_subjects" ADD CONSTRAINT "strategic_subjects_strategic_selection_id_fkey" FOREIGN KEY ("strategic_selection_id") REFERENCES "public"."strategic_subject_selections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."strategic_subject_plans" ADD CONSTRAINT "strategic_subject_plans_strategic_selection_id_fkey" FOREIGN KEY ("strategic_selection_id") REFERENCES "public"."strategic_subject_selections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."other_subjects" ADD CONSTRAINT "other_subjects_strategic_selection_id_fkey" FOREIGN KEY ("strategic_selection_id") REFERENCES "public"."strategic_subject_selections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."exam_scopes" ADD CONSTRAINT "exam_scopes_strategic_selection_id_fkey" FOREIGN KEY ("strategic_selection_id") REFERENCES "public"."strategic_subject_selections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."learning_roadmaps" ADD CONSTRAINT "learning_roadmaps_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."learning_roadmaps" ADD CONSTRAINT "learning_roadmaps_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."study_periods" ADD CONSTRAINT "study_periods_roadmap_id_fkey" FOREIGN KEY ("roadmap_id") REFERENCES "public"."learning_roadmaps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."subject_learnings" ADD CONSTRAINT "subject_learnings_roadmap_id_fkey" FOREIGN KEY ("roadmap_id") REFERENCES "public"."learning_roadmaps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."other_plan_metas" ADD CONSTRAINT "other_plan_metas_roadmap_id_fkey" FOREIGN KEY ("roadmap_id") REFERENCES "public"."learning_roadmaps"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."monthly_plans" ADD CONSTRAINT "monthly_plans_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."monthly_plans" ADD CONSTRAINT "monthly_plans_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."daily_study_plans" ADD CONSTRAINT "daily_study_plans_monthly_plan_id_fkey" FOREIGN KEY ("monthly_plan_id") REFERENCES "public"."monthly_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."subject_contents" ADD CONSTRAINT "subject_contents_daily_study_plan_id_fkey" FOREIGN KEY ("daily_study_plan_id") REFERENCES "public"."daily_study_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
