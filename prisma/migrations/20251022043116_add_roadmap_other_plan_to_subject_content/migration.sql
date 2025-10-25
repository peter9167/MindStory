-- AlterTable
ALTER TABLE "public"."subject_contents" ADD COLUMN     "achievement_strategy" TEXT,
ADD COLUMN     "expected_time" TEXT,
ADD COLUMN     "focus_items" TEXT,
ADD COLUMN     "plan" TEXT,
ADD COLUMN     "source_roadmap_other_plan_id" UUID,
ADD COLUMN     "things_to_give_up" TEXT;

-- CreateIndex
CREATE INDEX "subject_contents_source_roadmap_other_plan_id_idx" ON "public"."subject_contents"("source_roadmap_other_plan_id");
