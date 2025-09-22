# 배치 작업 시스템 사용 설명서

## 개요
이 프로젝트에서는 여러 데이터를 효율적으로 생성/수정/삭제하기 위한 범용 배치 작업 시스템을 구축했습니다. 현재 **개인 학습자의 공부 현황**과 **프로젝트 계획 수립** 섹션에서 완전히 구현되어 있습니다.

## 시스템 구성

### 1. 백엔드: `createBatchApiHandler` 템플릿
- **파일**: `src/lib/batch-api-handler.ts`
- **역할**: 배치 API 엔드포인트를 생성하는 범용 템플릿

### 2. 프론트엔드: `useBatchDataHandler` 훅
- **파일**: `src/hooks/useBatchDataHandler.ts`
- **역할**: 프론트엔드에서 배치 데이터를 관리하는 범용 훅

---

## 백엔드 구현 방법

### `createBatchApiHandler` 사용법

```typescript
// src/app/api/your-endpoint/batch/route.ts
import { createBatchApiHandler } from '@/lib/batch-api-handler';

export const POST = createBatchApiHandler({
  // 필수: Prisma 모델명
  modelName: 'yourModel',

  // 선택: 데이터 검증 함수
  validate: (data, operation) => {
    if (operation === 'create' && !data.requiredField?.trim()) {
      return '필수 필드가 누락되었습니다.';
    }
    return null; // 검증 통과
  },

  // 필수: 생성시 필드 매핑
  mapCreateFields: (data, userId, sessionId, relationData) => ({
    userId,
    sessionId,
    field1: data.field1?.trim() || '',
    field2: data.field2 || false
  }),

  // 선택: 수정시 필드 매핑
  mapUpdateFields: (data) => ({
    ...data,
    field1: data.field1?.trim?.() || data.field1
  }),

  // 선택: 관계 데이터 가져오기 (부모 테이블 확인 등)
  getRelationData: async (authResult, sessionId) => {
    const parentRecord = await prisma.parentModel.findFirst({
      where: { userId: authResult.user.id, sessionId }
    });
    return parentRecord;
  },

  // 선택: 관계 필드명 (부모 테이블과의 관계가 있는 경우)
  relationField: 'parentModel'
});
```

### 설정 옵션 상세

#### 필수 설정
- **`modelName`**: Prisma 모델명 (문자열)
- **`mapCreateFields`**: 생성 데이터 매핑 함수

#### 선택 설정
- **`validate`**: 데이터 검증 함수
- **`mapUpdateFields`**: 수정 데이터 매핑 함수
- **`getRelationData`**: 관계 데이터 조회 함수
- **`relationField`**: 부모 관계 필드명

---

## 프론트엔드 구현 방법

### `useBatchDataHandler` 사용법

```typescript
// 컴포넌트에서 사용
import { useBatchDataHandler } from '@/hooks/useBatchDataHandler';
import { createDefaultItem, validateItems, itemApi } from '@/lib/api/your-api';

const YourComponent = ({ sessionId, isEditMode }) => {
  const handler = useBatchDataHandler({
    // 필수: 배치 API 엔드포인트
    apiEndpoint: '/api/your-endpoint/batch',

    // 필수: 세션 ID
    sessionId,

    // 필수: 기본 아이템 생성 함수
    defaultItem: createDefaultItem,

    // 필수: 모델명 (토스트 메시지용)
    modelName: 'YourModel',

    // 선택: 검증 함수
    validate: validateItems,

    // 필수: 데이터 로드 함수
    loadData: itemApi.getAll
  });

  return (
    <div>
      {/* 데이터 표시 */}
      {handler.data.map(item => (
        <div key={item.id}>
          {/* 아이템 렌더링 */}
        </div>
      ))}

      {/* 조작 버튼들 */}
      <button onClick={handler.addItem}>추가</button>
      <button onClick={handler.saveAll} disabled={handler.isSaving}>
        저장
      </button>
    </div>
  );
};
```

### 훅 제공 기능
- **`data`**: 현재 데이터 배열
- **`isLoading`**: 로딩 상태
- **`isSaving`**: 저장 상태
- **`addItem()`**: 새 아이템 추가
- **`updateItem(id, updates)`**: 아이템 수정
- **`deleteItem(id)`**: 아이템 삭제
- **`saveAll()`**: 모든 변경사항 저장
- **`checkSaveStatus()`**: 저장 상태 확인
- **`reload()`**: 데이터 다시 로드

---

## 완전 구현 예시

### 1. 개인 학습자 공부 현황 (StudySubject)

**백엔드**: `src/app/api/time-management/study-subjects/batch/route.ts`
```typescript
export const POST = createBatchApiHandler({
  modelName: 'studySubject',
  validate: (data, operation) => {
    if (operation === 'create' && !data.subject?.trim()) {
      return '과목명은 필수입니다.';
    }
    return null;
  },
  mapCreateFields: (data, userId, sessionId) => ({
    userId,
    sessionId,
    subject: data.subject.trim(),
    textbook: data.textbook?.trim() || '',
    purpose: data.purpose?.trim() || '',
    priority: data.priority || '보통',
    weeklyHours: data.weeklyHours || 0,
    periodStartDate: data.periodStartDate ? new Date(data.periodStartDate) : null,
    periodEndDate: data.periodEndDate ? new Date(data.periodEndDate) : null,
    progressStatus: data.progressStatus || '현재까지',
    rolePerformance: data.rolePerformance || '스스로'
  }),
  mapUpdateFields: (data) => {
    const updateData: any = { ...data };
    if (data.periodStartDate !== undefined) {
      updateData.periodStartDate = data.periodStartDate ? new Date(data.periodStartDate) : null;
    }
    if (data.periodEndDate !== undefined) {
      updateData.periodEndDate = data.periodEndDate ? new Date(data.periodEndDate) : null;
    }
    return updateData;
  }
});
```

**프론트엔드**: `src/components/time-management/sections/StudyStatusSection.tsx`
```typescript
const studyHandler = useBatchDataHandler({
  apiEndpoint: '/api/time-management/study-subjects/batch',
  sessionId,
  defaultItem: createDefaultStudySubject,
  modelName: 'StudySubject',
  validate: validateStudySubjects,
  loadData: studySubjectApi.getAll
});
```

### 2. 프로젝트 목표 (ProjectGoal)

**백엔드**: `src/app/api/time-management/project-goals/batch/route.ts`
```typescript
export const POST = createBatchApiHandler({
  modelName: 'projectGoal',
  validate: (data, operation) => {
    if (operation === 'create') {
      if (!data.category?.trim() || !data.goal?.trim()) {
        return '카테고리와 목표는 필수입니다.';
      }
    }
    return null;
  },
  getRelationData: async (authResult, sessionId) => {
    const projectPlan = await prisma.projectPlan.findFirst({
      where: { userId: authResult.user.id, sessionId }
    });
    if (!projectPlan) {
      throw new Error('프로젝트 기본 정보를 먼저 생성해주세요.');
    }
    return projectPlan;
  },
  relationField: 'projectPlan',
  mapCreateFields: (data, userId, sessionId, relationData) => ({
    projectPlanId: relationData.id,
    category: data.category.trim(),
    goal: data.goal.trim(),
    confirmed: data.confirmed || false
  }),
  mapUpdateFields: (data) => data
});
```

### 3. 학습 계획 (StudyPlan)

**특징**: ProjectGoal과의 관계 처리 포함
```typescript
export const POST = createBatchApiHandler({
  modelName: 'studyPlan',
  getRelationData: async (authResult, sessionId) => {
    // ProjectPlan 찾기 또는 생성
    let projectPlan = await prisma.projectPlan.findFirst({
      where: { userId: authResult.user.id, sessionId }
    });
    if (!projectPlan) {
      projectPlan = await prisma.projectPlan.create({
        data: { userId: authResult.user.id, sessionId, projectName: '', strategy: '' }
      });
    }
    return projectPlan;
  },
  relationField: 'projectPlan',
  mapCreateFields: (data, userId, sessionId, relationData) => ({
    projectPlanId: relationData.id,
    projectGoalId: data.projectGoalId || null, // 다른 모델과의 관계
    subject: data.subject.trim(),
    learningContent: data.learningContent.trim(),
    targetGoal: data.targetGoal.trim(),
    resources: data.resources.trim(),
    expectedHours: parseInt(data.expectedHours) || 0,
    confirmed: data.confirmed || false
  }),
  mapUpdateFields: (data) => ({
    ...data,
    projectGoalId: data.projectGoalId || null
  })
});
```

---

## 주요 특징

### 1. 자동 배치 처리
- **CREATE**: 새로운 아이템들 일괄 생성
- **UPDATE**: 변경된 아이템들만 선별 업데이트
- **DELETE**: 삭제된 아이템들 일괄 삭제

### 2. 변경 감지
- 원본 데이터와 현재 데이터 비교
- 실제 변경된 필드만 업데이트 요청에 포함

### 3. 에러 처리
- 개별 작업별 에러 수집
- 부분 성공/실패 상황 처리
- 상세한 에러 로깅

### 4. 사용자 피드백
- 작업별 성공/실패 카운트
- 토스트 메시지로 결과 알림
- 로딩/저장 상태 표시

### 5. 보안
- 인증 확인
- 사용자별 데이터 격리
- 세션 기반 접근 제어

---

## 새로운 모델 추가 시 체크리스트

### 백엔드
1. `src/app/api/your-endpoint/batch/route.ts` 생성
2. `createBatchApiHandler` 설정
3. 필요한 경우 관계 데이터 처리 로직 추가

### 프론트엔드
1. API 클라이언트 함수 작성 (`src/lib/api/your-api.ts`)
2. 컴포넌트에서 `useBatchDataHandler` 훅 사용
3. UI 테이블/폼 컴포넌트 연결

### 테스트
1. 생성/수정/삭제 동작 확인
2. 검증 로직 테스트
3. 에러 처리 확인
4. 사용자 피드백 확인