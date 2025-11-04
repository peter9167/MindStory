-- AlterTable
ALTER TABLE "public"."daily_subject_studies" ADD COLUMN     "study_date" JSONB;

-- AlterTable
ALTER TABLE "public"."subject_contents" ADD COLUMN     "publisher" VARCHAR(200);
