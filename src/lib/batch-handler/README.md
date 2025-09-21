# Generic Batch Handler

범용 배치 처리 핸들러로, CRUD 작업을 한 번에 처리할 수 있는 Next.js API 핸들러를 생성합니다.

## 주요 특징

- **데코레이터 패턴**: 설정 객체만으로 완전한 배치 API 생성
- **타입 안전성**: TypeScript 제네릭을 통한 완전한 타입 지원
- **재사용성**: 공통 로직을 재사용하여 코드 중복 제거
- **확장성**: 검증, 변환, 에러 처리 등 커스터마이징 가능

## 기본 사용법

### 1. 모델별 배치 핸들러 생성

```typescript
// route.ts
import { verifyTokenFromRequest } from '@/lib/auth';
import { createBatchHandler, createStudySubjectBatchConfig } from '@/lib/batch-handler';

export const POST = createBatchHandler(
  createStudySubjectBatchConfig(),
  verifyTokenFromRequest
);
```

**결과**: 258줄의 코드가 3줄로 단순화!

### 2. 커스텀 배치 설정 생성

```typescript
import { createBatchConfig, BatchConfig } from '@/lib/batch-handler';

const myBatchConfig: BatchConfig<MyModel, MyCreateData, MyUpdateData> = createBatchConfig({
  modelName: 'MyModel',

  operations: {
    create: async (tx, data, userId, sessionId) => {
      return await tx.myModel.create({
        data: { ...data, userId, sessionId }
      });
    },

    update: async (tx, id, data, userId) => {
      return await tx.myModel.update({
        where: { id, userId },
        data
      });
    },

    delete: async (tx, ids, userId) => {
      return await tx.myModel.deleteMany({
        where: { id: { in: ids }, userId }
      });
    }
  },

  validators: {
    create: (data, index) => {
      if (!data.name || data.name.trim() === '') {
        return { isValid: false, error: '이름은 필수입니다.' };
      }
      return { isValid: true };
    },

    update: (data, id) => {
      if (data.name !== undefined && data.name.trim() === '') {
        return { isValid: false, error: '이름은 빈 문자열일 수 없습니다.' };
      }
      return { isValid: true };
    }
  },

  transformers: {
    create: (rawData) => ({
      name: normalizeString(rawData.name),
      value: normalizeNumber(rawData.value, 0)
    }),

    update: (rawData) => {
      const transformed: Partial<MyUpdateData> = {};
      if (rawData.name !== undefined) {
        transformed.name = normalizeString(rawData.name);
      }
      if (rawData.value !== undefined) {
        transformed.value = normalizeNumber(rawData.value);
      }
      return transformed;
    }
  }
});
```

## API 요청/응답 형식

### 요청 형식

```typescript
POST /api/my-model/batch
{
  "sessionId": "optional-session-id",
  "operations": {
    "create": [
      { "name": "새 항목", "value": 100 }
    ],
    "update": [
      { "id": "item-1", "data": { "name": "수정된 이름" } }
    ],
    "delete": ["item-2", "item-3"]
  }
}
```

### 응답 형식

```typescript
{
  "success": true,
  "results": {
    "created": [/* 생성된 객체들 */],
    "updated": [/* 수정된 객체들 */],
    "deleted": ["삭제된-id-1", "삭제된-id-2"],
    "errors": [
      {
        "operation": "create",
        "index": 0,
        "error": "검증 실패 메시지"
      }
    ]
  }
}
```

## 프리셋 설정

이미 구현된 모델들을 위한 프리셋 설정들:

### StudySubject 배치 설정

```typescript
import { createStudySubjectBatchConfig } from '@/lib/batch-handler';

const config = createStudySubjectBatchConfig();
// 자동으로 우선순위, 주간시간, 날짜 범위 등의 검증 포함
```

### TimeSlot 배치 설정

```typescript
import { createTimeSlotBatchConfig } from '@/lib/batch-handler';

const config = createTimeSlotBatchConfig();
// 자동으로 시간 형식, 요일, 활동명 등의 검증 포함
```

## 검증 함수

공통 검증 함수들을 제공합니다:

```typescript
import {
  validateTimeSlot,
  validateDay,
  validateWeeklyHours,
  validatePriority,
  validateRequiredString,
  validateDate,
  validateDateRange,
  combineValidators,
  conditionalValidation
} from '@/lib/batch-handler';

// 복합 검증 예제
const validation = combineValidators(
  () => validateRequiredString(data.name, '이름'),
  () => validateWeeklyHours(data.hours),
  () => conditionalValidation(
    data.startDate && data.endDate,
    () => validateDateRange(data.startDate, data.endDate)
  )
);
```

## 데이터 변환 함수

공통 변환 함수들을 제공합니다:

```typescript
import {
  normalizeString,
  normalizeNumber,
  normalizeBoolean,
  normalizeDate,
  normalizeEnum,
  removeUndefinedFields
} from '@/lib/batch-handler';

// 변환 예제
const transformer = (rawData: any) => ({
  name: normalizeString(rawData.name),
  count: normalizeNumber(rawData.count, 0),
  isActive: normalizeBoolean(rawData.isActive, false),
  priority: normalizeEnum(rawData.priority, ['높음', '보통', '낮음'], '보통'),
  date: normalizeDate(rawData.date)
});
```

## 에러 처리

### 개별 작업 에러

개별 작업이 실패해도 전체 트랜잭션은 계속 진행됩니다. 실패한 작업은 `errors` 배열에 기록됩니다.

### 전체 트랜잭션 에러

심각한 에러 발생시 전체 트랜잭션이 롤백되고 500 응답을 반환합니다.

## 보안

- **사용자 권한 확인**: 모든 CRUD 작업에서 `userId` 기반 권한 확인
- **SQL 인젝션 방지**: Prisma ORM 사용으로 자동 방지
- **인증 필수**: 모든 요청에 대해 인증 확인

## 성능 최적화

- **벌크 삭제**: 삭제 작업시 `deleteMany` 사용
- **트랜잭션**: 모든 작업이 하나의 트랜잭션 내에서 실행
- **배치 처리**: 여러 작업을 한 번의 요청으로 처리

## 디버깅

개발 환경에서 자동으로 디버그 로깅이 활성화됩니다:

```typescript
const config = createBatchConfig({
  // ...
  options: {
    enableDebugLogging: true // 강제로 활성화
  }
});
```

## 기존 코드와의 비교

### Before (258줄)
```typescript
export async function POST(request: NextRequest) {
  // 인증 확인 (10줄)
  // 요청 파싱 (5줄)
  // 트랜잭션 시작 (200줄)
    // DELETE 처리 (30줄)
    // CREATE 처리 (80줄)
    // UPDATE 처리 (90줄)
  // 응답 반환 (10줄)
  // 에러 처리 (20줄)
}
```

### After (3줄)
```typescript
export const POST = createBatchHandler(
  createStudySubjectBatchConfig(),
  verifyTokenFromRequest
);
```

## 확장 가능성

새로운 모델을 위한 배치 핸들러를 쉽게 추가할 수 있습니다:

1. 모델별 타입 정의
2. 배치 설정 생성
3. 프리셋 함수 추가
4. 3줄 코드로 API 완성

이 패턴을 통해 일관성 있고 유지보수가 쉬운 배치 API를 구축할 수 있습니다.