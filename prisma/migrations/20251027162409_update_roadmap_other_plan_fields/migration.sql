-- AlterTable: RoadmapOtherPlan - 필드명 통일
-- 1. plan → plan_content로 rename
ALTER TABLE "roadmap_other_plans" RENAME COLUMN "plan" TO "plan_content";

-- 2. expected_time 삭제, expected_period_start_date/end_date 추가
ALTER TABLE "roadmap_other_plans" DROP COLUMN "expected_time";
ALTER TABLE "roadmap_other_plans" ADD COLUMN "expected_period_start_date" DATE;
ALTER TABLE "roadmap_other_plans" ADD COLUMN "expected_period_end_date" DATE;

-- 3. 기존 필드에 default 추가
ALTER TABLE "roadmap_other_plans" ALTER COLUMN "focus_items" SET DEFAULT '';
ALTER TABLE "roadmap_other_plans" ALTER COLUMN "achievement_strategy" SET DEFAULT '';
ALTER TABLE "roadmap_other_plans" ALTER COLUMN "things_to_give_up" SET DEFAULT '';

-- AlterTable: SubjectContent - 필드명 통일 (월간 계획 연동용)
-- 1. plan → plan_content로 rename
ALTER TABLE "subject_contents" RENAME COLUMN "plan" TO "plan_content";

-- 2. expected_time 삭제, expected_period_start_date/end_date 추가
ALTER TABLE "subject_contents" DROP COLUMN "expected_time";
ALTER TABLE "subject_contents" ADD COLUMN "expected_period_start_date" DATE;
ALTER TABLE "subject_contents" ADD COLUMN "expected_period_end_date" DATE;
