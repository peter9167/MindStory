# Supabase 마이그레이션 가이드

## 개요
이 문서는 MindStory 프로젝트를 Supabase PostgreSQL에 배포하기 위한 SQL 쿼리를 포함합니다.

## Supabase 설정 방법

### 1. Supabase 프로젝트 연결 정보 확인
1. [Supabase Dashboard](https://supabase.com/dashboard) 접속
2. 프로젝트 선택 > **Settings** > **Database**
3. **Connection string** 섹션에서:
   - **Transaction pooler** (포트 6543): `DATABASE_URL`로 사용
   - **Direct connection** (포트 5432): `DIRECT_URL`로 사용

### 2. 환경변수 설정 예시
```env
DATABASE_URL="postgresql://postgres.[project-ref]:[password]@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres.[project-ref]:[password]@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres"
```

---

## SQL 마이그레이션 쿼리

아래 SQL을 **Supabase Dashboard > SQL Editor**에서 실행하세요.

### Part 1: Enum 타입 생성

```sql
-- Enum Types
CREATE TYPE "UserType" AS ENUM ('general', 'camp');
CREATE TYPE "UserRole" AS ENUM ('admin', 'teacher', 'normal');
CREATE TYPE "OAuthProvider" AS ENUM ('google', 'kakao', 'naver');
CREATE TYPE "Priority" AS ENUM ('높음', '보통', '낮음');
CREATE TYPE "DayOfWeek" AS ENUM ('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday');
CREATE TYPE "ActivityCategory" AS ENUM ('study', 'work', 'exercise', 'meal', 'rest', 'hobby', 'social', 'self-care', 'other');
CREATE TYPE "QuizDifficulty" AS ENUM ('easy', 'medium', 'hard');
CREATE TYPE "QuizQuestionType" AS ENUM ('multiple-choice', 'ox');
```

### Part 2: 기본 테이블 생성

```sql
-- Users 테이블
CREATE TABLE "users" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "email" VARCHAR(255) UNIQUE NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "profile_img_url" VARCHAR(500),
    "school" VARCHAR(100),
    "grade" VARCHAR(50),
    "address" VARCHAR(255),
    "phone_number" VARCHAR(20),
    "oauth_provider" "OAuthProvider" NOT NULL,
    "oauth_id" VARCHAR(255) NOT NULL,
    "user_type" "UserType",
    "role" "UserRole" DEFAULT 'normal' NOT NULL,
    "profile_completed" BOOLEAN DEFAULT false NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    UNIQUE ("oauth_provider", "oauth_id")
);

CREATE INDEX "users_email_idx" ON "users"("email");
CREATE INDEX "users_oauth_provider_oauth_id_idx" ON "users"("oauth_provider", "oauth_id");
CREATE INDEX "users_role_idx" ON "users"("role");

-- Refresh Tokens 테이블
CREATE TABLE "refresh_tokens" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "token" TEXT UNIQUE NOT NULL,
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "refresh_tokens_user_id_idx" ON "refresh_tokens"("user_id");
CREATE INDEX "refresh_tokens_token_idx" ON "refresh_tokens"("token");

-- Groups 테이블
CREATE TABLE "groups" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "name" VARCHAR(200) UNIQUE NOT NULL,
    "created_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "groups_created_by_idx" ON "groups"("created_by");
CREATE INDEX "groups_name_idx" ON "groups"("name");

-- Group Memberships 테이블
CREATE TABLE "group_memberships" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "group_id" UUID NOT NULL REFERENCES "groups"("id") ON DELETE CASCADE,
    "added_by" UUID NOT NULL,
    "joined_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    UNIQUE ("user_id", "group_id")
);

CREATE INDEX "group_memberships_user_id_idx" ON "group_memberships"("user_id");
CREATE INDEX "group_memberships_group_id_idx" ON "group_memberships"("group_id");

-- Teacher Groups 테이블
CREATE TABLE "teacher_groups" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "teacher_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "group_id" UUID NOT NULL REFERENCES "groups"("id") ON DELETE CASCADE,
    "assigned_by" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    UNIQUE ("teacher_id", "group_id")
);

CREATE INDEX "teacher_groups_teacher_id_idx" ON "teacher_groups"("teacher_id");
CREATE INDEX "teacher_groups_group_id_idx" ON "teacher_groups"("group_id");
```

### Part 3: Time Management 테이블

```sql
-- Time Management Sessions 테이블
CREATE TABLE "time_management_sessions" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "session_name" VARCHAR(200) NOT NULL,
    "description" TEXT,
    "current_step" INTEGER DEFAULT 1 NOT NULL,
    "is_completed" BOOLEAN DEFAULT false NOT NULL,
    "time_management_completed" BOOLEAN DEFAULT false NOT NULL,
    "project_planning_completed" BOOLEAN DEFAULT false NOT NULL,
    "fixed_schedule_completed" BOOLEAN DEFAULT false NOT NULL,
    "self_observation_completed" BOOLEAN DEFAULT false NOT NULL,
    "strategic_subjects_completed" BOOLEAN DEFAULT false NOT NULL,
    "learning_roadmap_completed" BOOLEAN DEFAULT false NOT NULL,
    "monthly_planning_completed" BOOLEAN DEFAULT false NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "disabled_sections" JSONB,
    "end_date" DATE,
    "start_date" DATE
);

CREATE INDEX "time_management_sessions_user_id_idx" ON "time_management_sessions"("user_id");
CREATE INDEX "time_management_sessions_user_id_is_completed_idx" ON "time_management_sessions"("user_id", "is_completed");

-- Study Subjects 테이블
CREATE TABLE "study_subjects" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "session_id" UUID REFERENCES "time_management_sessions"("id"),
    "subject" VARCHAR(100) NOT NULL,
    "purpose" TEXT NOT NULL,
    "priority" "Priority",
    "role_performance" VARCHAR(50),
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "weekly_hours" INTEGER,
    "learning_period" VARCHAR(20),
    "publisher" VARCHAR(100),
    "textbook_name" VARCHAR(200) NOT NULL
);

CREATE INDEX "study_subjects_user_id_idx" ON "study_subjects"("user_id");
CREATE INDEX "study_subjects_session_id_idx" ON "study_subjects"("session_id");
CREATE INDEX "study_subjects_user_id_session_id_idx" ON "study_subjects"("user_id", "session_id");
```

### Part 4: Project Planning 테이블

```sql
-- Project Plans 테이블
CREATE TABLE "project_plans" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "session_id" UUID UNIQUE NOT NULL REFERENCES "time_management_sessions"("id") ON DELETE CASCADE,
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "project_name" VARCHAR(200) NOT NULL,
    "strategy" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "project_plans_user_id_idx" ON "project_plans"("user_id");
CREATE INDEX "project_plans_user_id_session_id_idx" ON "project_plans"("user_id", "session_id");

-- Project Goals 테이블
CREATE TABLE "project_goals" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "project_plan_id" UUID NOT NULL REFERENCES "project_plans"("id") ON DELETE CASCADE,
    "category" VARCHAR(100) NOT NULL,
    "goal" TEXT NOT NULL,
    "confirmed" BOOLEAN DEFAULT false NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "project_goals_project_plan_id_idx" ON "project_goals"("project_plan_id");

-- Study Plans 테이블
CREATE TABLE "study_plans" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "project_plan_id" UUID NOT NULL REFERENCES "project_plans"("id") ON DELETE CASCADE,
    "subject" VARCHAR(100) NOT NULL,
    "learning_content" TEXT NOT NULL,
    "target_goal" TEXT NOT NULL,
    "resources" TEXT NOT NULL,
    "confirmed" BOOLEAN DEFAULT false NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "expected_hours" INTEGER
);

CREATE INDEX "study_plans_project_plan_id_idx" ON "study_plans"("project_plan_id");

-- Other Plans 테이블
CREATE TABLE "other_plans" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "project_plan_id" UUID NOT NULL REFERENCES "project_plans"("id") ON DELETE CASCADE,
    "plan_content" TEXT NOT NULL,
    "expected_period_start_date" DATE,
    "expected_period_end_date" DATE,
    "confirmed" BOOLEAN DEFAULT false NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "other_plans_project_plan_id_idx" ON "other_plans"("project_plan_id");
```

### Part 5: Fixed Schedule 테이블

```sql
-- Fixed Schedule Settings 테이블
CREATE TABLE "fixed_schedule_settings" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "session_id" UUID REFERENCES "time_management_sessions"("id"),
    "name" VARCHAR(100) NOT NULL,
    "start_date" DATE,
    "end_date" DATE,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "weekly_schedules_session_id_idx" ON "fixed_schedule_settings"("session_id");
CREATE INDEX "weekly_schedules_user_id_idx" ON "fixed_schedule_settings"("user_id");
CREATE INDEX "weekly_schedules_user_id_session_id_idx" ON "fixed_schedule_settings"("user_id", "session_id");

-- Net Study Times 테이블
CREATE TABLE "net_study_times" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "date" DATE UNIQUE NOT NULL,
    "duration" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "net_study_times_date_idx" ON "net_study_times"("date");

-- Time Slots 테이블
CREATE TABLE "time_slots" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "weekly_schedule_id" UUID NOT NULL REFERENCES "fixed_schedule_settings"("id") ON DELETE CASCADE,
    "start_date_time" TIMESTAMPTZ(6) NOT NULL,
    "end_date_time" TIMESTAMPTZ(6) NOT NULL,
    "activity" VARCHAR(200) NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "is_fixed" BOOLEAN DEFAULT false NOT NULL,
    "study_hours" DOUBLE PRECISION,
    "net_study_time_id" UUID REFERENCES "net_study_times"("id"),
    "is_net_study" BOOLEAN DEFAULT false NOT NULL
);

CREATE INDEX "time_slots_weekly_schedule_id_idx" ON "time_slots"("weekly_schedule_id");
CREATE INDEX "time_slots_weekly_schedule_id_start_date_time_idx" ON "time_slots"("weekly_schedule_id", "start_date_time");
CREATE INDEX "time_slots_start_date_time_end_date_time_idx" ON "time_slots"("start_date_time", "end_date_time");
CREATE INDEX "time_slots_is_fixed_idx" ON "time_slots"("is_fixed");
CREATE INDEX "time_slots_net_study_time_id_idx" ON "time_slots"("net_study_time_id");
```

### Part 6: Self Observation 테이블

```sql
-- Self Observations 테이블
CREATE TABLE "self_observations" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL REFERENCES "time_management_sessions"("id") ON DELETE CASCADE,
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "observation_date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "observation_end_date" DATE,
    "observation_start_date" DATE
);

CREATE INDEX "self_observations_user_id_idx" ON "self_observations"("user_id");
CREATE INDEX "self_observations_session_id_idx" ON "self_observations"("session_id");
CREATE INDEX "self_observations_user_id_session_id_idx" ON "self_observations"("user_id", "session_id");

-- Self Observation Records 테이블
CREATE TABLE "self_observation_records" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "self_observation_id" UUID NOT NULL REFERENCES "self_observations"("id") ON DELETE CASCADE,
    "activity" VARCHAR(200) NOT NULL,
    "satisfaction_level" SMALLINT NOT NULL,
    "obstacle_factors" TEXT,
    "conversion_method" TEXT,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "start_time" INTEGER NOT NULL,
    "end_time" INTEGER NOT NULL,
    "is_auto_loaded" BOOLEAN DEFAULT false NOT NULL,
    "source_time_slot_id" UUID,
    "activity_date" DATE,
    "is_fixed" BOOLEAN DEFAULT false NOT NULL,
    "is_net_study" BOOLEAN DEFAULT false NOT NULL,
    "is_overnight" BOOLEAN DEFAULT false NOT NULL
);

CREATE INDEX "self_observation_records_self_observation_id_idx" ON "self_observation_records"("self_observation_id");
```

### Part 7: Strategic Subject 테이블

```sql
-- Strategic Subject Selections 테이블
CREATE TABLE "strategic_subject_selections" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "session_id" UUID UNIQUE NOT NULL REFERENCES "time_management_sessions"("id") ON DELETE CASCADE,
    "grade_level" SMALLINT NOT NULL,
    "semester" SMALLINT NOT NULL,
    "exam_type" VARCHAR(50) NOT NULL,
    "education_stage" VARCHAR(50) NOT NULL,
    "rating_system" VARCHAR(20) NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "other_subjects_text" TEXT,
    "total_score" VARCHAR(50)
);

-- Strategic Subjects 테이블
CREATE TABLE "strategic_subjects" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "strategic_selection_id" UUID NOT NULL REFERENCES "strategic_subject_selections"("id") ON DELETE CASCADE,
    "subject_name" VARCHAR(100) NOT NULL,
    "score" VARCHAR(20),
    "grade_level" VARCHAR(10) NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "exam_type" VARCHAR(100),
    "grade" VARCHAR(50),
    "semester" VARCHAR(50),
    "table_position" VARCHAR(10) DEFAULT 'left' NOT NULL
);

CREATE INDEX "strategic_subjects_strategic_selection_id_idx" ON "strategic_subjects"("strategic_selection_id");

-- Strategic Subject Plans 테이블
CREATE TABLE "strategic_subject_plans" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "strategic_selection_id" UUID NOT NULL REFERENCES "strategic_subject_selections"("id") ON DELETE CASCADE,
    "rank_order" SMALLINT NOT NULL,
    "strategic_subject" VARCHAR(100) NOT NULL,
    "subject_name" VARCHAR(100) NOT NULL,
    "target_score" INTEGER,
    "grade_target" VARCHAR(10) NOT NULL,
    "study_materials" TEXT,
    "support_resources" TEXT,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "is_from_study_plan" BOOLEAN DEFAULT false NOT NULL
);

CREATE INDEX "strategic_subject_plans_strategic_selection_id_idx" ON "strategic_subject_plans"("strategic_selection_id");

-- Other Subjects 테이블
CREATE TABLE "other_subjects" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "strategic_selection_id" UUID NOT NULL REFERENCES "strategic_subject_selections"("id") ON DELETE CASCADE,
    "subject_name" VARCHAR(100) NOT NULL,
    "score" INTEGER,
    "grade_level" VARCHAR(10) NOT NULL,
    "table_position" VARCHAR(10) DEFAULT 'left' NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "other_subjects_strategic_selection_id_idx" ON "other_subjects"("strategic_selection_id");

-- Exam Scopes 테이블
CREATE TABLE "exam_scopes" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "strategic_selection_id" UUID NOT NULL REFERENCES "strategic_subject_selections"("id") ON DELETE CASCADE,
    "subject_name" VARCHAR(100) NOT NULL,
    "expected_scope" TEXT NOT NULL,
    "page_count" INTEGER,
    "study_materials" TEXT,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "exam_scopes_strategic_selection_id_idx" ON "exam_scopes"("strategic_selection_id");
```

### Part 8: Learning Roadmap 테이블

```sql
-- Study Goals 테이블
CREATE TABLE "study_goals" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "target_rank" VARCHAR(100) DEFAULT '' NOT NULL,
    "total_subject_score" VARCHAR(100) DEFAULT '' NOT NULL,
    "strategic_subject_score" VARCHAR(100) DEFAULT '' NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "session_id" UUID UNIQUE NOT NULL REFERENCES "time_management_sessions"("id") ON DELETE CASCADE,
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "session_end_date" DATE,
    "session_goal" VARCHAR(500) DEFAULT '' NOT NULL,
    "session_name" VARCHAR(200) DEFAULT '' NOT NULL,
    "session_start_date" DATE
);

CREATE INDEX "study_goals_user_id_idx" ON "study_goals"("user_id");
CREATE INDEX "study_goals_session_id_idx" ON "study_goals"("session_id");
CREATE INDEX "study_goals_user_id_session_id_idx" ON "study_goals"("user_id", "session_id");

-- Daily Subject Studies 테이블
CREATE TABLE "daily_subject_studies" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "session_id" UUID NOT NULL REFERENCES "time_management_sessions"("id") ON DELETE CASCADE,
    "subject" VARCHAR(100) NOT NULL,
    "is_custom_subject" BOOLEAN DEFAULT false NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "textbook" VARCHAR(255) DEFAULT '' NOT NULL,
    "learning_content" TEXT DEFAULT '' NOT NULL,
    "allocated_duration" INTEGER,
    "publisher" VARCHAR(255) DEFAULT '' NOT NULL,
    "study_date" JSONB,
    "daily_goal" INTEGER,
    "study_chapters" VARCHAR(255) DEFAULT '' NOT NULL,
    "study_pages" VARCHAR(255) DEFAULT '' NOT NULL
);

CREATE INDEX "daily_subject_studies_session_id_idx" ON "daily_subject_studies"("session_id");

-- Roadmap Other Plans 테이블
CREATE TABLE "roadmap_other_plans" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "plan_content" TEXT NOT NULL,
    "focus_items" TEXT DEFAULT '' NOT NULL,
    "achievement_strategy" TEXT DEFAULT '' NOT NULL,
    "things_to_give_up" TEXT DEFAULT '' NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "session_id" UUID NOT NULL REFERENCES "time_management_sessions"("id") ON DELETE CASCADE,
    "expected_period_start_date" DATE,
    "expected_period_end_date" DATE
);

CREATE INDEX "roadmap_other_plans_session_id_idx" ON "roadmap_other_plans"("session_id");
```

### Part 9: Monthly/Weekly/Daily Planning 테이블

```sql
-- Monthly Plans 테이블
CREATE TABLE "monthly_plans" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "session_id" UUID REFERENCES "time_management_sessions"("id"),
    "date" DATE NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "media_score" SMALLINT,
    "note_score" SMALLINT,
    "preview_score" SMALLINT,
    "review_score" SMALLINT,
    "class_score" SMALLINT,
    "posture_score" SMALLINT
);

CREATE INDEX "monthly_plans_user_id_idx" ON "monthly_plans"("user_id");
CREATE INDEX "monthly_plans_session_id_idx" ON "monthly_plans"("session_id");
CREATE INDEX "monthly_plans_user_id_session_id_idx" ON "monthly_plans"("user_id", "session_id");
CREATE INDEX "monthly_plans_user_id_date_idx" ON "monthly_plans"("user_id", "date");

-- Subject Contents 테이블
CREATE TABLE "subject_contents" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "subject" VARCHAR(100) NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "monthly_plan_id" UUID NOT NULL REFERENCES "monthly_plans"("id") ON DELETE CASCADE,
    "source_subject_study_id" UUID,
    "achievement_strategy" TEXT,
    "focus_items" TEXT,
    "plan_content" TEXT,
    "source_roadmap_other_plan_id" UUID,
    "things_to_give_up" TEXT,
    "textbook" VARCHAR(200),
    "learning_content" TEXT,
    "chapter" VARCHAR(50),
    "pages" VARCHAR(50),
    "expected_period_start_date" DATE,
    "expected_period_end_date" DATE,
    "allocated_duration" INTEGER,
    "display_color" VARCHAR(20),
    "date" DATE,
    "publisher" VARCHAR(200)
);

CREATE INDEX "subject_contents_monthly_plan_id_idx" ON "subject_contents"("monthly_plan_id");
CREATE INDEX "subject_contents_source_subject_study_id_idx" ON "subject_contents"("source_subject_study_id");
CREATE INDEX "subject_contents_source_roadmap_other_plan_id_idx" ON "subject_contents"("source_roadmap_other_plan_id");
CREATE INDEX "subject_contents_date_idx" ON "subject_contents"("date");

-- Weekly Plans 테이블
CREATE TABLE "weekly_plans" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "session_id" UUID REFERENCES "time_management_sessions"("id"),
    "week_start_date" DATE NOT NULL,
    "week_end_date" DATE NOT NULL,
    "date" DATE NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "textbook" VARCHAR(200),
    "learning_content" TEXT,
    "source_subject_content_id" UUID,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "allocated_duration" INTEGER,
    "publisher" VARCHAR(200),
    "start_time" INTEGER,
    "end_time" INTEGER,
    "execution_order" SMALLINT,
    "study_chapters" TEXT,
    "study_pages" TEXT,
    "source_daily_study_id" UUID
);

CREATE INDEX "weekly_plans_session_id_idx" ON "weekly_plans"("session_id");
CREATE INDEX "weekly_plans_week_start_date_week_end_date_idx" ON "weekly_plans"("week_start_date", "week_end_date");
CREATE INDEX "weekly_plans_source_subject_content_id_idx" ON "weekly_plans"("source_subject_content_id");
CREATE INDEX "weekly_plans_source_daily_study_id_idx" ON "weekly_plans"("source_daily_study_id");

-- Daily Plans 테이블
CREATE TABLE "daily_plans" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "session_id" UUID REFERENCES "time_management_sessions"("id"),
    "date" DATE NOT NULL,
    "weekly_plan_id" UUID REFERENCES "weekly_plans"("id"),
    "subject" VARCHAR(100) NOT NULL,
    "textbook" VARCHAR(200),
    "learning_content" TEXT,
    "execution_order" SMALLINT,
    "progress" SMALLINT,
    "self_study_story" TEXT,
    "core_talk" TEXT,
    "meta" TEXT,
    "reflection" TEXT,
    "source_weekly_plan_id" UUID,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "media_score" SMALLINT,
    "memory_score" SMALLINT,
    "note_score" SMALLINT,
    "preview_score" SMALLINT,
    "review_score" SMALLINT,
    "understanding_score" SMALLINT,
    "number_score" SMALLINT,
    "start_time" INTEGER,
    "end_time" INTEGER,
    "publisher" VARCHAR(100)
);

CREATE INDEX "daily_plans_session_id_idx" ON "daily_plans"("session_id");
CREATE INDEX "daily_plans_date_idx" ON "daily_plans"("date");
CREATE INDEX "daily_plans_weekly_plan_id_idx" ON "daily_plans"("weekly_plan_id");
CREATE INDEX "daily_plans_source_weekly_plan_id_idx" ON "daily_plans"("source_weekly_plan_id");
```

### Part 10: Quiz 테이블

```sql
-- Quiz Results 테이블
CREATE TABLE "quiz_results" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "session_id" UUID NOT NULL REFERENCES "time_management_sessions"("id") ON DELETE CASCADE,
    "plan_id" UUID NOT NULL REFERENCES "daily_plans"("id") ON DELETE CASCADE,
    "subject" VARCHAR(100) NOT NULL,
    "textbook" VARCHAR(200),
    "title" VARCHAR(200),
    "date" DATE NOT NULL,
    "difficulty" "QuizDifficulty" NOT NULL,
    "question_count" SMALLINT NOT NULL,
    "score" SMALLINT NOT NULL,
    "correct_count" SMALLINT NOT NULL,
    "total_count" SMALLINT NOT NULL,
    "generated_at" TIMESTAMPTZ(6) NOT NULL,
    "solved_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "quiz_results_user_id_idx" ON "quiz_results"("user_id");
CREATE INDEX "quiz_results_session_id_idx" ON "quiz_results"("session_id");
CREATE INDEX "quiz_results_plan_id_idx" ON "quiz_results"("plan_id");
CREATE INDEX "quiz_results_user_id_session_id_idx" ON "quiz_results"("user_id", "session_id");
CREATE INDEX "quiz_results_date_idx" ON "quiz_results"("date");

-- Quiz Questions 테이블
CREATE TABLE "quiz_questions" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "quiz_result_id" UUID NOT NULL REFERENCES "quiz_results"("id") ON DELETE CASCADE,
    "question_type" "QuizQuestionType" NOT NULL,
    "question" TEXT NOT NULL,
    "options" JSONB,
    "correct_answer" VARCHAR(500) NOT NULL,
    "explanation" TEXT,
    "display_order" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "quiz_questions_quiz_result_id_idx" ON "quiz_questions"("quiz_result_id");
CREATE INDEX "quiz_questions_quiz_result_id_display_order_idx" ON "quiz_questions"("quiz_result_id", "display_order");

-- User Answers 테이블
CREATE TABLE "user_answers" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "quiz_result_id" UUID NOT NULL REFERENCES "quiz_results"("id") ON DELETE CASCADE,
    "question_id" UUID NOT NULL REFERENCES "quiz_questions"("id") ON DELETE CASCADE,
    "answer" VARCHAR(500) NOT NULL,
    "is_correct" BOOLEAN NOT NULL,
    "answered_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    UNIQUE ("quiz_result_id", "question_id")
);

CREATE INDEX "user_answers_quiz_result_id_idx" ON "user_answers"("quiz_result_id");
CREATE INDEX "user_answers_question_id_idx" ON "user_answers"("question_id");
```

### Part 11: School Timetable 테이블

```sql
-- School Timetables 테이블
CREATE TABLE "school_timetables" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "session_id" UUID NOT NULL REFERENCES "time_management_sessions"("id") ON DELETE CASCADE,
    "periods_per_day" SMALLINT DEFAULT 7 NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "is_active" BOOLEAN DEFAULT true NOT NULL
);

CREATE INDEX "school_timetables_user_id_idx" ON "school_timetables"("user_id");
CREATE INDEX "school_timetables_session_id_idx" ON "school_timetables"("session_id");
CREATE INDEX "school_timetables_user_id_session_id_idx" ON "school_timetables"("user_id", "session_id");
CREATE INDEX "school_timetables_is_active_idx" ON "school_timetables"("is_active");

-- Timetable Cells 테이블
CREATE TABLE "timetable_cells" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "timetable_id" UUID NOT NULL REFERENCES "school_timetables"("id") ON DELETE CASCADE,
    "user_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "day_of_week" "DayOfWeek" NOT NULL,
    "period" SMALLINT NOT NULL,
    "subject" VARCHAR(100) DEFAULT '' NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    "updated_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL,
    UNIQUE ("timetable_id", "day_of_week", "period")
);

CREATE INDEX "timetable_cells_timetable_id_idx" ON "timetable_cells"("timetable_id");
```

### Part 12: Assessment 테이블

```sql
-- Time Management Assessments 테이블
CREATE TABLE "time_management_assessments" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID UNIQUE NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "user_name" VARCHAR(100) NOT NULL,
    "user_grade" VARCHAR(50) NOT NULL,
    "time_awareness" SMALLINT NOT NULL,
    "time_allocation" SMALLINT NOT NULL,
    "gap_time" SMALLINT NOT NULL,
    "plan_design" SMALLINT NOT NULL,
    "self_check" SMALLINT NOT NULL,
    "execution_control" SMALLINT NOT NULL,
    "total_score" SMALLINT NOT NULL,
    "answers" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "time_management_assessments_user_id_idx" ON "time_management_assessments"("user_id");
CREATE INDEX "time_management_assessments_created_at_idx" ON "time_management_assessments"("created_at");

-- Cognitive Learning Assessments 테이블
CREATE TABLE "cognitive_learning_assessments" (
    "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_id" UUID UNIQUE NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "user_name" VARCHAR(100) NOT NULL,
    "user_school" VARCHAR(100) NOT NULL,
    "vocabulary" SMALLINT NOT NULL,
    "comprehension" SMALLINT NOT NULL,
    "perceptual_representation" SMALLINT NOT NULL,
    "numeracy" SMALLINT NOT NULL,
    "spatial_perception" SMALLINT NOT NULL,
    "spatial_reasoning" SMALLINT NOT NULL,
    "academic_attitude" SMALLINT NOT NULL,
    "learning_style" VARCHAR(20) NOT NULL,
    "answers" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) DEFAULT now() NOT NULL
);

CREATE INDEX "cognitive_learning_assessments_user_id_idx" ON "cognitive_learning_assessments"("user_id");
CREATE INDEX "cognitive_learning_assessments_created_at_idx" ON "cognitive_learning_assessments"("created_at");
```

---

## Vercel 환경변수 설정

Vercel Dashboard > Settings > Environment Variables에서 다음 변수들을 설정하세요:

| 변수명 | 설명 |
|--------|------|
| `DATABASE_URL` | Supabase Transaction Pooler URL (포트 6543) |
| `DIRECT_URL` | Supabase Direct URL (포트 5432) |
| `NEXTAUTH_URL` | `https://your-app.vercel.app` |
| `NEXTAUTH_SECRET` | `openssl rand -base64 32`로 생성 |
| `JWT_SECRET` | `openssl rand -base64 32`로 생성 |
| `GOOGLE_CLIENT_ID` | Google OAuth 클라이언트 ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth 클라이언트 시크릿 |
| `KAKAO_CLIENT_ID` | Kakao 앱 키 |
| `KAKAO_CLIENT_SECRET` | Kakao 시크릿 |
| `NAVER_CLIENT_ID` | Naver 클라이언트 ID |
| `NAVER_CLIENT_SECRET` | Naver 클라이언트 시크릿 |
| `GEMINI_API_KEY` | Google AI API 키 |

---

## OAuth Redirect URI 설정

배포 후 각 OAuth Provider 콘솔에서 Redirect URI를 추가하세요:

### Google Cloud Console
- `https://your-app.vercel.app/api/auth/callback/google`

### Kakao Developers
- `https://your-app.vercel.app/api/auth/callback/kakao`

### Naver Developers
- `https://your-app.vercel.app/api/auth/callback/naver`

---

## 배포 체크리스트

- [ ] Supabase 프로젝트 생성 및 연결 정보 확인
- [ ] Supabase SQL Editor에서 마이그레이션 쿼리 실행 (Part 1-12)
- [ ] Vercel에 GitHub 저장소 연결
- [ ] Vercel 환경변수 설정
- [ ] OAuth Provider별 Redirect URI 추가
- [ ] 배포 완료 후 테스트
