-- AlterTable
ALTER TABLE "public"."subject_contents" ADD COLUMN     "date" DATE;

-- CreateIndex
CREATE INDEX "subject_contents_date_idx" ON "public"."subject_contents"("date");
