-- AlterTable: daily_subject_studies - studyDate를 String[]로 변경
-- 기존 데이터를 배열로 변환하여 보존

-- 1. 임시 컬럼 생성
ALTER TABLE "daily_subject_studies" ADD COLUMN "study_date_array" TEXT[];

-- 2. 기존 String 데이터를 배열로 변환 (빈 문자열이 아닌 경우에만)
UPDATE "daily_subject_studies"
SET "study_date_array" = ARRAY[study_date]::TEXT[]
WHERE "study_date" IS NOT NULL AND "study_date" != '';

-- 3. 빈 문자열이거나 NULL인 경우 빈 배열로 설정
UPDATE "daily_subject_studies"
SET "study_date_array" = ARRAY[]::TEXT[]
WHERE "study_date" IS NULL OR "study_date" = '';

-- 4. 기존 컬럼 삭제
ALTER TABLE "daily_subject_studies" DROP COLUMN "study_date";

-- 5. 임시 컬럼의 이름을 원래 이름으로 변경
ALTER TABLE "daily_subject_studies" RENAME COLUMN "study_date_array" TO "study_date";

-- AlterTable: roadmap_other_plans - studyDate를 String[]로 변경
-- 기존 데이터를 배열로 변환하여 보존

-- 1. 임시 컬럼 생성
ALTER TABLE "roadmap_other_plans" ADD COLUMN "study_date_array" TEXT[];

-- 2. 기존 String 데이터를 배열로 변환 (빈 문자열이 아닌 경우에만)
UPDATE "roadmap_other_plans"
SET "study_date_array" = ARRAY[study_date]::TEXT[]
WHERE "study_date" IS NOT NULL AND "study_date" != '';

-- 3. 빈 문자열이거나 NULL인 경우 빈 배열로 설정
UPDATE "roadmap_other_plans"
SET "study_date_array" = ARRAY[]::TEXT[]
WHERE "study_date" IS NULL OR "study_date" = '';

-- 4. 기존 컬럼 삭제
ALTER TABLE "roadmap_other_plans" DROP COLUMN "study_date";

-- 5. 임시 컬럼의 이름을 원래 이름으로 변경
ALTER TABLE "roadmap_other_plans" RENAME COLUMN "study_date_array" TO "study_date";

-- 6. 기본값 설정 (roadmap_other_plans만)
ALTER TABLE "roadmap_other_plans" ALTER COLUMN "study_date" SET DEFAULT ARRAY[]::TEXT[];
