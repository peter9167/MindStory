-- AlterTable
ALTER TABLE "public"."strategic_subjects" ADD COLUMN     "exam_type" VARCHAR(100),
ADD COLUMN     "grade" VARCHAR(50),
ADD COLUMN     "semester" VARCHAR(50),
ALTER COLUMN "score" SET DATA TYPE VARCHAR(20);
