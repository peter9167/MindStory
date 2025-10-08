/*
  Warnings:

  - You are about to drop the column `background_color` on the `monthly_plans` table. All the data in the column will be lost.
  - You are about to drop the column `border_color` on the `monthly_plans` table. All the data in the column will be lost.
  - You are about to drop the column `description` on the `monthly_plans` table. All the data in the column will be lost.
  - You are about to drop the column `title` on the `monthly_plans` table. All the data in the column will be lost.
  - You are about to drop the column `content` on the `subject_contents` table. All the data in the column will be lost.
  - You are about to drop the column `daily_study_plan_id` on the `subject_contents` table. All the data in the column will be lost.
  - You are about to drop the `daily_study_plans` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `monthly_plan_id` to the `subject_contents` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "public"."daily_study_plans" DROP CONSTRAINT "daily_study_plans_monthly_plan_id_fkey";

-- DropForeignKey
ALTER TABLE "public"."subject_contents" DROP CONSTRAINT "subject_contents_daily_study_plan_id_fkey";

-- DropIndex
DROP INDEX "public"."subject_contents_daily_study_plan_id_idx";

-- AlterTable
ALTER TABLE "public"."monthly_plans" DROP COLUMN "background_color",
DROP COLUMN "border_color",
DROP COLUMN "description",
DROP COLUMN "title",
ADD COLUMN     "media_score" SMALLINT,
ADD COLUMN     "note_score" SMALLINT,
ADD COLUMN     "preview_score" SMALLINT,
ADD COLUMN     "reflection" TEXT,
ADD COLUMN     "remember_score" SMALLINT,
ADD COLUMN     "review_score" SMALLINT,
ADD COLUMN     "study_amount" VARCHAR(100),
ADD COLUMN     "understand_score" SMALLINT;

-- AlterTable
ALTER TABLE "public"."subject_contents" DROP COLUMN "content",
DROP COLUMN "daily_study_plan_id",
ADD COLUMN     "end_time" VARCHAR(10),
ADD COLUMN     "execution_order" SMALLINT,
ADD COLUMN     "monthly_plan_id" UUID NOT NULL,
ADD COLUMN     "start_time" VARCHAR(10),
ADD COLUMN     "study_amount" VARCHAR(100);

-- DropTable
DROP TABLE "public"."daily_study_plans";

-- CreateIndex
CREATE INDEX "subject_contents_monthly_plan_id_idx" ON "public"."subject_contents"("monthly_plan_id");

-- AddForeignKey
ALTER TABLE "public"."subject_contents" ADD CONSTRAINT "subject_contents_monthly_plan_id_fkey" FOREIGN KEY ("monthly_plan_id") REFERENCES "public"."monthly_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;
