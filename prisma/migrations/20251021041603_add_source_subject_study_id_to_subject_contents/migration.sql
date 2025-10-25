-- AlterTable
ALTER TABLE "public"."subject_contents" ADD COLUMN     "source_subject_study_id" UUID;

-- CreateIndex
CREATE INDEX "subject_contents_source_subject_study_id_idx" ON "public"."subject_contents"("source_subject_study_id");
