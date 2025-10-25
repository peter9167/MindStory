-- AlterTable
ALTER TABLE "public"."daily_plans" ADD COLUMN     "media_score" SMALLINT,
ADD COLUMN     "memory_score" SMALLINT,
ADD COLUMN     "note_score" SMALLINT,
ADD COLUMN     "preview_score" SMALLINT,
ADD COLUMN     "review_score" SMALLINT,
ADD COLUMN     "understanding_score" SMALLINT;
