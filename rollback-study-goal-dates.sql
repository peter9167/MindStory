-- StudyGoal 날짜 필드를 DATE에서 VARCHAR(20)로 롤백
-- 마이그레이션에 문제가 있을 경우 사용

-- 1. 임시 VARCHAR 컬럼 생성
ALTER TABLE study_goals
ADD COLUMN session_start_date_old VARCHAR(20),
ADD COLUMN session_end_date_old VARCHAR(20);

-- 2. DATE 데이터를 VARCHAR로 변환하여 복사
-- NULL은 빈 문자열('')로 변환
UPDATE study_goals
SET session_start_date_old = COALESCE(TO_CHAR(session_start_date, 'YYYY-MM-DD'), ''),
    session_end_date_old = COALESCE(TO_CHAR(session_end_date, 'YYYY-MM-DD'), '');

-- 3. 기존 DATE 컬럼 삭제
ALTER TABLE study_goals
DROP COLUMN session_start_date,
DROP COLUMN session_end_date;

-- 4. 임시 컬럼의 이름을 원래 이름으로 변경
ALTER TABLE study_goals
RENAME COLUMN session_start_date_old TO session_start_date;

ALTER TABLE study_goals
RENAME COLUMN session_end_date_old TO session_end_date;

-- 5. 기본값 설정
ALTER TABLE study_goals
ALTER COLUMN session_start_date SET DEFAULT '',
ALTER COLUMN session_end_date SET DEFAULT '';

-- 6. 검증: 데이터 확인
SELECT
  id,
  session_name,
  session_start_date,
  session_end_date,
  pg_typeof(session_start_date) as start_date_type,
  pg_typeof(session_end_date) as end_date_type
FROM study_goals
LIMIT 10;
