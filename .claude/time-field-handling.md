# PostgreSQL Integer 시간 필드 처리 가이드

## 개요

이 문서는 PostgreSQL의 `Integer` 타입으로 시간(분 단위)을 저장하는 방법을 설명합니다.

## 데이터 저장 방식

모든 시간 필드는 **자정(00:00)부터의 경과 분**을 Integer로 저장합니다:
- `00:00` → `0`
- `01:30` → `90`
- `23:59` → `1439`

## 스키마 정의

```prisma
model StudyPlan {
  expectedHours Int? @map("expected_hours")
}

model StudySubject {
  weeklyHours Int? @map("weekly_hours")
}

model SelfObservationRecord {
  startTime Int @map("start_time")
  endTime   Int @map("end_time")
}

model DailySubjectStudy {
  studyStartTime Int? @map("study_start_time")
  studyEndTime   Int? @map("study_end_time")
}
```

## 장점

### 1. 타임존 문제 없음
Integer는 순수한 숫자이므로 타임존 변환 문제가 발생하지 않습니다:
- 한국에서 "1시간 30분" 입력 → `90`
- 미국에서 "1시간 30분" 입력 → `90`
- 어디서든 동일한 값 저장 ✅

### 2. 간단한 처리
Date 객체의 복잡한 타임존 변환 없이 직접 계산:
```typescript
// 간단!
const minutes = date.getHours() * 60 + date.getMinutes();
```

### 3. 데이터베이스 효율성
Integer 타입은 Time/DateTime보다 저장 공간이 적고 인덱싱이 빠릅니다.

## 처리 방법

### 1. UI → 상태 (분으로 변환)

#### 방법 A: HoursTimePicker (기간/시간량 입력용)

```typescript
import HoursTimePicker from '@/components/ui/hours-time-picker';

<HoursTimePicker
  date={parseMinutesToDate(plan.expectedHours)}
  setDate={(newDate) => onUpdate(plan.id, {
    expectedHours: newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null
  })}
/>
```

**동작:**
1. 사용자가 time-picker에서 "1시간 30분" 선택
2. `newDate.getHours()` → `1`
3. `newDate.getMinutes()` → `30`
4. `1 * 60 + 30 = 90`
5. 상태에 `90` 저장

#### 방법 B: SimpleTimeSelector (시작~종료 시간 입력용)

```typescript
import SimpleTimeSelector from '@/components/ui/simple-time-selector';

<SimpleTimeSelector
  startTime={row.studyStartTime ?? null}
  endTime={row.studyEndTime ?? null}
  onStartTimeChange={(time) => {
    updateRow(row.id, { studyStartTime: time });
  }}
  onEndTimeChange={(time) => {
    updateRow(row.id, { studyEndTime: time });
  }}
/>
```

**동작:**
1. 사용자가 시작 시간 "09:00" 선택
2. 내부적으로 `9 * 60 + 0 = 540` 계산
3. `onStartTimeChange(540)` 호출
4. 상태에 `540` 저장

### 2. 상태 → UI (표시)

#### 방법 A: parseMinutesToDate (기간/시간량 표시)

```typescript
import { parseMinutesToDate } from '@/lib/time-utils';

// DB에서 받은 분 값을 Date로 변환
const time = parseMinutesToDate(plan.expectedHours); // 90 → Date(01:30)

// 표시
{time ? `${time.getHours()}시간 ${time.getMinutes()}분` : '-'}
```

**`parseMinutesToDate` 구현:**
```typescript
export function parseMinutesToDate(
  minutes: number | null | undefined
): Date | undefined {
  if (minutes === null || minutes === undefined) return undefined;

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  const today = new Date();
  today.setHours(hours, mins, 0, 0);

  return today;
}
```

#### 방법 B: formatMinutesToTimeString (시각 표시)

```typescript
import { formatMinutesToTimeString } from '@/lib/time-utils';

// 읽기 전용 뷰에서 표시
{row.startTime !== null && row.endTime !== null
  ? `${formatMinutesToTimeString(row.startTime)} ~ ${formatMinutesToTimeString(row.endTime)}`
  : '-'}
```

**`formatMinutesToTimeString` 구현:**
```typescript
export function formatMinutesToTimeString(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined) return '';

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}
```

**예시:**
- `540` → `"09:00"`
- `870` → `"14:30"`
- `1439` → `"23:59"`

### 3. API에서 처리

**클라이언트가 이미 분(number)으로 변환하여 전송하므로, 서버는 그대로 저장합니다:**

```typescript
// src/app/api/time-management/study-plans/batch/route.ts

export const POST = createBatchApiHandler({
  modelName: 'studyPlan',

  mapCreateFields: (data, userId, sessionId, relationData) => ({
    projectPlanId: relationData.id,
    subject: data.subject.trim(),
    // ✅ 클라이언트가 이미 분(number)으로 변환했으므로 그대로 저장
    expectedHours: data.expectedHours,
    confirmed: data.confirmed || false
  }),

  mapUpdateFields: (data) => ({
    subject: data.subject?.trim?.() || data.subject,
    // ✅ update에서도 동일
    expectedHours: data.expectedHours,
    confirmed: data.confirmed
  })
});
```

## 적용된 파일

### 프론트엔드 컴포넌트

#### HoursTimePicker 사용 (기간/시간량 입력)

1. `src/components/project-planning/StudyPlanTable.tsx`
   ```typescript
   setDate={(newDate) => onUpdate(plan.id, {
     expectedHours: newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null
   })}
   ```

2. `src/components/time-management/StudyStatusTable.tsx`
   ```typescript
   setDate={(newDate) => handleEditChange(item.id, 'weeklyHours',
     newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null
   )}
   ```

3. `src/components/time-management/sections/FixedScheduleSection.tsx`
   ```typescript
   const duration = date ? (date.getHours() * 60 + date.getMinutes()) : 0;
   ```

#### SimpleTimeSelector 사용 (시작~종료 시간 입력)

4. `src/components/self-observation/SelfObservationTable.tsx`
   ```typescript
   <SimpleTimeSelector
     startTime={row.startTime}
     endTime={row.endTime}
     onStartTimeChange={(time) => handleCellUpdate(row.id, 'startTime', time)}
     onEndTimeChange={(time) => handleCellUpdate(row.id, 'endTime', time)}
   />

   // 읽기 전용 뷰에서 표시
   {row.startTime !== null && row.endTime !== null
     ? `${formatMinutesToTimeString(row.startTime)} ~ ${formatMinutesToTimeString(row.endTime)}`
     : '-'}
   ```

5. `src/components/time-management/sections/EmbeddedLearningRoadmap.tsx`
   ```typescript
   <SimpleTimeSelector
     startTime={row.studyStartTime ?? null}
     endTime={row.studyEndTime ?? null}
     onStartTimeChange={(time) => {
       subjectStudiesHandler.updateItem(row.id, { studyStartTime: time });
     }}
     onEndTimeChange={(time) => {
       subjectStudiesHandler.updateItem(row.id, { studyEndTime: time });
     }}
   />
   ```

6. `src/components/self-observation/components/DailyStudyDetailModal.tsx`
   ```typescript
   // 상태 타입
   interface SubjectContentForm {
     startTime: number | null;
     endTime: number | null;
     // ... 기타 필드
   }

   // 컴포넌트에서 사용
   <SimpleTimeSelector
     startTime={subject.startTime}
     endTime={subject.endTime}
     onStartTimeChange={(time) =>
       handleUpdateSubject(subject.tempId, 'startTime', time)
     }
     onEndTimeChange={(time) =>
       handleUpdateSubject(subject.tempId, 'endTime', time)
     }
   />

   // 저장 시
   subjectContents: subjectContents.map((sc, index) => ({
     // ...
     startTime: sc.startTime,  // number | null 그대로 전송
     endTime: sc.endTime,
   }))
   ```

### API 라우트

모든 API는 클라이언트로부터 이미 변환된 number를 받아 그대로 저장합니다.

1. `src/app/api/time-management/study-plans/batch/route.ts`
   ```typescript
   mapCreateFields: (data, userId, sessionId, relationData) => ({
     expectedHours: data.expectedHours,  // number | null 그대로 저장
   })
   ```

2. `src/app/api/time-management/study-subjects/batch/route.ts`
   ```typescript
   mapCreateFields: (data, userId, sessionId) => ({
     weeklyHours: data.weeklyHours,  // number | null 그대로 저장
   })
   ```

3. `src/app/api/time-management/self-observations/route.ts`
   ```typescript
   // POST
   startTime: createData.startTime,  // number 그대로 저장
   endTime: createData.endTime,
   ```

4. `src/app/api/time-management/learning-roadmap/daily-subject-studies/batch/route.ts`
   ```typescript
   mapCreateFields: (data, userId, sessionId) => ({
     studyStartTime: data.studyStartTime,  // number | null 그대로 저장
     studyEndTime: data.studyEndTime,
   })
   ```

5. `src/app/api/time-management/monthly-plans/route.ts` & `[id]/route.ts`
   ```typescript
   // POST - subjectContents 생성
   startTime: content.startTime,  // number | null 그대로 저장
   endTime: content.endTime,

   // PUT - subjectContents 업데이트
   startTime: content.startTime,
   endTime: content.endTime,
   ```

### 유틸리티

`src/lib/time-utils.ts`:
- `parseMinutesToDate()` - 분 → Date 변환 (HoursTimePicker 입력용)
- `formatMinutesToTimeString()` - 분 → "HH:MM" 변환 (읽기 전용 표시용)

### UI 컴포넌트

1. `src/components/ui/hours-time-picker.tsx`
   - 용도: 기간/시간량 입력 (예: "1시간 30분")
   - Props: `date: Date | undefined`, `setDate: (date: Date | undefined) => void`
   - 예시: 예상 학습 시간, 주간 학습 시간

2. `src/components/ui/simple-time-selector.tsx`
   - 용도: 시작~종료 시간 범위 입력
   - Props: `startTime: number | null`, `endTime: number | null`, `onStartTimeChange`, `onEndTimeChange`
   - 특징: **내부적으로 number ↔ Date 변환 처리**하므로 사용자는 number만 다루면 됨
   - 예시: 학습 시작/종료 시간, 활동 시간대

## 통합 아키텍처 요약

전체 시간 관리 기능에서 **일관된 패턴**을 사용합니다:

### 데이터 흐름

```
UI 입력 (Date)
  → 클라이언트 상태 (number | null)
    → API 전송 (number | null)
      → DB 저장 (Integer)
        → API 응답 (number | null)
          → 클라이언트 상태 (number | null)
            → UI 표시 (Date 또는 "HH:MM")
```

### 핵심 원칙

1. **상태는 항상 number | null**
   - 문자열("HH:MM") 사용 금지
   - Date 객체로 직접 저장 금지

2. **API는 변환 없이 그대로 저장**
   - 클라이언트에서 이미 분(number)으로 변환
   - 서버는 검증만 하고 그대로 저장

3. **UI 컴포넌트 선택**
   - 기간/시간량 → `HoursTimePicker` 사용
   - 시작~종료 시간 → `SimpleTimeSelector` 사용

4. **타임존 독립성**
   - Integer는 순수 숫자이므로 타임존 영향 없음
   - 전 세계 어디서든 동일한 값 저장

### 적용 범위

✅ **완전히 통일된 기능:**
- 프로젝트 계획 수립 (학습 계획, 학습 과목)
- 고정 시간 관리
- 자기 관찰 분석
- 학습 로드맵 (과목별 학습)
- 월간 계획 수립 (일일 학습 계획의 과목별 내용)

## 패턴 비교

### ✅ 권장 (간단한 방식)
```typescript
// UI → 상태 (HoursTimePicker)
expectedHours: newDate ? (newDate.getHours() * 60 + newDate.getMinutes()) : null

// UI → 상태 (SimpleTimeSelector)
onStartTimeChange={(time) => updateRow({ startTime: time })}

// 상태 → UI (HoursTimePicker)
date={parseMinutesToDate(plan.expectedHours)}

// 상태 → UI (SimpleTimeSelector)
startTime={row.startTime ?? null}

// 상태 → 표시
{formatMinutesToTimeString(row.startTime)}
```

### ❌ 비권장 (복잡한 방식)
```typescript
// 이중 변환 - 사용 금지
expectedHours: convertToMinutes(formatTimeForApi(newDate))

// 문자열 상태 - 사용 금지
startTime: string  // ❌ number | null 사용할 것

// 서버에서 변환 - 사용 금지
startTime: convertToMinutes(data.startTime)  // ❌ 클라이언트에서 이미 변환됨
```

## 테스트 방법

1. **입력**: Time-picker에서 "1시간 30분" 선택
2. **저장**: API 호출하여 DB 저장
3. **확인**: PostgreSQL에서 `90`으로 저장되었는지 확인

```sql
SELECT id, expected_hours FROM study_plans;

-- 예상 결과:
-- id | expected_hours
-- ---|---------------
--  1 | 90
```

4. **표시**: 페이지 새로고침 후 "1시간 30분"으로 표시되는지 확인

## 마이그레이션 이력

- **2025-10-09**: Time → Integer 마이그레이션 완료
  - 모든 시간 필드를 Integer로 변경
  - 간단한 분 변환 로직으로 통일
  - 타임존 문제 완전 해결
