# MindStory 완전 데이터베이스 구조

## 👥 사용자 관리

### User 테이블 ✅ (구현완료)
```
- id (Primary Key, UUID)
- email (OAuth에서 가져온 이메일)
- name (사용자 이름)
- profile_img_url (프로필 이미지 URL)
- school (학교명)
- grade (학년)
- address (주소)
- phone_number (전화번호)
- oauth_provider (google, kakao, naver 등)
- oauth_id (OAuth 제공자의 고유 ID)
- user_type (general, camp) - 유저 타입 구분
- profile_completed (추가 정보 입력 완료 여부)
- created_at (생성 시간)
- updated_at (수정 시간)
```

### RefreshToken 테이블 ✅ (구현완료)
```
- id (Primary Key, UUID)
- user_id (Foreign Key - User 테이블)
- token (JWT 리프레시 토큰)
- expires_at (토큰 만료 시간)
- created_at (생성 시간)
```

---

## 🧭 자기유형탐구 시스템

### SelfTypeExploration 테이블 ✅ (테이블 존재, 기능 미완성)
```
- id (Primary Key, BigInt)
- user_id (Foreign Key - User 테이블, Unique)
- career_personality_result_id (Foreign Key - CareerPersonalityResult 테이블)
- is_career_personality_completed (진로성격검사 완료 여부)
- overall_summary (전체 요약)
- recommended_careers (추천 진로)
- development_suggestions (발전 제안)
- created_at (생성 시간)
- updated_at (수정 시간)
```

### HollandCodeMaster 테이블 ✅ (테이블 존재, 데이터 없음)
```
- code (Primary Key, CHAR(1)) - R, I, A, S, E, C
- name_kr (한글명 - 현실형, 탐구형, 예술형, 사회형, 진취형, 관습형)
- name_en (영문명 - Realistic, Investigative, Artistic, Social, Enterprising, Conventional)
- description (유형 설명)
- characteristics (특성)
```

---

## 🎯 진로성격검사 시스템

### CareerPersonalityQuestion 테이블 ✅ (테이블 존재, 문항 데이터 없음)
```
- id (Primary Key, BigInt)
- question_text (질문 내용)
- question_type (personality, ability) - 성격 or 능력
- holland_code (R, I, A, S, E, C)
- correct_score (맞을 때 점수, 기본 1점)
- incorrect_score (틀릴 때 점수, 기본 0점)
- is_active (활성화 여부)
- created_at (생성 시간)
```

### CareerPersonalityResult 테이블 ✅ (테이블 존재, 사용 안됨)
```
- id (Primary Key, BigInt)
- user_id (Foreign Key - User 테이블)
- recommended_career_code (추천 진로 코드)
- summary (종합 요약)
- input_method (survey-설문기반, direct-직접입력)
- created_at (생성 시간)
- updated_at (수정 시간)
```

### CareerPersonalityResultDetail 테이블 ✅ (테이블 존재, 사용 안됨)
```
- id (Primary Key, BigInt)
- result_id (Foreign Key - CareerPersonalityResult 테이블)
- r_personality_score (R현실형 성격점수)
- r_ability_score (R현실형 능력점수)
- r_total_score (R현실형 총점수)
- i_personality_score (I탐구형 성격점수)
- i_ability_score (I탐구형 능력점수)
- i_total_score (I탐구형 총점수)
- a_personality_score (A예술형 성격점수)
- a_ability_score (A예술형 능력점수)
- a_total_score (A예술형 총점수)
- s_personality_score (S사회형 성격점수)
- s_ability_score (S사회형 능력점수)
- s_total_score (S사회형 총점수)
- e_personality_score (E진취형 성격점수)
- e_ability_score (E진취형 능력점수)
- e_total_score (E진취형 총점수)
- c_personality_score (C관습형 성격점수)
- c_ability_score (C관습형 능력점수)
- c_total_score (C관습형 총점수)
```

### CareerPersonalityResponse 테이블 ✅ (테이블 존재, 사용 안됨)
```
- id (Primary Key, BigInt)
- result_id (Foreign Key - CareerPersonalityResult 테이블)
- question_id (Foreign Key - CareerPersonalityQuestion 테이블)
- personality_response (성격 문항 응답, Boolean)
- ability_response (능력 문항 응답, Boolean)
- created_at (생성 시간)
```

### CareerPersonalityAnalysis 테이블 ✅ (테이블 존재, AI 분석 미구현)
```
- id (Primary Key, BigInt)
- career_result_id (Foreign Key - CareerPersonalityResult 테이블, Unique)
- major_field (전공 계열)
- major_department (전공 학과)
- suitable_job (적합한 직업)
- personality_traits (성격 특성)
- work_traits (작업 특성)
- learning_preference (학습 선호)
- comprehensive_profile (종합 프로파일 - AI 자동 생성)
- created_at (생성 시간)
- updated_at (수정 시간)
```













---

## 🕐 시간관리 7단계 시스템

### TimeManagementSession 테이블 ✅ (구현완료, 활발히 사용)
**모든 시간관리 단계를 관리하는 세션 테이블**
```
- id (Primary Key, UUID)
- user_id (Foreign Key - User 테이블)
- session_name (세션명 - "2024년 2학기 시간관리")
- description (세션 설명)
- current_step (현재 단계, 1-7)
- is_completed (전체 완료 여부)
- time_management_completed (1단계: 학습현황 완료)
- project_planning_completed (2단계: 프로젝트계획 완료)
- fixed_schedule_completed (3단계: 고정시간표 완료)
- self_observation_completed (4단계: 자기관찰 완료)
- strategic_subjects_completed (5단계: 전략과목 완료)
- learning_roadmap_completed (6단계: 학습로드맵 완료)
- monthly_planning_completed (7단계: 월간계획 완료)
- created_at (생성 시간)
- updated_at (수정 시간)
```

---

## 📚 1단계: 학습현황 파악

### StudySubject 테이블 ✅ (구현완료, 104개 데이터)
```
- id (Primary Key, UUID)
- user_id (Foreign Key - User 테이블)
- session_id (Foreign Key - TimeManagementSession 테이블)
- subject (과목명)
- textbook (교재명)
- purpose (학습 목적)
- priority (우선순위 - HIGH, MEDIUM, LOW)
- weekly_hours (주당 학습 시간)
- period_start_date (학습 시작 기간 (format: YYYY-MM-DD))
- period_end_date (학습 끝 기간 (format: YYYY-MM-DD))
- role_performance (역할 수행도)
- created_at (생성 시간)
- updated_at (수정 시간)
```

---

## 🎯 2단계: 프로젝트 계획 수립

> **설계 개념**: 하나의 `ProjectPlan`을 중심으로 여러 개의 목표(`ProjectGoal`), 학습계획(`StudyPlan`), 기타계획(`OtherPlan`)이 연결되는 구조

```
ProjectPlan (1) 
├── ProjectGoal (N개) - "카테고리 | 목표 | 확인" 테이블 형태
├── StudyPlan (N개) - "과목 | 학습내용 | 자원 | 시간 | 확인" 테이블 형태  
└── OtherPlan (N개) - "계획내용 | 시기 | 확인" 테이블 형태
```

### ProjectPlan 테이블 ❌ (신규 필요 - 현재 WeeklyPlanRow에 혼재)
**프로젝트 기본정보 섹션의 메인 테이블**
```
- id (Primary Key, UUID)
- session_id (Foreign Key - TimeManagementSession 테이블)
- user_id (Foreign Key - User 테이블)
- project_name (프로젝트명 - "2024년 수능 준비")
- strategy (이번 계획의 전략)
- created_at (생성 시간)
- updated_at (수정 시간)
```

### ProjectGoal 테이블 ❌ (신규 필요) - ProjectPlan과 N:1 관계
**"프로젝트 목표" UI 테이블의 각 행을 저장**
```
- id (Primary Key, UUID)
- project_plan_id (Foreign Key - ProjectPlan 테이블)
- category (목표 카테고리) ← UI "카테고리" 컬럼
- goal (목표 내용) ← UI "목표" 컬럼  
- confirmed (확인 여부) ← UI "확인" 체크박스
- created_at (생성 시간)
- updated_at (수정 시간)
```

### StudyPlan 테이블 ❌ (신규 필요) - ProjectPlan과 N:1 관계
**"학습 계획" 섹션의 각 행을 저장**
```
- id (Primary Key, UUID)
- project_plan_id (Foreign Key - ProjectPlan 테이블)
- subject (과목) ← UI "과목" 컬럼
- learning_content (학습 내용 및 도달 목표) ← UI "학습 내용 및 도달 목표" 컬럼
- resources (활용 자원) ← UI "활용 자원" 컬럼
- expected_hours (예상 시간 - 시간 단위) ← UI "예상 시간" 컬럼
- confirmed (확인 여부) ← UI "확인" 체크박스
- created_at (생성 시간)
- updated_at (수정 시간)
```

### OtherPlan 테이블 ❌ (신규 필요) - ProjectPlan과 N:1 관계
**"그밖에 계획" 섹션의 각 행을 저장**
```
- id (Primary Key, UUID)
- project_plan_id (Foreign Key - ProjectPlan 테이블)
- plan_content (계획 내용) ← UI "계획 내용" 컬럼
- expected_period_start_date (예상 시기) ← UI "예상 시기" 컬럼 (format : YYYY-MM-DD)
- expected_period_end_date (예상 시기) ← UI "예상 시기" 컬럼 (format : YYYY-MM-DD)
- confirmed (확인 여부) ← UI "확인" 체크박스
- created_at (생성 시간)
- updated_at (수정 시간)
```

---

## ⏰ 3단계: 고정시간표 설정

### WeeklySchedule 테이블 ✅ (구현완료, 33개 데이터)
```
- id (Primary Key, UUID)
- user_id (Foreign Key - User 테이블)
- session_id (Foreign Key - TimeManagementSession 테이블)
- project_name (시간표명 - "2학기 시간표")
- period_start_date (시작일)
- period_end_date (종료일)
- created_at (생성 시간)
- updated_at (수정 시간)
```

### TimeSlot 테이블 ✅ (구현완료, 521개 데이터 - 가장 활발)
```
- id (Primary Key, UUID)
- weekly_schedule_id (Foreign Key - WeeklySchedule 테이블)
- day (요일 - MONDAY, TUESDAY, ..., SUNDAY)
- start_time (시작 시간 - "09:00")
- end_time (종료 시간 - "10:30")
- activity (활동 내용 - "수학 공부")
- color (색상 코드)
- description (설명)
- fixed_hours (고정시간 - 분 단위)
- available_hours (가용시간 - 분 단위)  
- net_study_hours (순공시간 - 분 단위)
- created_at (생성 시간)
- updated_at (수정 시간)
```

---

## 👁️ 4단계: 자기관찰

> **설계 개념**: 하나의 `SelfObservation`에 여러 개의 시간대별 기록(`SelfObservationRecord`)이 연결되는 구조

```
SelfObservation (1) 
└── SelfObservationRecord (N개) - "활동 | 시간 | 만족도 | 저해요인 | 전환방법" 기록
```

### SelfObservation 테이블 ❌ (신규 필요)
**자기관찰 기본 정보를 저장하는 메인 테이블**
```
- id (Primary Key, UUID)
- session_id (Foreign Key - TimeManagementSession 테이블)
- user_id (Foreign Key - User 테이블)
- observation_name (관찰 이름 - "2024.10.15 학습 관찰")
- observation_date (관찰 날짜 - format: YYYY-MM-DD)
- created_at (생성 시간)
- updated_at (수정 시간)
```

### SelfObservationRecord 테이블 ❌ (신규 필요) - SelfObservation과 N:1 관계
**시간대별 자기관찰 기록의 각 행을 저장**
```
- id (Primary Key, UUID)
- self_observation_id (Foreign Key - SelfObservation 테이블)
- activity (활동 내용) ← UI "활동" 컬럼
- start_time (시작 시간 - "09:00") ← UI "시작시간" 컬럼
- end_time (끝 시간 - "10:30") ← UI "끝시간" 컬럼
- satisfaction_level (만족도 - 1~5점) ← UI "만족" 컬럼
- obstacle_factors (저해 요인) ← UI "저해 요인" 컬럼
- conversion_method (전환 방법) ← UI "전환 방법" 컬럼
- created_at (생성 시간)
- updated_at (수정 시간)
```

---

---

## 🔍 추가로 구현이 필요한 테이블들

### SelfObservationData 테이블 ❌ (신규 필요)
```
- id (Primary Key, UUID)
- session_id (Foreign Key - TimeManagementSession 테이블)
- user_id (Foreign Key - User 테이블)
- focus_time_preference (선호 집중 시간대 - "오전", "오후", "저녁")
- learning_efficiency (과목별 학습 효율성 JSON - {"수학": 85, "영어": 70})
- distraction_factors (방해 요소들 Array - ["SNS", "소음", "피로"])
- productivity_patterns (생산성 패턴 JSON)
- mood_learning_correlation (기분과 학습 상관관계)
- optimal_break_duration (최적 휴식 시간 - 분 단위)
- energy_levels (시간대별 에너지 레벨 JSON)
- reflection_notes (자기 성찰 노트)
- created_at (생성 시간)
- updated_at (수정 시간)
```

---

## 🎯 5단계: 전략과목 선별

> **설계 개념**: 하나의 `StrategicSubjectSelection`에 여러 개의 과목별 성적(`StrategicSubject`)이 연결되는 구조

```
StrategicSubjectSelection (1) - "1학년 1학기 중간고사"
├── StrategicSubject (N) - 국어 85점 3등급
├── StrategicSubject (N) - 수학 92점 2등급
└── StrategicSubject (N) - 영어 78점 4등급
```

### StrategicSubjectSelection 테이블 ❌ (신규 필요)
**전략과목 선별 기본 정보를 저장하는 메인 테이블**
```
- id (Primary Key, UUID)
- session_id (Foreign Key - TimeManagementSession 테이블)
- user_id (Foreign Key - User 테이블)
- grade_level (학년 - 1, 2, 3) ← UI "학년" 필드
- semester (학기 - 1, 2) ← UI "학기" 필드  
- exam_type (시험 종류 - "중간고사", "기말고사", "모의고사") ← UI "시험" 필드
- education_stage (교육단계 - "중/고등학생") ← UI "교육단계" 드롭다운
- rating_system (등급 체계 - "1-9") ← UI 선택된 등급 체계
- created_at (생성 시간)
- updated_at (수정 시간)
```

### StrategicSubject 테이블 ❌ (신규 필요) - StrategicSubjectSelection과 N:1 관계
**각 과목별 성적 정보의 각 행을 저장**
```
- id (Primary Key, UUID)
- strategic_selection_id (Foreign Key - StrategicSubjectSelection 테이블)
- subject_name (과목명 - "국어", "수학", "영어" 등) ← UI "과목" 컬럼
- score (점수) ← UI "점수" 컬럼
- grade_level (등급 - 1~9 또는 A,B,C,D,F) ← UI "등급" 버튼 선택
- created_at (생성 시간)
- updated_at (수정 시간)
```

### StrategicSubjectPlan 테이블 ❌ (신규 필요) - StrategicSubjectSelection과 N:1 관계
**전략과목 선정하기 섹션의 각 행을 저장**
```
- id (Primary Key, UUID)
- strategic_selection_id (Foreign Key - StrategicSubjectSelection 테이블)
- rank_order (순위) ← UI "순위" 컬럼
- strategic_subject (전략 과목) ← UI "전략 과목" 드롭다운
- subject_name (과목명) ← UI "과목명" 컬럼
- target_score (목표점수) ← UI "목표점수" 컬럼
- grade_target (등급 - A,B,C,D,F 또는 1~9) ← UI "등급" 버튼
- study_materials (활용자료) ← UI "활용자료" 컬럼
- support_resources (활용지원) ← UI "활용지원" 컬럼
- created_at (생성 시간)
- updated_at (수정 시간)
```

### OtherSubject 테이블 ❌ (신규 필요) - StrategicSubjectSelection과 N:1 관계
**기타 과목 섹션의 각 행을 저장**
```
- id (Primary Key, UUID)
- strategic_selection_id (Foreign Key - StrategicSubjectSelection 테이블)
- subject_name (과목명) ← UI "과목명" 컬럼
- score (점수) ← UI "점수" 컬럼
- grade_level (등급 - A,B,C,D,F 또는 1~9) ← UI "등급" 버튼
- notes (비고) ← UI "비고" 컬럼
- created_at (생성 시간)
- updated_at (수정 시간)
```

### ExamScope 테이블 ❌ (신규 필요) - StrategicSubjectSelection과 N:1 관계
**예상 시험 범위 섹션의 각 행을 저장**
```
- id (Primary Key, UUID)
- strategic_selection_id (Foreign Key - StrategicSubjectSelection 테이블)
- subject_name (과목) ← UI "과목" 컬럼
- expected_scope (예상 범위) ← UI "예상 범위" 컬럼
- page_count (개수(쪽)) ← UI "개수(쪽)" 컬럼
- study_materials (활용자료) ← UI "활용자료" 컬럼
- created_at (생성 시간)
- updated_at (수정 시간)
```

---

## 🗺️ 6단계: 학습로드맵

> **설계 개념**: 하나의 `LearningRoadmap`에 공부가능기간(`StudyPeriod`), 과목별학습(`SubjectLearning`), 기타계획(`OtherPlan`)이 연결되는 구조

```
LearningRoadmap (1) - "2024년 수능 대비 로드맵"
├── StudyPeriod (N) - 구분별 요일 시간 배분
├── SubjectLearning (N) - 과목별 학습 계획  
└── OtherPlanMeta (N) - 공부 외 계획과 메타인지
```

### LearningRoadmap 테이블 ❌ (신규 필요)
**학습로드맵 기본 정보를 저장하는 메인 테이블**
```
- id (Primary Key, UUID)
- session_id (Foreign Key - TimeManagementSession 테이블)
- user_id (Foreign Key - User 테이블)
- roadmap_title (로드맵 제목 - "2024년 수능 대비 로드맵")
- created_at (생성 시간)
- updated_at (수정 시간)
```

### StudyPeriod 테이블 ❌ (신규 필요) - LearningRoadmap과 N:1 관계
**공부 가능 기간 테이블의 각 행을 저장**
```
- id (Primary Key, UUID)
- roadmap_id (Foreign Key - LearningRoadmap 테이블)
- period_type (구분) ← UI "구분" 컬럼
- day_of_week (요일 - MONDAY, TUESDAY, ..., SUNDAY) ← UI 월~일 컬럼
- study_hours (공부 시간) ← UI 각 요일별 시간
- total_subjects (전체과목) ← UI "전체과목" 컬럼
- total_target_score (전체 목표점수) ← UI "목표점수" 컬럼
- first_half_subjects (전반과목) ← UI "전반과목" 컬럼
- first_half_target_score (전반 목표점수) ← UI "목표점수" 컬럼
- created_at (생성 시간)
- updated_at (수정 시간)
```

### SubjectLearning 테이블 ❌ (신규 필요) - LearningRoadmap과 N:1 관계
**과목별 학습 테이블의 각 행을 저장**
```
- id (Primary Key, UUID)
- roadmap_id (Foreign Key - LearningRoadmap 테이블)
- subject_name (과목) ← UI "과목" 컬럼
- learning_material (학습내용(교재명)) ← UI "학습내용(교재명)" 컬럼
- learning_amount (학습량(쪽/시/회)) ← UI "학습량(쪽/시/회)" 컬럼
- learning_time (학습시간) ← UI "학습시간" 컬럼
- learning_goal (학습목표) ← UI "학습목표" 컬럼
- learning_date (학습 날짜 - format: YYYY-MM-DD) ← UI "학습 날짜" 선택
- created_at (생성 시간)
- updated_at (수정 시간)
```

### OtherPlanMeta 테이블 ❌ (신규 필요) - LearningRoadmap과 N:1 관계
**그밖에 공부 외의 계획과 메타인지의 각 행을 저장**
```
- id (Primary Key, UUID)
- roadmap_id (Foreign Key - LearningRoadmap 테이블)
- plan_name (계획) ← UI "계획" 컬럼
- expected_timing (예상시기) ← UI "예상시기" 컬럼
- key_points (중점 사항) ← UI "중점 사항" 컬럼
- achievement_strategy (달성 전략) ← UI "달성 전략" 컬럼
- desired_outcomes (내가 바라야 할 것들) ← UI "내가 바라야 할 것들" 컬럼
- created_at (생성 시간)
- updated_at (수정 시간)
```

---

## 📅 7단계: 월간 계획 수립

> **설계 개념**: 월간 달력 기반의 일정 관리 시스템

### MonthlyPlan 테이블 ✅ (구현완료, 2138개 데이터 - 두 번째로 활발)
**월간 달력의 각 일정을 저장하는 메인 테이블**
```
- id (Primary Key, UUID)
- user_id (Foreign Key - User 테이블)
- session_id (Foreign Key - TimeManagementSession 테이블)
- title (일정 제목)
- date (날짜 format YYYY-MM-DD)
- description (설명)
- created_at (생성 시간)
- updated_at (수정 시간)
```

### DailyStudyPlan 테이블 ✅ (구현완료, 4개 데이터) - 구조 수정 필요
**일일 학습 계획 정보를 저장하는 테이블**
```
- id (Primary Key, UUID)
- monthly_plan_id (Foreign Key - MonthlyPlan 테이블, Unique)
- plan_date (계획 날짜 - format: YYYY-MM-DD)
- title (제목)
- description (설명)
- learning_attitude (학습태도)
- reflection_notes (소감및 다짐 - 기존 meta)
- created_at (생성 시간)
- updated_at (수정 시간)
```

### SubjectContent 테이블 ✅ (구현완료, 2개 데이터) - DailyStudyPlan과 N:1 관계
**과목별 학습 내용의 각 행을 저장**
```
- id (Primary Key, UUID)
- daily_study_plan_id (Foreign Key - DailyStudyPlan 테이블)
- subject_name (과목명)
- learning_content (학습 내용)
- created_at (생성 시간)
- updated_at (수정 시간)
```

### WeeklyPlan 테이블 ❌ (신규 필요)
**주차별 계획 정보를 저장하는 테이블**
```
- id (Primary Key, UUID)
- user_id (Foreign Key - User 테이블)
- session_id (Foreign Key - TimeManagementSession 테이블)
- start_plan_date (시작_계획기간 - format: YYYY-MM-DD)
- end_plan_date (끝_계획기간 - format: YYYY-MM-DD)
- title (제목)
- description (설명)
- created_at (생성 시간)
- updated_at (수정 시간)
```

**🔍 7단계 월간 계획 전체 구조:**

```
MonthlyPlan (1) - 월간 달력의 각 일정
└── DailyStudyPlan (1) - 해당 일정의 상세 학습 계획
    └── SubjectContent (N) - 과목별 학습 내용

WeeklyPlan (독립) - 주차별 계획 (기간 설정)
```

**주요 변경사항:**
- **DailyStudyPlan**: 계획날짜, 제목, 설명, 학습태도, 소감및다짐 추가
- **SubjectContent**: 과목명, 학습내용으로 단순화
- **WeeklyPlan**: 신규 테이블 (시작/끝 기간, 제목, 설명)

--