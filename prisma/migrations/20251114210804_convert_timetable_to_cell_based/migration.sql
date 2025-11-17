-- CreateTable
CREATE TABLE "timetable_cells" (
    "id" UUID NOT NULL,
    "timetable_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "day_of_week" "DayOfWeek" NOT NULL,
    "period" SMALLINT NOT NULL,
    "subject" VARCHAR(100) NOT NULL DEFAULT '',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "timetable_cells_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "timetable_cells_user_id_idx" ON "timetable_cells"("user_id");

-- CreateIndex
CREATE INDEX "timetable_cells_session_id_idx" ON "timetable_cells"("session_id");

-- CreateIndex
CREATE INDEX "timetable_cells_timetable_id_idx" ON "timetable_cells"("timetable_id");

-- CreateIndex
CREATE INDEX "timetable_cells_user_id_session_id_idx" ON "timetable_cells"("user_id", "session_id");

-- CreateIndex
CREATE UNIQUE INDEX "timetable_cells_timetable_id_day_of_week_period_key" ON "timetable_cells"("timetable_id", "day_of_week", "period");

-- AddForeignKey
ALTER TABLE "timetable_cells" ADD CONSTRAINT "timetable_cells_timetable_id_fkey" FOREIGN KEY ("timetable_id") REFERENCES "school_timetables"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- DropColumn (after data migration)
-- Note: We'll drop the 'schedule' column after running the data migration script
-- ALTER TABLE "school_timetables" DROP COLUMN "schedule";
