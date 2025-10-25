-- AlterTable
ALTER TABLE "public"."monthly_plans" ADD COLUMN     "week_end_date" DATE,
ADD COLUMN     "week_start_date" DATE;

-- AlterTable
ALTER TABLE "public"."subject_contents" ADD COLUMN     "satisfaction" SMALLINT,
ADD COLUMN     "textbook" VARCHAR(200);
