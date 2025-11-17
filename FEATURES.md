# MindStory Courseware - 구현 기능 명세서

> 학습자를 위한 종합 시간 관리 및 학습 계획 시스템

**최종 업데이트**: 2025-11-17
**버전**: 1.0.0

---

## 📋 목차

1. [프로젝트 개요](#1-프로젝트-개요)
2. [핵심 아키텍처](#2-핵심-아키텍처)
3. [시간관리 시스템 (7개 섹션)](#3-시간관리-시스템)
4. [UI 컴포넌트 라이브러리](#4-ui-컴포넌트-라이브러리)
5. [데이터베이스 구조](#5-데이터베이스-구조)
6. [API 엔드포인트](#6-api-엔드포인트)
7. [디자인 시스템](#7-디자인-시스템)
8. [핵심 기능 및 혁신](#8-핵심-기능-및-혁신)
9. [기술 사양](#9-기술-사양)
10. [파일 구조](#10-파일-구조)

---

## 1. 프로젝트 개요

### 1.1 기본 정보

**프로젝트명**: MindStory Courseware
**목적**: 학습자가 체계적으로 시간을 관리하고 학습 계획을 수립하여 학업 성과를 극대화할 수 있도록 지원하는 종합 학습 관리 플랫폼

### 1.2 기술 스택

**프론트엔드**:
- Next.js 15.5.3 (App Router)
- React 19.1.0
- TypeScript 5.x
- TailwindCSS
- shadcn/ui (Radix UI 기반)

**백엔드**:
- Next.js API Routes
- Prisma ORM 6.13.0
- PostgreSQL

**주요 라이브러리**:
- Zod 4.1.12 (데이터 검증)
- FullCalendar 6.1.19 (달력 UI)
- uuid 11.1.0 (고유 ID 생성)
- date-fns 4.1.0 (날짜 처리)
- @dnd-kit (Drag & Drop)
- Lucide React (아이콘)

**개발 도구**:
- ESLint (코드 린팅)
- Prettier (코드 포맷팅)
- tsx (TypeScript 실행)

### 1.3 인증 시스템

**OAuth 2.0 지원**:
- Google OAuth
- Kakao OAuth

**토큰 관리**:
- JWT Access Token (30분)
- JWT Refresh Token (7일)
- Cookie 기반 세션

---

## 2. 핵심 아키텍처

### 2.1 Auto-Save 시스템 (`useAutoSave` 훅)

**위치**: `src/hooks/useAutoSave.ts`

#### 핵심 특징

1. **Debounced Auto-save**
   - 사용자 입력 후 1초 대기
   - 입력이 계속되면 타이머 리셋
   - 1초간 입력이 없으면 자동 저장

2. **클라이언트 UUID 생성**
   - `uuid` 패키지의 `uuidv4()` 사용
   - 임시 ID (`temp-`) 사용 안 함
   - 저장 후 reload 불필요 (서버 요청 50% 감소)

3. **Unmount 보호**
   - 컴포넌트가 언마운트될 때 자동 저장
   - 사용자가 페이지를 벗어나도 데이터 손실 방지

4. **Google Docs 스타일 UX**
   - "저장 중..." → "모두 저장됨" 자동 전환
   - 2초 후 자동으로 사라짐
   - 사용자는 저장에 신경 쓰지 않고 편집에만 집중

#### 제공 메서드

```typescript
const handler = useAutoSave({
  sessionId: string,
  defaultItem: () => T,
  validate: (data: T[]) => ValidationResult,
  loadData: (sessionId: string) => Promise<T[]>,
  saveData: (sessionId: string, data: T[]) => Promise<void>,
  debounceMs?: number  // 기본값: 1000
});

// 사용 가능한 메서드
handler.addItem()                    // 새 항목 추가
handler.updateItem(id, updates)      // 항목 수정
handler.deleteItem(id)               // 항목 삭제
handler.reorderItems(newData)        // 순서 변경 (Drag & Drop)
handler.saveNow()                    // 즉시 저장
handler.checkSaveStatus()            // 검증 실행
handler.reload()                     // 서버에서 다시 로드

// 상태
handler.data                         // 현재 데이터
handler.isLoading                    // 초기 로딩 중
handler.isSaving                     // 저장 중
```

### 2.2 세션 기반 아키텍처

**메인 컴포넌트**: `SessionBasedTimeManagement.tsx`

#### 세션 흐름

```
[세션 생성] → [섹션 1-7 순차 진행] → [세션 완료]
     ↓
각 섹션은 이전 섹션이 완료되어야 활성화
     ↓
currentStep으로 진행 상황 추적
```

#### 세션 데이터 구조

**TimeManagementSession 모델**:
- `id` (UUID)
- `userId` (사용자 ID)
- `sessionName` (세션명)
- `description` (설명)
- `currentStep` (1-7, 현재 진행 단계)
- `startDate` / `endDate` (세션 기간)
- `disabledSections` (JSON 배열, 건너뛸 섹션)
- **섹션 완료 플래그**:
  - `timeManagementCompleted` (학습 현황)
  - `projectPlanningCompleted` (프로젝트 계획)
  - `fixedScheduleCompleted` (고정 시간표)
  - `selfObservationCompleted` (자기 관찰)
  - `strategicSubjectsCompleted` (전략과목 선정)
  - `learningRoadmapCompleted` (학습 로드맵)
  - `monthlyPlanningCompleted` (월별 계획)

### 2.3 Upsert 패턴 (DB 저장)

**모든 Auto-save API에서 사용하는 표준 패턴**:

```typescript
await prisma.$transaction(async (tx) => {
  if (validatedData.length > 0) {
    // 1. 클라이언트에 없는 기존 데이터만 삭제
    const clientIds = validatedData.map(item => item.id);
    await tx.studySubject.deleteMany({
      where: {
        userId,
        sessionId,
        id: { notIn: clientIds }
      }
    });

    // 2. Upsert: 존재하면 UPDATE, 없으면 CREATE
    await Promise.all(
      validatedData.map(item =>
        tx.studySubject.upsert({
          where: { id: item.id },
          update: { /* 업데이트할 필드 */ },
          create: {
            id: item.id,  // 클라이언트 UUID 보존
            /* 생성할 필드 */
          }
        })
      )
    );
  } else {
    // 데이터가 없으면 전체 삭제
    await tx.studySubject.deleteMany({
      where: { userId, sessionId }
    });
  }
});
```

**장점**:
- ✅ 동시 접속 시 데이터 충돌 방지 (100% 안전)
- ✅ 변경분만 처리 (효율적)
- ✅ 데이터 무결성 보장
- ✅ 미래 확장성 (관계 추가 시 변경 불필요)

### 2.4 검증 시스템

#### Zod 스키마 기반 검증

**위치**: `src/lib/validations/`

**특징**:
- 프론트엔드와 백엔드에서 동일한 스키마 공유
- Type-safe 검증
- 명확한 에러 메시지

#### 검증 타이밍

**❌ 하지 않는 것**:
- 페이지 진입 시 자동 검증
- Input/Select onChange 시 실시간 검증
- blur 이벤트에서 필드별 검증

**✅ 하는 것**:
- **오직 완료 버튼 클릭 시에만 검증 실행**
- ValidationModal로 사용자 친화적 에러 표시

#### ValidationResult 형식

```typescript
interface ValidationResult {
  hasData: boolean;        // 데이터가 있는지 여부
  isValid: boolean;        // 검증 통과 여부
  missingItems: string[];  // 에러 메시지 배열
}
```

**에러 메시지 형식 규칙**:
- 단일 항목: `"필드명이 비어있습니다"`
- 배열 항목: `"N번째 항목: 필드명이 비어있습니다"`
- 배열 자체: `"항목명을 추가해주세요"`

---

## 3. 시간관리 시스템

### 3.1 섹션 1: 학습 현황 (Study Status)

**컴포넌트**: `StudyStatusSection.tsx`
**데이터베이스**: `study_subjects`, `school_timetables`, `timetable_cells`

#### 3.1.1 과목별 학습 현황

**기능**:
- 과목 추가/수정/삭제
- Auto-save (1초 debounce)
- 편집/보기 모드 전환
- 반응형 디자인 (Desktop: Table, Mobile: Card)

**데이터 필드**:
- `subject` (과목명) - 필수
- `textbook` (교재명) - 필수
- `publisher` (출판사)
- `purpose` (목적) - 필수
- `priority` (우선순위: 높음/보통/낮음)
- `weeklyHours` (주간 평균 학습 시간, 분 단위)
- `status` (진행상태: 진행중/종료)
- `startDate` / `endDate` (학습 기간)
- `rolePerformance` (역할수행 상태)

**UI 컴포넌트**:
- `StudyStatusTable.tsx` - 메인 테이블
- `SubjectSelect.tsx` - 과목 선택 (드롭다운 + 직접입력)
- `DebouncedInput.tsx` - 2초 debounce 입력
- `DebouncedTextarea.tsx` - 2초 debounce 텍스트 영역
- `DateRangePicker.tsx` - 기간 선택
- `RolePerformanceSelect.tsx` - 역할수행 선택

**API**:
- `GET /api/time-management/study-subjects?sessionId={id}`
- `PUT /api/time-management/study-subjects`
- `DELETE /api/time-management/study-subjects/[id]`

#### 3.1.2 학교 시간표 (School Timetable)

**기능**:
- 5일제 시간표 (월-금)
- 교시별 과목 입력 (기본 7교시)
- Cell 기반 아키텍처
- 편집/보기 모드 전환
- Auto-save

**데이터 구조**:
```
SchoolTimetable (1) → TimetableCells (N)
  - TimetableCell:
    - dayOfWeek (요일: 1-5)
    - periodNumber (교시: 1-7)
    - subject (과목)
```

**UI 특징**:
- 그리드 형태 테이블
- 행 헤더: 교시 번호
- 열 헤더: 요일
- Body 셀에도 세로 border 있음 (예외 케이스)

**API**:
- `GET /api/time-management/school-timetable?sessionId={id}`
- `PUT /api/time-management/school-timetable`

#### 3.1.3 이전 세션에서 가져오기

**기능**:
- 과거 세션의 과목 데이터 일괄 가져오기
- 시간표 복사
- 중복 검사 및 병합

---

### 3.2 섹션 2: 프로젝트 계획 수립 (Project Planning)

**컴포넌트**: `ProjectPlanningSection.tsx`
**데이터베이스**: `project_plans`, `project_goals`, `study_plans`, `other_plans`

#### 3.2.1 기본 프로젝트 정보

**데이터 필드**:
- `projectName` (프로젝트명) - 필수
- `strategy` (이번 계획의 전략) - 필수

#### 3.2.2 프로젝트 목표 (Project Goals)

**컴포넌트**: `ProjectGoalTable.tsx`

**데이터 필드**:
- `category` (카테고리) - 필수
- `goal` (목표) - 필수
- `confirmed` (확정 여부)

**기능**:
- Auto-save
- Drag & Drop 순서 변경
- 삭제 확인 대화상자

**API**:
- `GET /api/time-management/project-goals?sessionId={id}`
- `PUT /api/time-management/project-goals`

#### 3.2.3 학습 계획 (Study Plans)

**컴포넌트**: `StudyPlanTable.tsx`

**데이터 필드**:
- `subject` (과목) - 필수
- `learningContent` (학습 내용) - 필수
- `targetGoal` (도달 목표) - 필수
- `resources` (활용 자원)
- `connectedGoalId` (연결된 목표 ID) - 드롭다운에서 선택
- `expectedHours` (예상 시간, 분 단위)

**특징**:
- **목표 연결**: 프로젝트 목표 중 하나를 선택하여 연결
- 연결된 목표 표시 (View mode)
- Auto-save

**API**:
- `GET /api/time-management/study-plans?sessionId={id}`
- `PUT /api/time-management/study-plans`

#### 3.2.4 그 밖의 계획 (Other Plans)

**컴포넌트**: `OtherPlanTable.tsx`

**데이터 필드**:
- `planContent` (계획 내용) - 필수
- `expectedPeriodStartDate` (예상 시작일) - YYYY-MM-DD 문자열
- `expectedPeriodEndDate` (예상 종료일) - YYYY-MM-DD 문자열
- `confirmed` (확정 여부)

**특징**:
- DateRangePicker 사용
- 세션 기간 강조 (노란색 배경)
- 날짜 문자열 기반 처리 (타임존 안전)

**API**:
- `GET /api/time-management/other-plans?sessionId={id}`
- `PUT /api/time-management/other-plans`

#### 3.2.5 통합 검증

**완료 버튼**:
- 4개 하위 섹션 통합 검증
- ValidationModal 표시
- 검증 통과 시 섹션 상태를 'completed'로 변경

---

### 3.3 섹션 3: 고정 시간표 (Fixed Schedule)

**컴포넌트**: `FixedScheduleSection.tsx`
**데이터베이스**: `fixed_schedule_settings`, `time_slots`, `net_study_times`

#### 3.3.1 시간표 설정

**데이터 필드**:
- `scheduleName` (시간표명) - 필수
- `startDate` / `endDate` (시작일/종료일) - 필수

#### 3.3.2 시간대별 캘린더 (TimeSlotCalendar)

**기능**:
- **FullCalendar 통합**
- 주간 뷰 (월-일, 7일)
- 시간대: 00:00 ~ 23:30 (30분 간격)
- 클릭하여 시간대 추가
- 드래그하여 기간 선택
- 이벤트 클릭하여 수정/삭제

**활동 분류**:
1. **고정 시간** (`isFixed: true`)
   - 학교 수업, 학원, 식사, 수면 등
   - 변경 불가능한 시간

2. **순공시간** (`isNetStudy: true`)
   - 순수하게 공부하는 시간
   - 통계에 포함됨

3. **공부 가능 시간**
   - 고정 시간도 순공시간도 아닌 시간
   - 학습 계획 수립 가능한 시간

**데이터 필드** (TimeSlot):
- `startDateTime` (시작 시간, timestamp with timezone)
- `endDateTime` (종료 시간, timestamp with timezone)
- `activity` (활동명)
- `isFixed` (고정 시간 여부)
- `isNetStudy` (순공시간 여부)
- `studyHours` (학습 시간, 계산됨)
- `dayOfWeek` (요일: 0-6, 일-토)
- `netStudyTimeId` (순공시간 레코드 ID)

#### 3.3.3 일괄 입력 모달 (BatchTimeSlotModal)

**기능**:
- 반복되는 시간대 일괄 등록
- 여러 요일 선택
- 시작/종료 시간 설정
- 활동 종류 선택
- 자동으로 duration 계산

**사용 시나리오**:
- 학교 수업 시간 (월-금)
- 학원 시간 (주 2회)
- 식사 시간 (매일)
- 수면 시간 (매일)

#### 3.3.4 주간 통계 테이블

**표시 내용**:
- 요일별 고정 시간 합계
- 요일별 공부 가능 시간
- 요일별 순공시간
- 주간 총합

**시각적 표시**:
- 진행 바 (Progress)
- 시간 형식: "X시간 Y분"

#### 3.3.5 순공시간 계산 (NetStudyTimes)

**데이터 필드**:
- `dayOfWeek` (요일: 0-6)
- `netStudyMinutes` (순공시간, 분 단위)
- `totalAvailableMinutes` (총 가능 시간)
- `fixedMinutes` (고정 시간)

**자동 계산**:
- TimeSlot 변경 시 자동 업데이트
- 일별 통계 자동 갱신

#### 3.3.6 사용자 정의 활동

**기능**:
- 활동 추가 (예: 운동, 취미, 봉사활동)
- 활동 이름 변경
- 활동 삭제 (사용 중이 아닐 때만)
- 활동 사용 횟수 추적

**API**:
- `POST /api/time-management/custom-activities`
- `PUT /api/time-management/custom-activities/rename`

#### 3.3.7 실시간 동기화

**TimeSlotSyncContext**:
- React Context 기반
- 고정 시간표 ↔ 자기 관찰 간 실시간 동기화
- 이벤트 기반 아키텍처

```typescript
// 이벤트 발생
emitTimeSlotEvent('timeslot-updated', { sessionId, date });

// 이벤트 구독
subscribeToTimeSlotEvents((event) => {
  if (event.type === 'timeslot-updated') {
    // 데이터 다시 로드
  }
});
```

**API**:
- `GET /api/time-management/fixed-schedule-settings?sessionId={id}`
- `PUT /api/time-management/fixed-schedule-settings`
- `GET /api/time-management/time-slots?sessionId={id}`
- `PUT /api/time-management/time-slots`
- `GET /api/time-management/net-study-times?sessionId={id}`
- `PUT /api/time-management/net-study-times`

---

### 3.4 섹션 4: 자기 관찰 (Self-Observation)

**컴포넌트**: `SelfObservationSection.tsx`
**데이터베이스**: `self_observations`, `self_observation_records`

#### 3.4.1 관찰 설정

**데이터 필드**:
- `startDate` / `endDate` (관찰 시작일/종료일) - 필수

#### 3.4.2 고정 시간표에서 가져오기

**기능**:
- 버튼 클릭하여 고정 시간표 데이터 가져오기
- 관찰 기간 내의 TimeSlot만 필터링
- `isAutoLoaded: true` 플래그로 표시
- 중복 방지

**동작**:
```
[고정 시간표에서 가져오기 버튼 클릭]
      ↓
[관찰 기간 내 TimeSlot 조회]
      ↓
[SelfObservationRecord로 변환]
      ↓
[테이블에 추가 (자동 저장)]
```

#### 3.4.3 관찰 기록 테이블 (SelfObservationTable)

**데이터 필드**:
- `activityDate` (활동 날짜) - YYYY-MM-DD
- `activity` (활동) - 필수
- `startTime` / `endTime` (시작/종료 시간) - HH:mm
- `satisfactionLevel` (만족도: 1-5)
- `obstacleFactor` (방해 요인)
- `conversionMethod` (전환 방법)
- `isAutoLoaded` (고정 시간표에서 가져온 것인지)

**UI 컴포넌트**:
- `ActivityCombobox.tsx` - 활동 선택 (검색 가능)
- `TimePicker.tsx` - 시간 선택
- 만족도: 별점 (1-5)
- Textarea: 방해 요인, 전환 방법

**특징**:
- 날짜별 그룹화
- 활동별 시간 합계
- 만족도 평균

#### 3.4.4 실시간 동기화

**고정 시간표 변경 시**:
- TimeSlotSyncContext를 통해 이벤트 수신
- 자동으로 관찰 기록 업데이트
- 사용자에게 변경 알림

**API**:
- `GET /api/time-management/self-observations?sessionId={id}`
- `PUT /api/time-management/self-observations`
- `GET /api/time-management/self-observation-records?sessionId={id}`
- `PUT /api/time-management/self-observation-records`

---

### 3.5 섹션 5: 전략과목 선정 (Strategic Subject Selection)

**컴포넌트**: `StrategicSubjectSelectionSection.tsx` (wrapper)
**임베디드**: `EmbeddedStrategicSubjectSelection.tsx`
**데이터베이스**: `strategic_subject_selections`, `strategic_subjects`, `strategic_subject_plans`, `other_subjects`, `exam_scopes`

#### 3.5.1 기본 정보

**데이터 필드**:
- `grade` (학년) - 필수
- `semester` (학기: 1학기/2학기) - 필수
- `examType` (시험 유형: 중간/기말) - 필수
- `educationStage` (교육 단계: 초등/중등/고등) - 필수
- `ratingSystem` (평가 방식: 절대평가/상대평가)
- `totalScore` (총점)

#### 3.5.2 전략과목 (Strategic Subjects)

**데이터 필드**:
- `subject` (과목명) - 필수
- `currentScore` (현재 점수)
- `gradeLevel` (등급)

**특징**:
- 여러 개의 전략과목 등록 가능
- Auto-save

#### 3.5.3 전략과목 계획 (Strategic Subject Plans)

**데이터 필드**:
- `rankOrder` (우선순위) - 필수
- `strategicSubject` (전략과목) - 드롭다운에서 선택
- `subjectName` (과목명)
- `targetScore` (목표 점수)
- `gradeTarget` (목표 등급)
- `studyMaterials` (학습 자료)
- `supportResources` (지원 자원)

**특징**:
- **학습 계획에서 가져오기**: 섹션 2의 학습 계획 연결
- Drag & Drop으로 우선순위 변경
- Auto-save

#### 3.5.4 기타 과목 (Other Subjects)

**데이터 필드**:
- `subject` (과목명) - 필수
- `score` (점수)
- `gradeLevel` (등급)

#### 3.5.5 예상 시험 범위 (Exam Scopes)

**데이터 필드**:
- `subject` (과목명) - 필수
- `expectedScope` (예상 범위) - 필수
- `pageCount` (페이지 수)
- `studyMaterials` (학습 자료)

**API**:
- `GET /api/time-management/strategic-subject-selections?sessionId={id}`
- `POST /api/time-management/strategic-subject-selections`
- `PUT /api/time-management/strategic-subject-selections`
- `GET /api/time-management/strategic-subjects?selectionId={id}`
- `PUT /api/time-management/strategic-subjects`
- `GET /api/time-management/strategic-subject-plans?selectionId={id}`
- `PUT /api/time-management/strategic-subject-plans`
- `GET /api/time-management/other-subjects?selectionId={id}`
- `PUT /api/time-management/other-subjects`
- `GET /api/time-management/exam-scopes?selectionId={id}`
- `PUT /api/time-management/exam-scopes`

---

### 3.6 섹션 6: 학습 로드맵 (Learning Roadmap)

**컴포넌트**: `LearningRoadmapSection.tsx` (wrapper)
**임베디드**: `EmbeddedLearningRoadmap.tsx`
**데이터베이스**: `study_goals`, `daily_subject_studies`, `roadmap_other_plans`

#### 3.6.1 공부 목표 (Study Goals)

**데이터 필드**:
- `sessionName` (세션명) - 필수
- `sessionStartDate` / `sessionEndDate` (세션 기간) - 필수
- `sessionGoal` (세션 목표) - 필수
- `targetRank` (목표 등수)
- `totalSubjectScore` (전 과목 점수)
- `strategicSubjectScore` (전략과목 점수)

#### 3.6.2 일별 과목 학습 (Daily Subject Studies)

**데이터 필드**:
- `subject` (과목) - 필수
- `isCustomSubject` (사용자 정의 과목 여부)
- `textbook` (교재)
- `publisher` (출판사)
- `learningContent` (학습 내용) - 필수
- `studyChapters` (학습 단원)
- `studyPages` (학습 페이지)
- `studyDates` (학습 날짜 배열) - YYYY-MM-DD[] - 필수
- `dailyGoal` (하루 목표량, 분 단위)
- `allocatedDuration` (배정 시간, 분 단위)

**특징**:
- **MultiDateSelector**: 여러 날짜 선택 가능
- **세션 기간 강조**: 노란색 배경으로 세션 날짜 표시
- **순공시간 통합**: 고정 시간표의 순공시간 표시
- 날짜별 목표 시간 자동 계산

**UI 컴포넌트**:
- `MultiDateSelector.tsx` - 여러 날짜 선택
- `SubjectSelect.tsx` - 과목 선택
- `DebouncedInput.tsx` - 입력 필드
- `DurationInput.tsx` - 시간 입력

#### 3.6.3 그 밖의 계획 (Roadmap Other Plans)

**데이터 필드**:
- `planContent` (계획 내용) - 필수
- `focusItems` (집중할 것)
- `achievementStrategy` (성취 전략)
- `thingsToGiveUp` (포기할 것)
- `expectedPeriodStartDate` / `expectedPeriodEndDate` (예상 시기)

**특징**:
- DateRangePicker 사용
- 세션 기간 강조

**API**:
- `GET /api/time-management/learning-roadmap/study-goals?sessionId={id}`
- `PUT /api/time-management/learning-roadmap/study-goals`
- `GET /api/time-management/learning-roadmap/daily-subject-studies?sessionId={id}`
- `PUT /api/time-management/learning-roadmap/daily-subject-studies`
- `GET /api/time-management/learning-roadmap/study-plans?sessionId={id}`
- `PUT /api/time-management/learning-roadmap/study-plans`

---

### 3.7 섹션 7: 월별 계획 (Monthly Planning)

**컴포넌트**: `MonthlyPlanningSection.tsx` (wrapper)
**임베디드**: `MonthlyPlanning.tsx`
**데이터베이스**: `monthly_plans`, `subject_contents`, `weekly_plans`, `daily_plans`

#### 3.7.1 월별 캘린더 뷰

**기능**:
- **FullCalendar 월간 뷰**
- 과목별 색상 코딩
- Drag & Drop으로 일정 변경
- 클릭하여 상세 편집
- 이벤트 기간 표시

#### 3.7.2 과목별 내용 (Subject Contents)

**데이터 필드**:
- `subject` (과목) - 필수
- `textbook` (교재)
- `publisher` (출판사)
- `learningContent` (학습 내용) - 필수
- `chapter` (단원)
- `pages` (페이지)
- `expectedStartDate` / `expectedEndDate` (예상 기간) - 필수
- `allocatedDuration` (배정 시간, 분 단위)
- `displayColor` (표시 색상) - 캘린더에서 사용

**특징**:
- 학습 로드맵에서 복사 가능
- 색상 선택기
- Auto-save

#### 3.7.3 학습 로드맵에서 복사

**기능**:
1. **일별 과목 학습 복사**
   - 학습 로드맵의 DailySubjectStudies를 SubjectContents로 변환
   - 학습 날짜 → 기간으로 변환
   - 캘린더 이벤트 생성

2. **그 밖의 계획 복사**
   - RoadmapOtherPlans를 SubjectContents로 변환
   - 예상 시기 → 기간으로 변환

3. **메타인지 점수 복사**
   - 학습 로드맵의 메타인지 점수 가져오기

**API**:
- `POST /api/time-management/monthly-plans/copy-from-roadmap`
- `POST /api/time-management/monthly-plans/copy-meta-cognition-from-roadmap`
- `POST /api/time-management/monthly-plans/copy-other-plans-from-roadmap`

#### 3.7.4 메타인지 점수

**데이터 필드** (7가지 카테고리):
- `mediaScore` (미디어 점수: 1-10)
- `noteScore` (필기 점수: 1-10)
- `previewScore` (예습 점수: 1-10)
- `reviewScore` (복습 점수: 1-10)
- `classScore` (수업 점수: 1-10)
- `postureScore` (자세 점수: 1-10)
- 추가로 1개 더 (총 7개)

**사용**:
- 월별/주별/일별 계획에서 공유
- 학습 패턴 분석
- 개선 영역 파악

#### 3.7.5 주간 계획 (Weekly Plans)

**기능**:
- 월별 계획에서 복사
- 주간 시간표 생성
- 실행 순서 지정

**데이터 필드**:
- `weekNumber` (주 번호)
- `startDate` / `endDate` (주 시작/종료일)
- `subject` (과목)
- `learningContent` (학습 내용)
- `executionOrder` (실행 순서)
- `allocatedDuration` (배정 시간)

**API**:
- `GET /api/time-management/weekly-plans?monthlyPlanId={id}`
- `POST /api/time-management/weekly-plans`
- `POST /api/time-management/weekly-plans/copy-from-monthly`

#### 3.7.6 일별 계획 (Daily Plans)

**기능**:
- 주간 계획에서 복사
- 진행률 추적 (%)
- 공부 이야기 (반성 일지)
- 핵심 대화 (멘토와의 대화)
- 메타인지 성찰
- 일별 점수 기록

**데이터 필드**:
- `planDate` (계획 날짜) - YYYY-MM-DD
- `subject` (과목)
- `learningContent` (학습 내용)
- `executionOrder` (실행 순서)
- `allocatedDuration` (배정 시간)
- `progress` (진행률: 0-100)
- `selfStudyStory` (공부 이야기)
- `coreTalk` (핵심 대화)
- `metaCognitionReflection` (메타인지 성찰)
- **일별 메타인지 점수**:
  - `mediaScore`, `noteScore`, `previewScore`, `reviewScore`, `classScore`, `postureScore` (각각 1-10)

**API**:
- `GET /api/time-management/daily-plans?weeklyPlanId={id}`
- `POST /api/time-management/daily-plans`
- `POST /api/time-management/daily-plans/copy-from-weekly`

#### 3.7.7 계획 계층 구조

```
Monthly Plans (월별 계획)
    ↓ copy-from-roadmap
    ↓ copy-meta-cognition-from-roadmap
    ↓ copy-other-plans-from-roadmap
Subject Contents (과목별 내용)
    ↓ copy-from-monthly
Weekly Plans (주간 계획)
    ↓ copy-from-weekly
Daily Plans (일별 계획)
```

**API**:
- `GET /api/time-management/monthly-plans?sessionId={id}`
- `POST /api/time-management/monthly-plans`
- `PUT /api/time-management/monthly-plans`

---

## 4. UI 컴포넌트 라이브러리

### 4.1 기본 Form 컴포넌트 (8개)

**위치**: `src/components/ui/`

1. **input.tsx**
   - 표준 텍스트 입력
   - 스타일: `border-gray-700`, `text-center`, `placeholder:text-gray-500`

2. **textarea.tsx**
   - 여러 줄 텍스트 입력
   - 자동 높이 조정 (옵션)

3. **select.tsx**
   - Radix UI Select
   - `data-[placeholder]:text-gray-500` (placeholder 색상)
   - `justify-center text-center` (정렬)

4. **checkbox.tsx**
   - 체크박스

5. **radio-group.tsx**
   - 라디오 버튼 그룹

6. **debounced-input.tsx**
   - **2초 debounce 입력**
   - 로컬 state + useRef 타이머
   - 입력 렉 방지

7. **debounced-textarea.tsx**
   - **2초 debounce 텍스트 영역**
   - 여러 줄 입력용

8. **duration-input.tsx**
   - 시간 입력 (시간/분)
   - 분 단위로 변환

### 4.2 날짜/시간 컴포넌트 (8개)

1. **calendar.tsx**
   - react-day-picker 기반
   - 기본 달력 UI

2. **date-picker.tsx**
   - 단일 날짜 선택
   - **세션 기간 강조** (`highlightStartDate`, `highlightEndDate` props)
   - YYYY-MM-DD 문자열 반환

3. **date-range-picker.tsx**
   - 기간 선택 (시작일~종료일)
   - **세션 기간 강조**
   - 시작일/종료일 모두 YYYY-MM-DD 문자열

4. **multi-date-selector.tsx**
   - 여러 날짜 선택
   - **세션 기간 강조**
   - 날짜 배열 반환

5. **time-picker.tsx**
   - 시간 선택 (HH:mm)
   - 시/분 드롭다운

6. **time-selector-button.tsx**
   - 시간 선택 버튼
   - Popover 형태

7. **time-range-selector-button.tsx**
   - 시간 범위 선택
   - 시작/종료 시간

8. **date-time-picker.tsx**
   - 날짜 + 시간 선택
   - timestamp 반환

### 4.3 과목/활동 선택 컴포넌트 (5개)

1. **subject-select.tsx**
   - 과목 선택 (드롭다운 + 직접입력)
   - 모드 전환 가능
   - **2초 debounce** (직접입력 모드)

2. **subject-combobox.tsx**
   - 검색 가능한 과목 선택기
   - Popover 형태

3. **activity-combobox.tsx**
   - 활동 선택 (자기 관찰용)
   - 사용자 정의 활동 지원

4. **role-performance-select.tsx**
   - 역할수행 상태 선택

5. **subject-type-badge.tsx**
   - 과목 유형 표시 (배지)

### 4.4 피드백 컴포넌트 (8개)

1. **alert.tsx**
   - 알림 메시지

2. **alert-dialog.tsx**
   - 확인/취소 대화상자
   - 삭제 확인 등

3. **dialog.tsx**
   - 모달 대화상자
   - 생성/수정 폼

4. **validation-modal.tsx**
   - **검증 에러 표시 모달**
   - 배경: `bg-[#f0fdf7]` (민트)
   - 제목: `text-secondary-600` (레드)
   - 항목별 그룹화 표시

5. **sonner.tsx**
   - Toast 알림
   - 성공/에러/정보

6. **auto-save-indicator.tsx**
   - **"저장 중..." / "모두 저장됨" 표시**
   - 2초 후 자동 사라짐

7. **save-status-indicator.tsx**
   - 레거시 저장 상태 표시기

8. **badge.tsx**
   - 상태 배지

### 4.5 레이아웃 컴포넌트 (6개)

1. **card.tsx**
   - 카드 컨테이너

2. **table.tsx**
   - 데이터 테이블
   - TableHeader, TableBody, TableRow, TableCell

3. **tabs.tsx**
   - 탭 네비게이션

4. **separator.tsx**
   - 구분선

5. **scroll-area.tsx**
   - 스크롤 가능 영역

6. **navigation-menu.tsx**
   - 상단 네비게이션

### 4.6 인터랙티브 컴포넌트 (8개)

1. **button.tsx**
   - 기본 버튼
   - Variant: default (primary), outline, ghost, destructive
   - **Default = primary (민트 그린)**

2. **login-button.tsx**
   - OAuth 로그인 버튼

3. **dropdown-menu.tsx**
   - 드롭다운 메뉴

4. **popover.tsx**
   - Popover 컨텐츠

5. **draggable-table-row.tsx**
   - Drag & Drop 테이블 행
   - @dnd-kit 사용

6. **label.tsx**
   - 폼 레이블

7. **progress.tsx**
   - 진행률 바

8. **switch.tsx**
   - 토글 스위치

### 4.7 시간관리 전용 컴포넌트 (21개)

#### 섹션 래퍼/네비게이션 (4개)

1. **SectionWrapper.tsx**
   - 섹션 컨테이너
   - 완료 버튼 포함
   - 검증 로직 통합

2. **SectionNavigation.tsx**
   - 섹션 간 네비게이션
   - 진행률 표시

3. **ProgressNavigation.tsx**
   - 시각적 진행 표시기
   - 현재 단계 하이라이트

4. **AITutorGuide.tsx**
   - 접을 수 있는 AI 가이드 패널
   - 학습 목표, 방법, 필수 필드 안내

#### 테이블 컴포넌트 (5개)

1. **StudyStatusTable.tsx**
   - 과목별 학습 현황 테이블
   - 편집/보기 모드
   - 반응형 (Desktop: Table, Mobile: Card)

2. **ProjectGoalTable.tsx**
   - 프로젝트 목표 테이블
   - Drag & Drop 순서 변경

3. **StudyPlanTable.tsx**
   - 학습 계획 테이블
   - 목표 연결 드롭다운

4. **OtherPlanTable.tsx**
   - 그 밖의 계획 테이블
   - 날짜 범위 선택

5. **SelfObservationTable.tsx**
   - 자기 관찰 기록 테이블
   - 활동, 시간, 만족도 입력

#### 달력/스케줄 컴포넌트 (3개)

1. **TimeSlotCalendar.tsx**
   - FullCalendar 래퍼
   - 주간 뷰
   - 시간대별 이벤트

2. **BatchTimeSlotModal.tsx**
   - 일괄 시간대 입력 모달
   - 반복 설정

3. **WeeklyStatisticsTable.tsx**
   - 주간 통계 테이블
   - 고정 시간, 순공시간, 가능 시간

#### 섹션별 메인 컴포넌트 (7개)

1. **StudyStatusSection.tsx** - 섹션 1
2. **ProjectPlanningSection.tsx** - 섹션 2
3. **FixedScheduleSection.tsx** - 섹션 3
4. **SelfObservationSection.tsx** - 섹션 4
5. **StrategicSubjectSelectionSection.tsx** - 섹션 5 (wrapper)
6. **LearningRoadmapSection.tsx** - 섹션 6 (wrapper)
7. **MonthlyPlanningSection.tsx** - 섹션 7 (wrapper)

#### 임베디드 컴포넌트 (2개)

1. **EmbeddedStrategicSubjectSelection.tsx**
   - 전략과목 선정 내부 컴포넌트

2. **EmbeddedLearningRoadmap.tsx**
   - 학습 로드맵 내부 컴포넌트

---

## 5. 데이터베이스 구조

### 5.1 사용자 관리 (2 테이블)

#### users
**용도**: 사용자 계정 관리

**주요 필드**:
- `id` (UUID, PK)
- `email` (unique)
- `name`
- `provider` (oauth_google, oauth_kakao, oauth_naver)
- `providerId`
- `profileImageUrl`
- `school`, `grade`, `studentNumber`
- `createdAt`, `updatedAt`

#### refresh_tokens
**용도**: JWT 리프레시 토큰 저장

**주요 필드**:
- `id` (UUID, PK)
- `userId` (FK → users)
- `token` (unique)
- `expiresAt`
- `createdAt`

### 5.2 세션 관리 (1 테이블)

#### time_management_sessions
**용도**: 시간관리 세션 추적

**주요 필드**:
- `id` (UUID, PK)
- `userId` (FK → users)
- `sessionName`, `description`
- `currentStep` (1-7)
- `startDate`, `endDate`
- `disabledSections` (JSON 배열)
- **섹션 완료 플래그** (Boolean):
  - `timeManagementCompleted`
  - `projectPlanningCompleted`
  - `fixedScheduleCompleted`
  - `selfObservationCompleted`
  - `strategicSubjectsCompleted`
  - `learningRoadmapCompleted`
  - `monthlyPlanningCompleted`
- `createdAt`, `updatedAt`

### 5.3 학습 현황 (3 테이블)

#### study_subjects
**용도**: 과목별 학습 정보

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId` (FK)
- `subject`, `textbook`, `publisher`, `purpose`
- `priority` (높음/보통/낮음)
- `weeklyHours` (분 단위)
- `status` (진행중/종료)
- `startDate`, `endDate`
- `rolePerformance`

#### school_timetables
**용도**: 시간표 컨테이너

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId` (FK)
- `periodsPerDay` (교시 수, 기본 7)

#### timetable_cells
**용도**: 시간표 셀 (교시별 과목)

**주요 필드**:
- `id` (UUID, PK)
- `timetableId` (FK → school_timetables)
- `dayOfWeek` (1-5: 월-금)
- `periodNumber` (1-7)
- `subject`

**관계**:
```
SchoolTimetable (1) → TimetableCells (N)
```

### 5.4 프로젝트 계획 (4 테이블)

#### project_plans
**용도**: 프로젝트 기본 정보

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId` (FK)
- `projectName`, `strategy`

#### project_goals
**용도**: 프로젝트 목표

**주요 필드**:
- `id` (UUID, PK)
- `projectPlanId` (FK → project_plans)
- `category`, `goal`
- `confirmed`
- `executionOrder`

#### study_plans
**용도**: 학습 계획

**주요 필드**:
- `id` (UUID, PK)
- `projectPlanId` (FK → project_plans)
- `subject`, `learningContent`, `targetGoal`
- `resources`
- `connectedGoalId` (FK → project_goals)
- `expectedHours` (분 단위)

#### other_plans
**용도**: 그 밖의 계획

**주요 필드**:
- `id` (UUID, PK)
- `projectPlanId` (FK → project_plans)
- `planContent`
- `expectedPeriodStartDate`, `expectedPeriodEndDate` (YYYY-MM-DD)
- `confirmed`

**관계**:
```
ProjectPlan (1) → ProjectGoals (N)
ProjectPlan (1) → StudyPlans (N)
    StudyPlan (N) → ProjectGoal (1) [connectedGoalId]
ProjectPlan (1) → OtherPlans (N)
```

### 5.5 고정 시간표 (3 테이블)

#### fixed_schedule_settings
**용도**: 시간표 설정

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId` (FK)
- `scheduleName`
- `startDate`, `endDate`

#### time_slots
**용도**: 시간대별 활동 기록

**주요 필드**:
- `id` (UUID, PK)
- `settingId` (FK → fixed_schedule_settings)
- `startDateTime`, `endDateTime` (timestamptz)
- `activity`
- `isFixed`, `isNetStudy`
- `studyHours` (계산됨)
- `dayOfWeek` (0-6: 일-토)
- `netStudyTimeId` (FK → net_study_times)

#### net_study_times
**용도**: 일별 순공시간 통계

**주요 필드**:
- `id` (UUID, PK)
- `settingId` (FK → fixed_schedule_settings)
- `dayOfWeek` (0-6)
- `netStudyMinutes` (순공시간, 분)
- `totalAvailableMinutes` (가능 시간)
- `fixedMinutes` (고정 시간)

**관계**:
```
FixedScheduleSettings (1) → TimeSlots (N)
FixedScheduleSettings (1) → NetStudyTimes (7) [요일별]
TimeSlot (N) → NetStudyTime (1) [netStudyTimeId]
```

### 5.6 자기 관찰 (2 테이블)

#### self_observations
**용도**: 관찰 설정

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId` (FK)
- `startDate`, `endDate`

#### self_observation_records
**용도**: 관찰 기록

**주요 필드**:
- `id` (UUID, PK)
- `observationId` (FK → self_observations)
- `activityDate` (YYYY-MM-DD)
- `activity`
- `startTime`, `endTime` (HH:mm)
- `satisfactionLevel` (1-5)
- `obstacleFactor`, `conversionMethod`
- `isAutoLoaded` (고정 시간표에서 가져왔는지)

**관계**:
```
SelfObservation (1) → SelfObservationRecords (N)
```

### 5.7 전략과목 선정 (5 테이블)

#### strategic_subject_selections
**용도**: 선정 설정

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId` (FK)
- `grade`, `semester`, `examType`
- `educationStage`, `ratingSystem`
- `totalScore`

#### strategic_subjects
**용도**: 전략과목 목록

**주요 필드**:
- `id` (UUID, PK)
- `selectionId` (FK → strategic_subject_selections)
- `subject`, `currentScore`, `gradeLevel`

#### strategic_subject_plans
**용도**: 전략과목 계획

**주요 필드**:
- `id` (UUID, PK)
- `selectionId` (FK → strategic_subject_selections)
- `rankOrder`
- `strategicSubject`, `subjectName`
- `targetScore`, `gradeTarget`
- `studyMaterials`, `supportResources`

#### other_subjects
**용도**: 기타 과목

**주요 필드**:
- `id` (UUID, PK)
- `selectionId` (FK → strategic_subject_selections)
- `subject`, `score`, `gradeLevel`

#### exam_scopes
**용도**: 예상 시험 범위

**주요 필드**:
- `id` (UUID, PK)
- `selectionId` (FK → strategic_subject_selections)
- `subject`, `expectedScope`
- `pageCount`, `studyMaterials`

**관계**:
```
StrategicSubjectSelection (1) → StrategicSubjects (N)
StrategicSubjectSelection (1) → StrategicSubjectPlans (N)
StrategicSubjectSelection (1) → OtherSubjects (N)
StrategicSubjectSelection (1) → ExamScopes (N)
```

### 5.8 학습 로드맵 (3 테이블)

#### study_goals
**용도**: 학습 목표 설정

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId` (FK)
- `sessionName`
- `sessionStartDate`, `sessionEndDate`
- `sessionGoal`
- `targetRank`, `totalSubjectScore`, `strategicSubjectScore`

#### daily_subject_studies
**용도**: 일별 과목 학습 계획

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId` (FK)
- `subject`, `isCustomSubject`
- `textbook`, `publisher`
- `learningContent`, `studyChapters`, `studyPages`
- `studyDates` (YYYY-MM-DD[], JSON 배열)
- `dailyGoal`, `allocatedDuration` (분 단위)

#### roadmap_other_plans
**용도**: 그 밖의 계획 (로드맵 버전)

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId` (FK)
- `planContent`, `focusItems`
- `achievementStrategy`, `thingsToGiveUp`
- `expectedPeriodStartDate`, `expectedPeriodEndDate`

**관계**:
```
Session (1) → StudyGoal (1)
Session (1) → DailySubjectStudies (N)
Session (1) → RoadmapOtherPlans (N)
```

### 5.9 월별 계획 (4 테이블)

#### monthly_plans
**용도**: 월별 계획 컨테이너

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId` (FK)
- `planName`, `targetMonth`
- **메타인지 점수**:
  - `mediaScore`, `noteScore`, `previewScore`
  - `reviewScore`, `classScore`, `postureScore`

#### subject_contents
**용도**: 과목별 학습 내용

**주요 필드**:
- `id` (UUID, PK)
- `monthlyPlanId` (FK → monthly_plans)
- `subject`, `textbook`, `publisher`
- `learningContent`, `chapter`, `pages`
- `expectedStartDate`, `expectedEndDate`
- `allocatedDuration`
- `displayColor` (캘린더 색상)

#### weekly_plans
**용도**: 주간 계획

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId`, `monthlyPlanId` (FK)
- `weekNumber`
- `startDate`, `endDate`
- `subject`, `learningContent`
- `executionOrder`, `allocatedDuration`

#### daily_plans
**용도**: 일별 계획

**주요 필드**:
- `id` (UUID, PK)
- `userId`, `sessionId`, `weeklyPlanId` (FK)
- `planDate` (YYYY-MM-DD)
- `subject`, `learningContent`
- `executionOrder`, `allocatedDuration`
- `progress` (0-100)
- `selfStudyStory`, `coreTalk`
- `metaCognitionReflection`
- **일별 메타인지 점수**:
  - `mediaScore`, `noteScore`, `previewScore`
  - `reviewScore`, `classScore`, `postureScore`

**관계**:
```
Session (1) → MonthlyPlans (N)
MonthlyPlan (1) → SubjectContents (N)
Session (1) → WeeklyPlans (N)
    WeeklyPlan (N) → MonthlyPlan (1)
Session (1) → DailyPlans (N)
    DailyPlan (N) → WeeklyPlan (1)
```

### 5.10 전체 관계도 요약

```
User (1) ━━━ TimeManagementSessions (N)
                        ↓
        ┌───────────────┼───────────────┐
        ↓               ↓               ↓
  StudySubjects   ProjectPlans   FixedScheduleSettings
        ↓               ↓               ↓
SchoolTimetables   StudyPlans      TimeSlots
        ↓          ProjectGoals    NetStudyTimes
TimetableCells     OtherPlans

        ↓               ↓               ↓
SelfObservations  StrategicSubjectSelections  StudyGoals
        ↓               ↓               ↓
SelfObservationRecords  StrategicSubjects  DailySubjectStudies
                   StrategicSubjectPlans  RoadmapOtherPlans
                   OtherSubjects
                   ExamScopes

        ↓               ↓
    MonthlyPlans    WeeklyPlans
        ↓               ↓
SubjectContents    DailyPlans
```

---

## 6. API 엔드포인트

**총 59개 API 라우트**

### 6.1 인증 API (5개)

**위치**: `src/app/api/auth/`

1. `POST /api/auth/oauth/[provider]`
   - OAuth 로그인 시작 (Google, Kakao, Naver)

2. `POST /api/auth/callback/[provider]`
   - OAuth 콜백 처리

3. `GET /api/auth/me`
   - 현재 사용자 정보 조회

4. `POST /api/auth/refresh`
   - Access token 갱신

5. `POST /api/auth/logout`
   - 로그아웃

### 6.2 세션 관리 API (5개)

**위치**: `src/app/api/time-management/sessions/`

1. `GET /api/time-management/sessions`
   - 모든 세션 조회

2. `POST /api/time-management/sessions`
   - 새 세션 생성

3. `GET /api/time-management/sessions/[sessionId]`
   - 특정 세션 상세 조회

4. `PUT /api/time-management/sessions/[sessionId]`
   - 세션 업데이트 (진행 상태, 완료 플래그)

5. `DELETE /api/time-management/sessions/[sessionId]`
   - 세션 삭제

### 6.3 학습 현황 API (3개)

1. `GET /api/time-management/study-subjects?sessionId={id}`
   - 과목 목록 조회

2. `PUT /api/time-management/study-subjects`
   - 과목 일괄 저장 (Upsert 패턴)

3. `DELETE /api/time-management/study-subjects/[id]`
   - 과목 삭제

4. `GET /api/time-management/school-timetable?sessionId={id}`
   - 시간표 조회

5. `PUT /api/time-management/school-timetable`
   - 시간표 저장

### 6.4 프로젝트 계획 API (8개)

1. `GET /api/time-management/project-basic-info?sessionId={id}`
   - 기본 정보 조회

2. `PUT /api/time-management/project-basic-info`
   - 기본 정보 저장

3. `GET /api/time-management/project-goals?sessionId={id}`
   - 목표 조회

4. `PUT /api/time-management/project-goals`
   - 목표 저장

5. `GET /api/time-management/study-plans?sessionId={id}`
   - 학습 계획 조회

6. `PUT /api/time-management/study-plans`
   - 학습 계획 저장

7. `GET /api/time-management/other-plans?sessionId={id}`
   - 그 밖의 계획 조회

8. `PUT /api/time-management/other-plans`
   - 그 밖의 계획 저장

### 6.5 고정 시간표 API (8개)

1. `GET /api/time-management/fixed-schedule-settings?sessionId={id}`
   - 설정 조회

2. `PUT /api/time-management/fixed-schedule-settings`
   - 설정 저장

3. `GET /api/time-management/time-slots?sessionId={id}`
   - 시간대 조회

4. `PUT /api/time-management/time-slots`
   - 시간대 저장

5. `GET /api/time-management/net-study-times?sessionId={id}`
   - 순공시간 조회

6. `PUT /api/time-management/net-study-times`
   - 순공시간 저장

7. `POST /api/time-management/custom-activities`
   - 사용자 정의 활동 추가

8. `PUT /api/time-management/custom-activities/rename`
   - 활동 이름 변경

### 6.6 자기 관찰 API (4개)

1. `GET /api/time-management/self-observations?sessionId={id}`
   - 관찰 설정 조회

2. `PUT /api/time-management/self-observations`
   - 관찰 설정 저장

3. `GET /api/time-management/self-observation-records?sessionId={id}`
   - 관찰 기록 조회

4. `PUT /api/time-management/self-observation-records`
   - 관찰 기록 저장

### 6.7 전략과목 선정 API (11개)

1. `GET /api/time-management/strategic-subject-selections?sessionId={id}`
   - 선정 설정 조회

2. `POST /api/time-management/strategic-subject-selections`
   - 선정 설정 생성

3. `PUT /api/time-management/strategic-subject-selections`
   - 선정 설정 업데이트

4. `GET /api/time-management/strategic-subjects?selectionId={id}`
   - 전략과목 조회

5. `PUT /api/time-management/strategic-subjects`
   - 전략과목 저장

6. `GET /api/time-management/strategic-subject-plans?selectionId={id}`
   - 전략과목 계획 조회

7. `PUT /api/time-management/strategic-subject-plans`
   - 전략과목 계획 저장

8. `GET /api/time-management/other-subjects?selectionId={id}`
   - 기타 과목 조회

9. `PUT /api/time-management/other-subjects`
   - 기타 과목 저장

10. `GET /api/time-management/exam-scopes?selectionId={id}`
    - 시험 범위 조회

11. `PUT /api/time-management/exam-scopes`
    - 시험 범위 저장

### 6.8 학습 로드맵 API (6개)

1. `GET /api/time-management/learning-roadmap/study-goals?sessionId={id}`
   - 학습 목표 조회

2. `PUT /api/time-management/learning-roadmap/study-goals`
   - 학습 목표 저장

3. `GET /api/time-management/learning-roadmap/daily-subject-studies?sessionId={id}`
   - 일별 과목 학습 조회

4. `PUT /api/time-management/learning-roadmap/daily-subject-studies`
   - 일별 과목 학습 저장

5. `GET /api/time-management/learning-roadmap/study-plans?sessionId={id}`
   - 그 밖의 계획 조회

6. `PUT /api/time-management/learning-roadmap/study-plans`
   - 그 밖의 계획 저장

### 6.9 월별 계획 API (9개)

1. `GET /api/time-management/monthly-plans?sessionId={id}`
   - 월별 계획 조회

2. `POST /api/time-management/monthly-plans`
   - 월별 계획 생성

3. `PUT /api/time-management/monthly-plans`
   - 월별 계획 업데이트

4. `POST /api/time-management/monthly-plans/copy-from-roadmap`
   - 로드맵에서 복사 (일별 과목 학습)

5. `POST /api/time-management/monthly-plans/copy-meta-cognition-from-roadmap`
   - 메타인지 점수 복사

6. `POST /api/time-management/monthly-plans/copy-other-plans-from-roadmap`
   - 그 밖의 계획 복사

7. `GET /api/time-management/weekly-plans?monthlyPlanId={id}`
   - 주간 계획 조회

8. `POST /api/time-management/weekly-plans`
   - 주간 계획 생성

9. `POST /api/time-management/weekly-plans/copy-from-monthly`
   - 월별 계획에서 복사

10. `GET /api/time-management/daily-plans?weeklyPlanId={id}`
    - 일별 계획 조회

11. `POST /api/time-management/daily-plans`
    - 일별 계획 생성

12. `POST /api/time-management/daily-plans/copy-from-weekly`
    - 주간 계획에서 복사

### 6.10 배치 작업 API (1개)

1. `GET /api/time-management/batch-load?sessionId={id}`
   - 모든 섹션 데이터 한 번에 로드
   - 초기 로딩 성능 최적화

### 6.11 AI API (2개)

**위치**: `src/app/api/ai/`

1. `POST /api/ai/generate-learning-roadmap`
   - AI 생성 학습 로드맵

2. `POST /api/ai/generate-monthly-plan`
   - AI 생성 월별 계획

---

## 7. 디자인 시스템

### 7.1 색상 팔레트

#### Primary (민트 그린) - 추가/생성/진입 액션

```css
--color-primary-50: #f0fdf7   /* 배경 (ValidationModal 등) */
--color-primary-100: #dcfce9  /* 테두리 */
--color-primary-200: #bbf7d4
--color-primary-300: #86efb0
--color-primary-400: #4ade84
--color-primary-500: #22c55e
--color-primary-600: #16a34a  /* 주로 사용 - 버튼, 강조 */
--color-primary-700: #15803d
--color-primary-800: #166534
--color-primary-900: #14532d
--color-primary-950: #052e16
```

#### Secondary (레드) - 저장/확인/완료/삭제 액션

```css
--color-secondary-50: #fef2f2
--color-secondary-100: #fee2e2
--color-secondary-200: #fecaca
--color-secondary-300: #fca5a5
--color-secondary-400: #f87171
--color-secondary-500: #ef4444
--color-secondary-600: #ae2620  /* 주로 사용 - 저장/완료 버튼 */
--color-secondary-700: #991f1a
--color-secondary-800: #7f1d1a
--color-secondary-900: #6b1d1b
--color-secondary-950: #3a0a09
```

#### Neutral (회색) - 테두리/텍스트

```css
--color-gray-300: (테두리)
--color-gray-500: rgb(107 114 128)  /* placeholder 텍스트 */
--color-gray-700: (입력 필드 border)
--color-gray-800: (본문 텍스트)
```

#### Accent (노란색) - 세션 기간 강조

```css
--color-yellow-50: #fefce8   /* 세션 기간 배경 */
--color-yellow-100: #fef9c3  /* hover */
```

### 7.2 버튼 사용 규칙

#### 1. 추가/생성/진입 버튼 → Primary (Default)

**용도**: 새 항목 추가, 세션 생성, 페이지 진입

```tsx
// ✅ 올바른 사용
<Button>과목 추가</Button>
<Button>새 세션 시작하기</Button>
<Button>계속하기</Button>

// ❌ 잘못된 사용
<Button className="bg-primary-600">과목 추가</Button>  // 불필요한 중복
```

#### 2. 저장/확인/완료 버튼 → Secondary (레드)

**용도**: 데이터 저장, 확인, 섹션 완료, 제출

```tsx
// ✅ 올바른 사용
<Button className="bg-secondary-600 hover:bg-secondary-700">
  모두 저장
</Button>
<Button className="bg-secondary-600 hover:bg-secondary-700">
  확인
</Button>
<Button className="bg-secondary-600 hover:bg-secondary-700">
  완료하기
</Button>

// ❌ 잘못된 사용
<Button className="bg-green-600">완료하기</Button>  // green 사용 금지
<Button>저장</Button>  // default는 추가/생성용
```

#### 3. 삭제 버튼 → Secondary (레드)

**용도**: 항목 삭제, 세션 삭제 등 파괴적 작업

```tsx
// ✅ 올바른 사용
<Button className="bg-secondary-600 hover:bg-secondary-700">
  <Trash2 className="h-4 w-4" />
</Button>
<Button className="bg-secondary-600 hover:bg-secondary-700">삭제</Button>

// ❌ 잘못된 사용
<Button variant="destructive">삭제</Button>  // secondary 색상 사용
<Button className="bg-red-600">삭제</Button>  // secondary-600 사용
```

#### 4. 취소/닫기 버튼 → Outline

**용도**: 다이얼로그 취소, 모달 닫기

```tsx
// ✅ 올바른 사용
<Button variant="outline">취소</Button>
<Button variant="outline">닫기</Button>
<Button variant="outline">편집/보기</Button>  // 모드 전환
```

#### 5. 네비게이션/보조 버튼 → Ghost

**용도**: 섹션 네비게이션, 서브 작업

```tsx
// ✅ 올바른 사용
<Button variant="ghost" onClick={handleNavigate}>
  <ArrowRight className="h-4 w-4" />
</Button>
```

### 7.3 버튼 조합 패턴

#### Pattern 1: 확인/취소 다이얼로그

```tsx
<DialogFooter>
  <Button variant="outline">취소</Button>
  <Button className="bg-secondary-600 hover:bg-secondary-700">
    확인
  </Button>
</DialogFooter>
```

#### Pattern 2: 저장/닫기

```tsx
<div className="flex gap-2">
  <Button variant="ghost">닫기</Button>
  <Button className="bg-secondary-600 hover:bg-secondary-700">
    저장
  </Button>
</div>
```

#### Pattern 3: 삭제/취소

```tsx
<AlertDialogFooter>
  <Button variant="outline">취소</Button>
  <Button className="bg-secondary-600 hover:bg-secondary-700">삭제</Button>
</AlertDialogFooter>
```

### 7.4 모달/Dialog 스타일

#### ValidationModal (검증 에러)

**배경**: `bg-[#f0fdf7]` (primary-50) - 부드러운 민트
**테두리**: `border-[#dcfce9]` (primary-100)
**제목 색상**: `text-secondary-600` (레드) - 주의를 끄는 색

```tsx
<AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
  <AlertDialogTitle className="text-secondary-600">
    다음 항목을 확인해주세요
  </AlertDialogTitle>
  {/* 에러 항목 리스트 */}
  <AlertDialogAction className="bg-secondary-600 hover:bg-secondary-700">
    확인
  </AlertDialogAction>
</AlertDialogContent>
```

#### AlertDialog (일반 확인)

```tsx
<AlertDialogContent className="bg-[#f0fdf7] border-[#dcfce9]">
  <AlertDialogFooter>
    <AlertDialogCancel>취소</AlertDialogCancel>
    <AlertDialogAction className="bg-secondary-600 hover:bg-secondary-700">
      확인
    </AlertDialogAction>
  </AlertDialogFooter>
</AlertDialogContent>
```

#### Dialog (생성/수정)

```tsx
<DialogContent>  {/* 기본 white 배경 */}
  <DialogFooter>
    <Button variant="outline">취소</Button>
    <Button className="bg-secondary-600 hover:bg-secondary-700">
      생성
    </Button>
  </DialogFooter>
</DialogContent>
```

### 7.5 Badge 색상 규칙

```tsx
// 완료 상태
<Badge className="bg-green-600 hover:bg-green-700">
  <CheckCircle className="h-3 w-3 mr-1" />
  완료됨
</Badge>

// 진행 중
<Badge variant="outline" className="border-primary-600 text-primary-700">
  진행 중
</Badge>

// 잠김
<Badge variant="outline" className="border-gray-400 text-gray-600">
  <Lock className="h-3 w-3 mr-1" />
  잠김
</Badge>
```

### 7.6 테이블 표준 색상

#### 표준 색상 정의

**1. Header (테이블 헤더)**:
- 배경: `bg-[#3d7a5e]` (진한 녹색/틸)
- 높이: `py-3.5`
- 테두리: `border-gray-300` (회색)
- 텍스트: `text-white` (흰색)
- 헤더 셀 사이 세로 border: `border-r border-gray-300` (마지막 셀 제외)

**2. Border (테두리)**:
- 모든 테두리: `border-gray-300` (회색)

**3. Cell (데이터 셀)**:
- 배경: `bg-white` (흰색)
- 텍스트: `text-gray-800`
- View mode 높이: `py-4`
- Edit mode: 컴포넌트 기본 padding 사용
- **세로 border**: 기본적으로 없음 (표준)
  - ✅ 표준 (과목별 학습 현황): Body 셀에 세로 border 없음
  - ⚠️ 예외 (학교 시간표): Body 셀에도 세로 border 있음 (그리드 형태)

**4. Row (행)**:
- Hover: `hover:bg-primary-50/30` (연한 민트 투명)

**5. Row Header (행 헤더)** - 학교 시간표 전용:
- 배경: `bg-white` (흰색)
- 높이: `py-3`
- 텍스트: `text-gray-800`

#### 적용 예시

**표준 테이블 (StudyStatusTable)**:

```tsx
<div className="border border-gray-300 rounded-md">
  <Table className="border-collapse">
    <TableHeader>
      <TableRow className="bg-[#3d7a5e] border-b border-gray-300">
        {/* Header에만 세로 border */}
        <TableHead className="text-center px-2 py-3.5 text-white border-r border-gray-300">
          과목
        </TableHead>
        <TableHead className="text-center px-2 py-3.5 text-white">
          교재명
        </TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow className="hover:bg-primary-50/30 border-b border-gray-300">
        {/* Body에는 세로 border 없음 (표준) */}
        <TableCell className="text-center px-2 bg-white">
          <div className="text-sm text-gray-800 py-4">국어</div>
        </TableCell>
        <TableCell className="text-center px-2 bg-white">
          <div className="text-sm text-gray-800 py-4">천재교육</div>
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
</div>
```

**예외 테이블 (SchoolTimetableSection - 그리드)**:

```tsx
<div className="border-r border-l border-t border-gray-300 rounded-md">
  <table className="border-collapse">
    <thead>
      <tr className="bg-[#3d7a5e]">
        <th className="border-b border-r border-gray-300 py-3.5 px-3 text-white">
          교시
        </th>
        <th className="border-b border-r border-gray-300 py-3.5 px-3 text-white">
          월요일
        </th>
      </tr>
    </thead>
    <tbody>
      <tr className="hover:bg-primary-50/30">
        <td className="border-b border-r border-gray-300 py-3 px-3 text-gray-800 bg-white">
          1
        </td>
        {/* 예외: Body 셀에도 border-l border-r 있음 (그리드 형태) */}
        <td className="border-b border-l border-r border-gray-300 bg-white">
          <div className="py-4 px-4 text-sm text-gray-800 text-center">국어</div>
        </td>
      </tr>
    </tbody>
  </table>
</div>
```

### 7.7 입력 컴포넌트 표준 스타일

**모든 입력 컴포넌트 공통**:

```tsx
className="
  text-center                      // 텍스트 중앙 정렬
  placeholder:text-gray-500        // placeholder 회색
  focus-visible:ring-0             // 포커스 링 제거
  border-gray-700                  // 진한 회색 테두리
"
```

**Select 컴포넌트 (Radix UI)**:

```tsx
<SelectTrigger className="
  border-gray-700
  justify-center                   // flex 아이템 중앙 정렬
  text-center
  data-[placeholder]:text-gray-500 // placeholder 상태일 때 회색
  focus-visible:ring-0
">
  <SelectValue placeholder="선택하세요" />
</SelectTrigger>
```

**Input/Textarea**:

```tsx
<Input className="
  border-gray-700
  text-center
  placeholder:text-gray-500
  focus-visible:ring-0
" />
```

### 7.8 날짜 컴포넌트 - 세션 기간 강조

**모든 날짜 컴포넌트 공통 기능**:

```tsx
// Props
highlightStartDate?: Date | null;  // 세션 시작일
highlightEndDate?: Date | null;    // 세션 종료일

// 사용 예시
<DatePicker
  value={selectedDate}
  onChange={handleChange}
  highlightStartDate={sessionData?.startDate ? new Date(sessionData.startDate) : null}
  highlightEndDate={sessionData?.endDate ? new Date(sessionData.endDate) : null}
/>
```

**강조 스타일**:

```css
/* 세션 기간 내 날짜 */
.sessionPeriod {
  background-color: #fefce8;  /* bg-yellow-50 */
}

.sessionPeriod:hover {
  background-color: #fef9c3;  /* hover:bg-yellow-100 */
}
```

**지원 컴포넌트**:
- DatePicker (단일 날짜)
- DateRangePicker (기간 선택)
- MultiDateSelector (여러 날짜)

---

## 8. 핵심 기능 및 혁신

### 8.1 Auto-Save 시스템

**Google Docs 스타일 UX**:
- 사용자는 저장 버튼을 누를 필요 없음
- 입력 후 1초 대기 → 자동 저장
- "저장 중..." → "모두 저장됨" 자동 전환
- 2초 후 자동으로 사라짐

**기술적 특징**:
- Debounced save (1초)
- 클라이언트 UUID 생성 (`uuidv4()`)
- Unmount 보호 (컴포넌트 언마운트 시 자동 저장)
- Upsert DB 패턴 (동시성 안전)
- 저장 후 reload 불필요 (서버 요청 50% 감소)

**성능 향상**:
- 과거 방식: 저장 → reload (2번 요청)
- 현재 방식: 저장만 (1번 요청)
- **응답 속도 2배 향상**

### 8.2 클라이언트 UUID 생성

**업계 표준 패턴**:

| 서비스 | ID 생성 방식 | Auto-save 후 동작 |
|--------|------------|-----------------|
| **Google Docs** | 서버 생성 + 응답에 ID 반환 | Reload 안 함 |
| **Notion** | 클라이언트 UUID | Reload 안 함 |
| **Trello** | 클라이언트 UUID | Reload 안 함 |
| **Figma** | 클라이언트 UUID | Reload 안 함 |
| **MindStory** | **클라이언트 UUID** ✅ | **Reload 안 함** ✅ |

**장점**:
- ✅ 서버 요청 50% 감소
- ✅ 안정적인 "모두 저장됨" 표시
- ✅ 즉시 관계 참조 가능 (실제 UUID이므로)
- ✅ 응답 속도 2배 향상

**충돌 확률**: 1 / 2^122 ≈ 1 / 5.3 × 10^36 (사실상 불가능)

### 8.3 Upsert DB 패턴

**동시성 100% 안전**:

```
Time    User A                User B
----    ------                ------
T1      Upsert [A, B, C]
T2                            Upsert [X, Y, Z]
T3      결과: [A,B,C]         결과: [X,Y,Z]
        ✅ 정확               ✅ 정확
```

**vs. Delete-All 패턴 (문제 발생)**:

```
Time    User A                User B
----    ------                ------
T1      DELETE all
T2                            DELETE all
T3      INSERT [A, B, C]
T4                            INSERT [X, Y, Z]
T5      결과: [A,B,C,X,Y,Z] ❌ 데이터 중복!
```

### 8.4 실시간 동기화 (TimeSlotSyncContext)

**React Context 기반 이벤트 시스템**:

```typescript
// 이벤트 발생
emitTimeSlotEvent('timeslot-updated', { sessionId, date });

// 이벤트 구독
subscribeToTimeSlotEvents((event) => {
  if (event.type === 'timeslot-updated') {
    // 데이터 다시 로드
    reloadData();
  }
});
```

**동기화 대상**:
- 고정 시간표 ↔ 자기 관찰
- TimeSlot 변경 시 자동 반영
- NetStudyTime 재계산

### 8.5 반응형 디자인

**Breakpoint**: `sm:` (640px)

**Desktop (≥640px)**:
- 테이블 뷰
- 모든 컬럼 표시
- Drag & Drop 지원

**Mobile (<640px)**:
- 카드 뷰
- 접을 수 있는 섹션
- 터치 친화적 UI
- 큰 버튼 및 입력 필드

**예시** (StudyStatusTable):

```tsx
// Desktop
<Table className="hidden sm:table">
  {/* 테이블 뷰 */}
</Table>

// Mobile
<div className="sm:hidden space-y-4">
  {items.map(item => (
    <Card key={item.id}>
      {/* 카드 뷰 */}
    </Card>
  ))}
</div>
```

### 8.6 Debounced Input (입력 렉 방지)

**문제**: onChange로 부모 상태를 즉시 업데이트하면 auto-save가 매번 트리거되어 입력이 느려짐

**해결**:
- **로컬 state**: 입력을 즉시 화면에 반영 (렉 없음)
- **useRef 타이머**: 메모리 효율적으로 debounce 관리
- **2초 debounce**: 타이핑 멈춘 후 2초 뒤 부모에 전달

**동작 흐름**:

```
사용자 타이핑
  ↓
[로컬 state 즉시 업데이트] ← 화면에 즉시 반영 (빠름!)
  ↓
[타이머 시작/리셋]
  ↓
2초 대기...
  ↓
[부모에 값 전달]
  ↓
[auto-save 실행]
```

**적용 위치**:
- SubjectSelect (직접입력 모드)
- DebouncedInput, DebouncedTextarea

### 8.7 검증 시스템

**ValidationModal**:
- 민트 배경 (`bg-[#f0fdf7]`)
- 레드 제목 (`text-secondary-600`)
- 항목별 그룹화: "N번째 항목: 필드명이 비어있습니다"

**검증 타이밍**:
- ❌ 페이지 진입 시
- ❌ onChange, onBlur
- ✅ **완료 버튼 클릭 시에만**

### 8.8 날짜 처리 표준화

**문자열 기반 (YYYY-MM-DD)**:

```typescript
// ✅ 올바른 방식
interface Plan {
  expectedStartDate: string | null;  // YYYY-MM-DD
}

// 날짜 비교
if (plan.expectedStartDate > plan.expectedEndDate) {
  // 문자열 비교 가능 (사전순 = 날짜순)
}
```

**장점**:
- ✅ 타임존 안전 (한국 시간 보장)
- ✅ Date 변환 불필요 (성능 향상)
- ✅ 간단하고 명확한 코드
- ✅ 문자열 비교 가능

### 8.9 Drag & Drop

**@dnd-kit 라이브러리**:
- 터치 지원
- 접근성 (키보드 지원)
- 커스터마이징 가능

**적용 위치**:
- 프로젝트 목표 (순서 변경)
- 전략과목 계획 (우선순위 변경)

**자동 저장 통합**:
- Drag 완료 시 즉시 auto-save
- `executionOrder` 필드 자동 업데이트

### 8.10 AI 통합

**AI 생성 기능**:
1. **학습 로드맵 생성**
   - 입력: 목표, 기간, 과목
   - 출력: 일별 학습 계획

2. **월별 계획 생성**
   - 입력: 학습 로드맵
   - 출력: 월별/주별/일별 계획

**AI Tutor Guide**:
- 각 섹션별 접을 수 있는 가이드
- 학습 목표, 방법, 필수 필드 안내
- 첫 방문 시 자동 펼침 (localStorage)

---

## 9. 기술 사양

### 9.1 주요 의존성

**프론트엔드 Core**:
- `next@15.5.3` - React 프레임워크
- `react@19.1.0` - UI 라이브러리
- `typescript@5.x` - 정적 타입 검사

**UI 라이브러리**:
- `@radix-ui/*` - Headless UI 컴포넌트
- `tailwindcss@3.x` - CSS 프레임워크
- `lucide-react@0.469.0` - 아이콘
- `class-variance-authority@0.7.1` - 스타일 변형
- `clsx@2.1.1` - className 유틸리티
- `tailwind-merge@2.7.0` - TailwindCSS 병합

**폼 & 검증**:
- `zod@4.1.12` - 스키마 검증
- `react-hook-form@7.55.2` - 폼 관리
- `@hookform/resolvers@3.10.0` - Zod 통합

**달력/날짜**:
- `@fullcalendar/react@6.1.19` - 달력 UI
- `@fullcalendar/timegrid@6.1.19` - 시간 그리드
- `react-day-picker@9.4.4` - 날짜 선택기
- `date-fns@4.1.0` - 날짜 유틸리티
- `dayjs@1.11.18` - 날짜 포맷팅

**Drag & Drop**:
- `@dnd-kit/core@7.0.0` - DnD 핵심
- `@dnd-kit/sortable@9.0.0` - 정렬 가능
- `@dnd-kit/utilities@4.0.0` - 유틸리티

**백엔드 Core**:
- `@prisma/client@6.13.0` - DB ORM
- `prisma@6.13.0` - DB 툴킷
- `pg@8.14.1` - PostgreSQL 드라이버

**인증**:
- `jsonwebtoken@9.0.2` - JWT 토큰
- `bcryptjs@2.4.3` - 비밀번호 해싱

**기타**:
- `uuid@11.1.0` - UUID 생성
- `sonner@2.1.4` - Toast 알림
- `axios@1.7.9` - HTTP 클라이언트

### 9.2 개발 의존성

**코드 품질**:
- `eslint@9.x` - 린터
- `prettier@3.x` - 포맷터
- `@typescript-eslint/*` - TypeScript ESLint

**타입 정의**:
- `@types/react@19.x`
- `@types/node@22.x`
- `@types/uuid@10.x`

**빌드 도구**:
- `tsx@4.x` - TypeScript 실행
- `postcss@8.x` - CSS 프로세서
- `autoprefixer@10.x` - CSS prefix

### 9.3 스크립트

```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
    "postinstall": "prisma generate"
  }
}
```

### 9.4 환경 변수

**필수**:
- `DATABASE_URL` - PostgreSQL 연결 문자열
- `JWT_SECRET` - JWT 서명 키
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` - Google OAuth
- `KAKAO_CLIENT_ID`, `KAKAO_CLIENT_SECRET` - Kakao OAuth
- `NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET` - Naver OAuth

**선택**:
- `NEXT_PUBLIC_API_URL` - API 기본 URL

---

## 10. 파일 구조

```
/Users/user/source/mindstory_courseware/mindStory/
│
├── prisma/
│   ├── schema.prisma                  # DB 스키마 정의 (18 모델)
│   └── migrations/                    # DB 마이그레이션
│       └── 20251114210804_convert_timetable_to_cell_based/
│
├── src/
│   ├── app/                           # Next.js App Router
│   │   ├── page.tsx                   # 홈 페이지
│   │   ├── signup/                    # 회원가입
│   │   │   └── complete/page.tsx
│   │   ├── time-management/
│   │   │   └── [sessionId]/page.tsx   # 시간관리 메인
│   │   └── api/                       # API Routes (59개)
│   │       ├── auth/                  # 인증 API (5개)
│   │       │   ├── oauth/[provider]/route.ts
│   │       │   ├── callback/[provider]/route.ts
│   │       │   ├── me/route.ts
│   │       │   ├── refresh/route.ts
│   │       │   └── logout/route.ts
│   │       └── time-management/       # 시간관리 API (54개)
│   │           ├── sessions/
│   │           ├── study-subjects/
│   │           ├── school-timetable/
│   │           ├── project-goals/
│   │           ├── study-plans/
│   │           ├── other-plans/
│   │           ├── fixed-schedule-settings/
│   │           ├── time-slots/
│   │           ├── net-study-times/
│   │           ├── custom-activities/
│   │           ├── self-observations/
│   │           ├── self-observation-records/
│   │           ├── strategic-subject-selections/
│   │           ├── strategic-subjects/
│   │           ├── strategic-subject-plans/
│   │           ├── other-subjects/
│   │           ├── exam-scopes/
│   │           ├── learning-roadmap/
│   │           │   ├── study-goals/
│   │           │   ├── daily-subject-studies/
│   │           │   └── study-plans/
│   │           ├── monthly-plans/
│   │           ├── weekly-plans/
│   │           └── daily-plans/
│   │
│   ├── components/
│   │   ├── ui/                        # shadcn/ui 컴포넌트 (43개)
│   │   │   ├── input.tsx
│   │   │   ├── textarea.tsx
│   │   │   ├── select.tsx
│   │   │   ├── button.tsx
│   │   │   ├── calendar.tsx
│   │   │   ├── date-picker.tsx
│   │   │   ├── date-range-picker.tsx
│   │   │   ├── multi-date-selector.tsx
│   │   │   ├── time-picker.tsx
│   │   │   ├── subject-select.tsx
│   │   │   ├── activity-combobox.tsx
│   │   │   ├── debounced-input.tsx
│   │   │   ├── debounced-textarea.tsx
│   │   │   ├── duration-input.tsx
│   │   │   ├── alert-dialog.tsx
│   │   │   ├── dialog.tsx
│   │   │   ├── validation-modal.tsx
│   │   │   ├── auto-save-indicator.tsx
│   │   │   ├── badge.tsx
│   │   │   ├── table.tsx
│   │   │   ├── tabs.tsx
│   │   │   └── ... (총 43개)
│   │   │
│   │   ├── time-management/           # 시간관리 컴포넌트 (21개)
│   │   │   ├── SessionBasedTimeManagement.tsx  # 메인 컨테이너
│   │   │   ├── TimeManagementDashboard.tsx
│   │   │   ├── SectionWrapper.tsx
│   │   │   ├── SectionNavigation.tsx
│   │   │   ├── ProgressNavigation.tsx
│   │   │   ├── AITutorGuide.tsx
│   │   │   ├── StudyStatusTable.tsx
│   │   │   ├── sections/
│   │   │   │   ├── StudyStatusSection.tsx
│   │   │   │   ├── ProjectPlanningSection.tsx
│   │   │   │   ├── FixedScheduleSection.tsx
│   │   │   │   ├── SelfObservationSection.tsx
│   │   │   │   ├── StrategicSubjectSelectionSection.tsx
│   │   │   │   ├── LearningRoadmapSection.tsx
│   │   │   │   ├── MonthlyPlanningSection.tsx
│   │   │   │   ├── EmbeddedStrategicSubjectSelection.tsx
│   │   │   │   └── EmbeddedLearningRoadmap.tsx
│   │   │   └── ... (총 21개)
│   │   │
│   │   ├── project-planning/
│   │   │   ├── ProjectGoalTable.tsx
│   │   │   ├── StudyPlanTable.tsx
│   │   │   └── OtherPlanTable.tsx
│   │   │
│   │   ├── schedule/
│   │   │   ├── TimeSlotCalendar.tsx
│   │   │   ├── BatchTimeSlotModal.tsx
│   │   │   └── WeeklyStatisticsTable.tsx
│   │   │
│   │   ├── self-observation/
│   │   │   └── SelfObservationTable.tsx
│   │   │
│   │   └── strategic-subject-selection/
│   │       └── ... (관련 컴포넌트)
│   │
│   ├── contexts/
│   │   ├── SubjectStudySyncContext.tsx    # 과목 학습 동기화
│   │   └── TimeSlotSyncContext.tsx        # 시간대 동기화
│   │
│   ├── hooks/
│   │   ├── useAutoSave.ts                 # 자동 저장 훅 ⭐
│   │   ├── useBatchDataHandler.ts         # 레거시 일괄 처리
│   │   ├── useDraggableTable.ts           # Drag & Drop
│   │   └── useSectionProgress.ts          # 섹션 진행 상황
│   │
│   ├── lib/
│   │   ├── api/                           # API 클라이언트 (24개 모듈)
│   │   │   ├── study-subjects.ts
│   │   │   ├── school-timetable.ts
│   │   │   ├── project-planning.ts
│   │   │   ├── fixed-schedule.ts
│   │   │   ├── self-observation.ts
│   │   │   ├── strategic-subjects.ts
│   │   │   ├── learning-roadmap.ts
│   │   │   ├── monthly-planning.ts
│   │   │   └── ...
│   │   │
│   │   ├── validations/                   # Zod 스키마
│   │   │   ├── study-subject.ts
│   │   │   ├── project-planning.ts
│   │   │   ├── fixed-schedule.ts
│   │   │   ├── self-observation.ts
│   │   │   ├── strategic-subjects.ts
│   │   │   ├── learning-roadmap.ts
│   │   │   └── ...
│   │   │
│   │   ├── constants/
│   │   │   ├── subjects.ts                # 과목 목록
│   │   │   └── activities.ts              # 활동 목록
│   │   │
│   │   └── utils/
│   │       ├── date.ts                    # 날짜 유틸리티
│   │       ├── time.ts                    # 시간 변환
│   │       └── validation.ts              # 검증 헬퍼
│   │
│   ├── types/
│   │   └── time-management/               # TypeScript 타입 정의
│   │       ├── study-subjects.types.ts
│   │       ├── school-timetable.types.ts
│   │       ├── project-planning.types.ts
│   │       ├── fixed-schedule.types.ts
│   │       ├── self-observation.types.ts
│   │       ├── strategic-subjects.types.ts
│   │       ├── learning-roadmap.types.ts
│   │       └── monthly-planning.types.ts
│   │
│   └── utils/
│       └── ... (공통 유틸리티)
│
├── scripts/                               # 유틸리티 스크립트
│   ├── verify-study-subjects.ts
│   ├── verify-study-subjects-e2e.ts
│   ├── verify-ganada-session.ts
│   ├── migrate-school-timetable.ts
│   ├── fix-timetable-period-numbers.ts
│   └── ...
│
├── docs/                                  # 문서
│   ├── CLAUDE.md                          # 개발 가이드 (52KB)
│   ├── DATABASE_STRUCTURE.md
│   ├── DESIGN_SYSTEM_ANALYSIS.md
│   ├── STUDY-STATUS-TABLE-RESPONSIVE-GUIDE.md
│   └── DB-TYPE-VERIFICATION-REPORT.md
│
├── public/                                # 정적 파일
│   └── ... (이미지, 폰트 등)
│
├── .env.local                             # 환경 변수
├── .gitignore
├── next.config.js                         # Next.js 설정
├── tailwind.config.ts                     # TailwindCSS 설정
├── tsconfig.json                          # TypeScript 설정
├── package.json                           # 의존성 관리
└── README.md                              # 프로젝트 소개
```

---

## 11. 사용자 워크플로우

### 전형적인 사용자 여정

#### 1단계: 회원가입/로그인
- OAuth 인증 (Google/Kakao/Naver)
- 프로필 완성 (이름, 학교, 학년 등)

#### 2단계: 시간관리 세션 생성
- 세션명, 설명 입력
- 시작일/종료일 설정 (세션 기간)
- 완료할 섹션 선택 (건너뛸 섹션 설정 가능)

#### 3단계: 섹션 1 - 학습 현황
- 과목 추가 (교재, 출판사, 목적 등)
- 학교 시간표 입력 (월-금, 교시별 과목)
- 자동 저장 (1초 debounce)
- 완료 버튼 클릭 → 검증 → 다음 섹션 활성화

#### 4단계: 섹션 2 - 프로젝트 계획 수립
- 프로젝트명, 전략 입력
- 프로젝트 목표 설정
- 학습 계획 작성 (목표와 연결)
- 그 밖의 계획 (날짜 범위 선택)
- 완료 버튼 클릭 → 통합 검증

#### 5단계: 섹션 3 - 고정 시간표
- 시간표명, 기간 설정
- 캘린더에서 고정 시간 입력 (수업, 학원, 식사, 수면)
- 일괄 입력 모달로 반복 시간대 등록
- 순공시간 자동 계산
- 주간 통계 확인

#### 6단계: 섹션 4 - 자기 관찰
- 관찰 기간 설정
- "고정 시간표에서 가져오기" 클릭 → 자동 입력
- 활동별 만족도, 방해 요인, 전환 방법 기록
- 일별 통계 확인

#### 7단계: 섹션 5 - 전략과목 선정
- 학년, 학기, 시험 유형 설정
- 전략과목 선택
- 전략과목 계획 작성 (우선순위, 목표 점수)
- 예상 시험 범위 입력

#### 8단계: 섹션 6 - 학습 로드맵
- 세션 목표 설정
- 일별 과목 학습 계획 (MultiDateSelector로 학습 날짜 선택)
- 세션 기간 강조 (노란색 배경)
- 순공시간 통합 (고정 시간표에서 가져옴)
- 그 밖의 계획 (집중할 것, 포기할 것)

#### 9단계: 섹션 7 - 월별 계획
- 학습 로드맵에서 복사 (일별 과목 학습 → 월별 이벤트)
- 월별 캘린더에서 과목별 일정 조정 (Drag & Drop)
- 주간 계획 생성 (월별 계획에서 복사)
- 일별 계획 생성 (주간 계획에서 복사)
- 진행률 추적, 공부 이야기 작성

#### 10단계: 인쇄/내보내기
- PDF 생성
- 월별/주별 뷰 인쇄

---

## 12. 최근 변경사항

**기준**: Git 커밋 로그 (최근 5개)

### b3be5fb, 7170e03: 학습자 공부 현황 디자인 완료
- StudyStatusTable 반응형 디자인 최종 마무리
- 모바일 카드 뷰 개선
- 테이블 스타일 표준화

### a0b5f0f: 학습 로드맵 완료
- 날짜 선택 UI/UX 개선
- 세션 기간 강조 기능 추가
- MultiDateSelector 통합

### cf6426f: 전략과목 선정 개선
- 학습 계획에서 가져오기 기능
- 검증 로직 강화
- UI 피드백 개선

### 7d83f3b, 4213354: 고정 시간표 완료
- TimeSlotCalendar 구현
- BatchTimeSlotModal 추가
- 주간 통계 테이블
- 순공시간 자동 계산

### c13e7be, ee6e7f2, 14a33eb: 디자인 시스템 정립
- 색상 팔레트 표준화
- 버튼 사용 규칙 명확화
- 컴포넌트 스타일 가이드라인
- CLAUDE.md 문서화

---

## 요약

**MindStory Courseware**는 학습자가 시간을 체계적으로 관리하고 학습 계획을 수립하여 학업 성과를 극대화할 수 있도록 지원하는 **종합 학습 관리 플랫폼**입니다.

### 주요 수치

- **59개** API 엔드포인트
- **18개** 데이터베이스 모델
- **43개** UI 컴포넌트 (shadcn/ui)
- **21개** 시간관리 전용 컴포넌트
- **7개** 주요 섹션 (시간관리 워크플로우)

### 핵심 기술적 특징

1. **Auto-save 시스템** (1초 debounce)
2. **클라이언트 UUID 생성** (서버 요청 50% 감소)
3. **Upsert DB 패턴** (동시성 100% 안전)
4. **실시간 동기화** (TimeSlotSyncContext)
5. **반응형 디자인** (Desktop + Mobile)
6. **세션 기간 강조** (날짜 컴포넌트)
7. **Debounced Input** (입력 렉 방지)
8. **ValidationModal** (사용자 친화적 에러 표시)
9. **Drag & Drop** (순서 변경)
10. **AI 통합** (로드맵/계획 생성)

### 디자인 원칙

- **Primary (민트 그린)**: 추가/생성 액션
- **Secondary (레드)**: 저장/확인/완료/삭제 액션
- **Outline**: 취소/닫기
- **Ghost**: 네비게이션/보조 기능

### 사용 기술

- **Frontend**: Next.js 15, React 19, TypeScript, TailwindCSS
- **Backend**: Next.js API Routes, Prisma, PostgreSQL
- **Auth**: OAuth 2.0 (Google, Kakao, Naver), JWT
- **UI**: shadcn/ui (Radix UI), FullCalendar
- **Validation**: Zod
- **Date Handling**: date-fns, dayjs
- **Drag & Drop**: @dnd-kit

---

**문서 버전**: 1.0.0
**최종 업데이트**: 2025-11-17
**작성자**: Claude Code
**참고 문서**: CLAUDE.md, DATABASE_STRUCTURE.md, DESIGN_SYSTEM_ANALYSIS.md
