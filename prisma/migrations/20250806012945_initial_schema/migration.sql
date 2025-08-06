-- CreateEnum
CREATE TYPE "public"."UserType" AS ENUM ('general', 'camp');

-- CreateEnum
CREATE TYPE "public"."OAuthProvider" AS ENUM ('google', 'kakao', 'naver');

-- CreateEnum
CREATE TYPE "public"."QuestionType" AS ENUM ('personality', 'ability');

-- CreateEnum
CREATE TYPE "public"."HollandCode" AS ENUM ('R', 'I', 'A', 'S', 'E', 'C');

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
CREATE TABLE "public"."self_type_explorations" (
    "id" BIGSERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "career_personality_result_id" BIGINT,
    "is_career_personality_completed" BOOLEAN NOT NULL DEFAULT false,
    "overall_summary" TEXT,
    "recommended_careers" TEXT,
    "development_suggestions" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "self_type_explorations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."holland_code_master" (
    "code" CHAR(1) NOT NULL,
    "name_kr" VARCHAR(50) NOT NULL,
    "name_en" VARCHAR(50) NOT NULL,
    "description" TEXT NOT NULL,
    "characteristics" TEXT NOT NULL,

    CONSTRAINT "holland_code_master_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "public"."career_personality_questions" (
    "id" BIGSERIAL NOT NULL,
    "question_text" TEXT NOT NULL,
    "question_type" "public"."QuestionType" NOT NULL,
    "holland_code" "public"."HollandCode" NOT NULL,
    "correct_score" INTEGER NOT NULL DEFAULT 1,
    "incorrect_score" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "career_personality_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."career_personality_results" (
    "id" BIGSERIAL NOT NULL,
    "user_id" UUID NOT NULL,
    "recommended_career_code" VARCHAR(10),
    "summary" TEXT,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "career_personality_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."career_personality_result_details" (
    "id" BIGSERIAL NOT NULL,
    "result_id" BIGINT NOT NULL,
    "r_personality_score" INTEGER NOT NULL DEFAULT 0,
    "r_ability_score" INTEGER NOT NULL DEFAULT 0,
    "r_total_score" INTEGER NOT NULL DEFAULT 0,
    "i_personality_score" INTEGER NOT NULL DEFAULT 0,
    "i_ability_score" INTEGER NOT NULL DEFAULT 0,
    "i_total_score" INTEGER NOT NULL DEFAULT 0,
    "a_personality_score" INTEGER NOT NULL DEFAULT 0,
    "a_ability_score" INTEGER NOT NULL DEFAULT 0,
    "a_total_score" INTEGER NOT NULL DEFAULT 0,
    "s_personality_score" INTEGER NOT NULL DEFAULT 0,
    "s_ability_score" INTEGER NOT NULL DEFAULT 0,
    "s_total_score" INTEGER NOT NULL DEFAULT 0,
    "e_personality_score" INTEGER NOT NULL DEFAULT 0,
    "e_ability_score" INTEGER NOT NULL DEFAULT 0,
    "e_total_score" INTEGER NOT NULL DEFAULT 0,
    "c_personality_score" INTEGER NOT NULL DEFAULT 0,
    "c_ability_score" INTEGER NOT NULL DEFAULT 0,
    "c_total_score" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "career_personality_result_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."career_personality_responses" (
    "id" BIGSERIAL NOT NULL,
    "result_id" BIGINT NOT NULL,
    "question_id" BIGINT NOT NULL,
    "personality_response" BOOLEAN NOT NULL DEFAULT false,
    "ability_response" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "career_personality_responses_pkey" PRIMARY KEY ("id")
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
CREATE UNIQUE INDEX "self_type_explorations_user_id_key" ON "public"."self_type_explorations"("user_id");

-- AddForeignKey
ALTER TABLE "public"."refresh_tokens" ADD CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."self_type_explorations" ADD CONSTRAINT "self_type_explorations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."self_type_explorations" ADD CONSTRAINT "self_type_explorations_career_personality_result_id_fkey" FOREIGN KEY ("career_personality_result_id") REFERENCES "public"."career_personality_results"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."career_personality_results" ADD CONSTRAINT "career_personality_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."career_personality_result_details" ADD CONSTRAINT "career_personality_result_details_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "public"."career_personality_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."career_personality_responses" ADD CONSTRAINT "career_personality_responses_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "public"."career_personality_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."career_personality_responses" ADD CONSTRAINT "career_personality_responses_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."career_personality_questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
