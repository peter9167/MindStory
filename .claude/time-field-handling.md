# PostgreSQL Time 필드 처리 가이드

## 개요

이 문서는 PostgreSQL의 `Time` 타입 필드를 Next.js/Prisma 프로젝트에서 올바르게 처리하는 방법을 설명합니다.

## 문제 상황

### 타임존 변환 문제

PostgreSQL의 `Time` 타입(`@db.Time`)은 시간 정보만 저장하는 데이터 타입입니다. 그러나 JavaScript의 `Date` 객체를 그대로 저장하면 UTC 타임존으로 자동 변환되어 의도하지 않은 값이 저장됩니다.

**예시:**
```typescript
// 프론트엔드에서 "1시간"을 입력
const input = new Date("2025-10-08T01:00:00+09:00"); // KST (한국 시간)

// 이를 그대로 DB에 저장하면
// UTC로 변환: 01:00 - 9시간 = -08:00 → 전날 16:00
// 결과: DB에 "16:00:00"로 저장됨 ❌
```

### 스키마 정의

다음 필드들이 `@db.Time` 타입을 사용합니다:

```prisma
// prisma/schema.prisma

model StudyPlan {
  expectedHours DateTime? @map("expected_hours") @db.Time
}

model StudySubject {
  weeklyHours DateTime? @map("weekly_hours") @db.Time
}

model SelfObservationRecord {
  startTime DateTime @map("start_time") @db.Time
  endTime   DateTime @map("end_time") @db.Time
}

model DailySubjectStudy {
  studyStartTime DateTime? @map("study_start_time") @db.Time
  studyEndTime   DateTime? @map("study_end_time") @db.Time
}

model SubjectContent {
  startTime DateTime? @map("start_time") @db.Time
  endTime   DateTime? @map("end_time") @db.Time
}
```

## 해결 방법

Time 필드 처리는 두 가지 방향이 있습니다:
1. **DB에 저장**: `convertToTimeType()` - 로컬 시간을 UTC Time으로 변환
2. **DB에서 읽기**: `parseTimeType()` - UTC Time을 로컬 시간으로 변환

### 1. DB에 저장 - convertToTimeType()

`src/lib/time-utils.ts`에 정의된 `convertToTimeType()` 함수를 사용합니다.

```typescript
import { convertToTimeType } from '@/lib/time-utils';

// ISO 문자열을 Time 타입으로 변환
const timeValue = convertToTimeType("2025-10-08T01:00:00.000Z");
// → DB에 "01:00:00"로 저장됨 ✅
```

### 2. 동작 원리

`convertToTimeType()` 함수는 다음과 같이 동작합니다:

1. **로컬 시간 추출**: 입력된 Date/문자열에서 로컬 타임존의 시간 값을 추출
2. **UTC 기준 Time 생성**: 1970-01-01을 기준으로 UTC 시간 생성
3. **반환**: PostgreSQL Time 타입에 저장할 Date 객체 반환

```typescript
// 구현 예시
export function convertToTimeType(
  dateString: string | Date | null | undefined
): Date | null {
  if (!dateString) return null;

  const parsed = dayjs(dateString);

  // 로컬 시간 값 추출
  const hours = parsed.hour();     // 1
  const minutes = parsed.minute(); // 0
  const seconds = parsed.second(); // 0

  // UTC 기준 1970-01-01 01:00:00로 변환
  return dayjs.utc(`1970-01-01 01:00:00`).toDate();
}
```

### 3. DB에서 읽기 - parseTimeType()

DB에서 Time 값을 읽어서 프론트엔드에 표시할 때 `parseTimeType()` 함수를 사용합니다.

#### 문제 상황

```typescript
// API에서 받은 데이터: "1970-01-01T01:00:00.000Z" (UTC)
const plan = { expectedHours: "1970-01-01T01:00:00.000Z" };

// ❌ 잘못된 방법 - 로컬 타임존으로 변환되어 10시로 표시됨
<HoursTimePicker
  date={new Date(plan.expectedHours)}  // getHours() → 10 (1 + 9)
/>

// ✅ 올바른 방법 - UTC 시간만 추출하여 로컬 Date로 변환
<HoursTimePicker
  date={parseTimeType(plan.expectedHours)}  // getHours() → 1
/>
```

#### 동작 원리

`parseTimeType()` 함수는 다음과 같이 동작합니다:

1. **UTC 시간 추출**: DB Time 값에서 UTC 기준 시/분/초 추출
2. **로컬 Date 생성**: 오늘 날짜의 로컬 시간으로 Date 객체 생성
3. **반환**: time-picker와 표시에 사용할 Date 객체 반환

```typescript
export function parseTimeType(
  timeValue: string | Date | null | undefined
): Date | undefined {
  if (!timeValue) return undefined;

  // UTC 시간에서 HH:mm:ss 추출
  const utcDate = new Date(timeValue);
  const hours = utcDate.getUTCHours();    // 1
  const minutes = utcDate.getUTCMinutes(); // 0
  const seconds = utcDate.getUTCSeconds(); // 0

  // 오늘 날짜의 로컬 시간으로 Date 생성
  const today = new Date();
  today.setHours(hours, minutes, seconds, 0);

  return today; // getHours() → 1 ✅
}
```

### 4. 프론트엔드 컴포넌트에서 사용

Time 필드를 표시하거나 입력받을 때 `parseTimeType()`을 사용합니다.

```typescript
import { parseTimeType } from '@/lib/time-utils';

// Time picker에서 사용
<HoursTimePicker
  date={parseTimeType(plan.expectedHours)}
  setDate={(newDate) => onUpdate({ expectedHours: newDate })}
/>

// 텍스트로 표시
{plan.expectedHours
  ? (() => {
      const time = parseTimeType(plan.expectedHours);
      return time ? `${time.getHours()}시간 ${time.getMinutes()}분` : '-';
    })()
  : '-'}
```

### 5. API 라우트에서 사용

모든 API 라우트에서 Time 필드 저장 시 `convertToTimeType()`을 사용해야 합니다.

#### 예시 1: Batch API Handler

```typescript
// src/app/api/time-management/study-plans/batch/route.ts

import { createBatchApiHandler } from '@/lib/batch-api-handler';
import { convertToTimeType } from '@/lib/time-utils';

export const POST = createBatchApiHandler({
  modelName: 'studyPlan',

  mapCreateFields: (data, userId, sessionId, relationData) => ({
    projectPlanId: relationData.id,
    subject: data.subject.trim(),
    // ✅ Time 필드는 반드시 convertToTimeType() 사용
    expectedHours: convertToTimeType(data.expectedHours),
    confirmed: data.confirmed || false
  }),

  mapUpdateFields: (data) => ({
    ...data,
    subject: data.subject?.trim?.() || data.subject,
    // ✅ update에서도 동일하게 적용
    expectedHours: data.expectedHours !== undefined
      ? convertToTimeType(data.expectedHours)
      : undefined,
  })
});
```

#### 예시 2: 일반 API 라우트

```typescript
// src/app/api/time-management/self-observations/route.ts

import { convertToTimeType } from '@/lib/time-utils';

export async function POST(request: NextRequest) {
  const body = await request.json();

  const created = await prisma.selfObservationRecord.create({
    data: {
      activity: body.activity,
      // ✅ Time 필드 변환
      startTime: convertToTimeType(body.startTime),
      endTime: convertToTimeType(body.endTime),
      satisfactionLevel: body.satisfactionLevel,
    }
  });
}
```

## 적용된 파일 목록

### API 라우트 (DB 저장 - convertToTimeType)
1. `src/app/api/time-management/study-plans/batch/route.ts` - `expectedHours`
2. `src/app/api/time-management/study-subjects/batch/route.ts` - `weeklyHours`
3. `src/app/api/time-management/self-observations/route.ts` - `startTime`, `endTime`
4. `src/app/api/time-management/learning-roadmap/daily-subject-studies/batch/route.ts` - `studyStartTime`, `studyEndTime`
5. `src/app/api/time-management/monthly-plans/route.ts` - `startTime`, `endTime`
6. `src/app/api/time-management/monthly-plans/[id]/route.ts` - `startTime`, `endTime`

### 프론트엔드 컴포넌트 (DB 읽기 - parseTimeType)
1. `src/components/project-planning/StudyPlanTable.tsx` - `expectedHours` 표시/입력
2. `src/components/time-management/StudyStatusTable.tsx` - `weeklyHours` 표시/입력

### 유틸리티
- `src/lib/time-utils.ts` - Time 변환 유틸 함수 (`convertToTimeType`, `parseTimeType`)

## dayjs 설정

프로젝트는 `dayjs`를 사용하며, 타임존 플러그인이 활성화되어 있습니다.

```typescript
// src/utils/dayjs.ts

import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";
import utc from "dayjs/plugin/utc";

dayjs.extend(utc);
dayjs.extend(timezone);

dayjs.tz.setDefault("Asia/Seoul"); // 기본 타임존: 한국

export default dayjs;
```

## 주의사항

### ❌ 잘못된 사용

```typescript
// Date 생성자를 직접 사용하면 타임존 문제 발생
expectedHours: new Date(data.expectedHours)  // ❌

// 또는 변환 없이 그대로 전달
expectedHours: data.expectedHours  // ❌
```

### ✅ 올바른 사용

```typescript
// convertToTimeType() 함수 사용
expectedHours: convertToTimeType(data.expectedHours)  // ✅
```

## 테스트 방법

1. **프론트엔드에서 시간 입력**: 예) 1시간 30분
2. **DB 확인**: PostgreSQL에서 `expected_hours` 컬럼 확인
3. **검증**: `01:30:00`로 정확히 저장되었는지 확인

```sql
-- PostgreSQL에서 확인
SELECT id, expected_hours FROM study_plans;

-- 예상 결과
-- id | expected_hours
-- ---|---------------
--  1 | 01:30:00
```

## 마이그레이션 가이드

기존 코드를 수정할 때:

1. `@db.Time` 필드를 찾습니다
2. 해당 필드를 처리하는 모든 코드를 찾습니다
3. `import { convertToTimeType } from '@/lib/time-utils'` 추가
4. `new Date()` 또는 직접 할당을 `convertToTimeType()`으로 변경
5. 테스트하여 정확히 저장되는지 확인

## 관련 문서

- [Prisma Time Type Documentation](https://www.prisma.io/docs/reference/api-reference/prisma-schema-reference#time)
- [PostgreSQL Time Type](https://www.postgresql.org/docs/current/datatype-datetime.html)
- [dayjs Documentation](https://day.js.org/)

## 문제 해결

### Q: DB에 여전히 잘못된 시간이 저장됩니다

**A:** 다음을 확인하세요:
1. Prisma 클라이언트를 재생성했는지: `npx prisma generate`
2. 서버를 재시작했는지
3. `convertToTimeType()`을 사용하고 있는지

### Q: null 값을 저장하고 싶습니다

**A:** `convertToTimeType()`은 null을 올바르게 처리합니다:

```typescript
convertToTimeType(null)      // → null
convertToTimeType(undefined) // → null
convertToTimeType("")        // → null
```

### Q: 프론트엔드에서는 어떻게 처리하나요?

**A:** 프론트엔드는 두 가지 경우로 나뉩니다:

1. **DB에 저장할 때**: Date 객체나 ISO 문자열을 서버로 전송
   ```typescript
   const data = {
     expectedHours: new Date("2025-10-08T01:00:00Z")
   };
   // 서버에서 convertToTimeType()으로 자동 변환
   ```

2. **DB에서 읽어서 표시할 때**: `parseTimeType()`으로 변환
   ```typescript
   import { parseTimeType } from '@/lib/time-utils';

   // time-picker에 전달
   <HoursTimePicker date={parseTimeType(plan.expectedHours)} />

   // 텍스트로 표시
   const time = parseTimeType(plan.expectedHours);
   const display = `${time.getHours()}시간 ${time.getMinutes()}분`;
   ```

### Q: time-picker에서 10시로 표시되는 이유는?

**A:** DB Time 값을 `new Date()`로 직접 파싱하면 로컬 타임존으로 변환됩니다:

```typescript
// ❌ 잘못된 방법
const date = new Date("1970-01-01T01:00:00.000Z");
date.getHours(); // 10 (1 + 9시간)

// ✅ 올바른 방법
const date = parseTimeType("1970-01-01T01:00:00.000Z");
date.getHours(); // 1
```

## 업데이트 이력

- **2025-10-09**:
  - 초기 문서 작성 및 Time 필드 저장 표준화 적용 (`convertToTimeType`)
  - DB 읽기 타임존 문제 해결 (`parseTimeType`) 추가
  - 프론트엔드 컴포넌트에 `parseTimeType()` 적용
