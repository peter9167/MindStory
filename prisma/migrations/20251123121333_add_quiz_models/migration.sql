-- CreateEnum
CREATE TYPE "public"."QuizDifficulty" AS ENUM ('easy', 'medium', 'hard');

-- CreateEnum
CREATE TYPE "public"."QuizQuestionType" AS ENUM ('multiple-choice', 'ox');

-- CreateTable
CREATE TABLE "public"."quiz_results" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "plan_id" UUID NOT NULL,
    "subject" VARCHAR(100) NOT NULL,
    "textbook" VARCHAR(200),
    "title" VARCHAR(200),
    "date" DATE NOT NULL,
    "difficulty" "public"."QuizDifficulty" NOT NULL,
    "question_count" SMALLINT NOT NULL,
    "score" SMALLINT NOT NULL,
    "correct_count" SMALLINT NOT NULL,
    "total_count" SMALLINT NOT NULL,
    "generated_at" TIMESTAMPTZ(6) NOT NULL,
    "solved_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "quiz_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."quiz_questions" (
    "id" UUID NOT NULL,
    "quiz_result_id" UUID NOT NULL,
    "question_type" "public"."QuizQuestionType" NOT NULL,
    "question" TEXT NOT NULL,
    "options" JSONB,
    "correct_answer" VARCHAR(500) NOT NULL,
    "explanation" TEXT,
    "display_order" SMALLINT NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "quiz_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."user_answers" (
    "id" UUID NOT NULL,
    "quiz_result_id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "answer" VARCHAR(500) NOT NULL,
    "is_correct" BOOLEAN NOT NULL,
    "answered_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quiz_results_user_id_idx" ON "public"."quiz_results"("user_id");

-- CreateIndex
CREATE INDEX "quiz_results_session_id_idx" ON "public"."quiz_results"("session_id");

-- CreateIndex
CREATE INDEX "quiz_results_plan_id_idx" ON "public"."quiz_results"("plan_id");

-- CreateIndex
CREATE INDEX "quiz_results_user_id_session_id_idx" ON "public"."quiz_results"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "quiz_results_date_idx" ON "public"."quiz_results"("date");

-- CreateIndex
CREATE INDEX "quiz_questions_quiz_result_id_idx" ON "public"."quiz_questions"("quiz_result_id");

-- CreateIndex
CREATE INDEX "quiz_questions_quiz_result_id_display_order_idx" ON "public"."quiz_questions"("quiz_result_id", "display_order");

-- CreateIndex
CREATE INDEX "user_answers_quiz_result_id_idx" ON "public"."user_answers"("quiz_result_id");

-- CreateIndex
CREATE INDEX "user_answers_question_id_idx" ON "public"."user_answers"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_answers_quiz_result_id_question_id_key" ON "public"."user_answers"("quiz_result_id", "question_id");

-- AddForeignKey
ALTER TABLE "public"."quiz_results" ADD CONSTRAINT "quiz_results_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."quiz_results" ADD CONSTRAINT "quiz_results_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."quiz_results" ADD CONSTRAINT "quiz_results_plan_id_fkey" FOREIGN KEY ("plan_id") REFERENCES "public"."daily_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."quiz_questions" ADD CONSTRAINT "quiz_questions_quiz_result_id_fkey" FOREIGN KEY ("quiz_result_id") REFERENCES "public"."quiz_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_answers" ADD CONSTRAINT "user_answers_quiz_result_id_fkey" FOREIGN KEY ("quiz_result_id") REFERENCES "public"."quiz_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."user_answers" ADD CONSTRAINT "user_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "public"."quiz_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
