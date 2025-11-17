-- StudyGoal 날짜 필드를 VARCHAR(20)에서 DATE 타입으로 마이그레이션
-- 실행 전 백업 권장: pg_dump mindstory_db > backup.sql

-- 1. 임시 컬럼 생성 (DATE 타입)
ALTER TABLE study_goals
ADD COLUMN session_start_date_new DATE,
ADD COLUMN session_end_date_new DATE;

-- 2. 기존 VARCHAR 데이터를 DATE로 변환하여 복사
-- 빈 문자열('')과 NULL은 NULL로 처리
UPDATE study_goals
SET session_start_date_new = CASE
  WHEN session_start_date = '' OR session_start_date IS NULL THEN NULL
  ELSE TO_DATE(session_start_date, 'YYYY-MM-DD')
END,
session_end_date_new = CASE
  WHEN session_end_date = '' OR session_end_date IS NULL THEN NULL
  ELSE TO_DATE(session_end_date, 'YYYY-MM-DD')
END;

-- 3. 기존 VARCHAR 컬럼 삭제
ALTER TABLE study_goals
DROP COLUMN session_start_date,
DROP COLUMN session_end_date;

-- 4. 임시 컬럼의 이름을 원래 이름으로 변경
ALTER TABLE study_goals
RENAME COLUMN session_start_date_new TO session_start_date;

ALTER TABLE study_goals
RENAME COLUMN session_end_date_new TO session_end_date;

-- 5. 검증: 데이터 확인
SELECT
  id,
  session_name,
  session_start_date,
  session_end_date,
  pg_typeof(session_start_date) as start_date_type,
  pg_typeof(session_end_date) as end_date_type
FROM study_goals
LIMIT 10;
