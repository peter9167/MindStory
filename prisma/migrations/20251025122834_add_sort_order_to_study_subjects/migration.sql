-- AlterTable
ALTER TABLE "public"."study_subjects" ADD COLUMN     "sort_order" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "study_subjects_user_id_session_id_sort_order_idx" ON "public"."study_subjects"("user_id", "session_id", "sort_order");
