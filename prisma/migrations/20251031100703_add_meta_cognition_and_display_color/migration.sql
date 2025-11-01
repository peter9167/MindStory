-- AlterTable
ALTER TABLE "public"."subject_contents" ADD COLUMN     "display_color" VARCHAR(20),
ADD COLUMN     "source_meta_cognition_id" UUID;

-- CreateTable
CREATE TABLE "public"."meta_cognitions" (
    "id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "expected_period_start_date" DATE,
    "expected_period_end_date" DATE,
    "focus_items" TEXT NOT NULL DEFAULT '',
    "achievement_strategy" TEXT NOT NULL DEFAULT '',
    "things_to_give_up" TEXT NOT NULL DEFAULT '',
    "study_date" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "meta_cognitions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "meta_cognitions_user_id_idx" ON "public"."meta_cognitions"("user_id");

-- CreateIndex
CREATE INDEX "meta_cognitions_session_id_idx" ON "public"."meta_cognitions"("session_id");

-- CreateIndex
CREATE INDEX "meta_cognitions_user_id_session_id_idx" ON "public"."meta_cognitions"("user_id", "session_id");

-- CreateIndex
CREATE INDEX "subject_contents_source_meta_cognition_id_idx" ON "public"."subject_contents"("source_meta_cognition_id");

-- AddForeignKey
ALTER TABLE "public"."meta_cognitions" ADD CONSTRAINT "meta_cognitions_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."meta_cognitions" ADD CONSTRAINT "meta_cognitions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
