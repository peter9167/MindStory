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
    "monthly_planning_completed" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "time_management_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "time_management_sessions_user_id_idx" ON "public"."time_management_sessions"("user_id");

-- CreateIndex
CREATE INDEX "time_management_sessions_user_id_is_completed_idx" ON "public"."time_management_sessions"("user_id", "is_completed");

-- AddForeignKey
ALTER TABLE "public"."time_management_sessions" ADD CONSTRAINT "time_management_sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
