-- CreateTable
CREATE TABLE "public"."school_timetables" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "periods_per_day" SMALLINT NOT NULL DEFAULT 7,
    "schedule" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "school_timetables_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "school_timetables_user_id_idx" ON "public"."school_timetables"("user_id");

-- CreateIndex
CREATE INDEX "school_timetables_session_id_idx" ON "public"."school_timetables"("session_id");

-- CreateIndex
CREATE INDEX "school_timetables_user_id_session_id_idx" ON "public"."school_timetables"("user_id", "session_id");

-- CreateIndex
CREATE UNIQUE INDEX "school_timetables_user_id_session_id_key" ON "public"."school_timetables"("user_id", "session_id");

-- AddForeignKey
ALTER TABLE "public"."school_timetables" ADD CONSTRAINT "school_timetables_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."school_timetables" ADD CONSTRAINT "school_timetables_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."time_management_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
