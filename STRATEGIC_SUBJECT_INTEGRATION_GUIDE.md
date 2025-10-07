# StrategicSubjectSelection 배치 API 통합 가이드

## 개요
StrategicSubjectSelection과 관련된 4개의 자식 모델(StrategicSubject, StrategicSubjectPlan, OtherSubject, ExamScope)에 대한 배치 API가 구현되었습니다.

## 구현 완료 항목

### 1. 백엔드 API 엔드포인트

#### 1.1 기본 정보 API
- **파일**: `src/app/api/time-management/strategic-subject-selections/route.ts`
- **기능**: StrategicSubjectSelection 조회 및 생성/수정
- **엔드포인트**:
  - `GET /api/time-management/strategic-subject-selections?sessionId=xxx`
  - `POST /api/time-management/strategic-subject-selections`

#### 1.2 배치 API 엔드포인트 (4개)

1. **StrategicSubject** (현재 내신 성적)
   - 파일: `src/app/api/time-management/strategic-subjects/batch/route.ts`
   - 엔드포인트: `POST /api/time-management/strategic-subjects/batch`
   - 필드: `subjectName`, `score`, `gradeLevel`

2. **StrategicSubjectPlan** (전략과목 계획)
   - 파일: `src/app/api/time-management/strategic-subject-plans/batch/route.ts`
   - 엔드포인트: `POST /api/time-management/strategic-subject-plans/batch`
   - 필드: `rankOrder`, `strategicSubject`, `subjectName`, `targetScore`, `gradeTarget`, `studyMaterials`, `supportResources`

3. **OtherSubject** (기타 과목)
   - 파일: `src/app/api/time-management/other-subjects/batch/route.ts`
   - 엔드포인트: `POST /api/time-management/other-subjects/batch`
   - 필드: `subjectName`, `score`, `gradeLevel`, `notes`

4. **ExamScope** (예상 시험 범위)
   - 파일: `src/app/api/time-management/exam-scopes/batch/route.ts`
   - 엔드포인트: `POST /api/time-management/exam-scopes/batch`
   - 필드: `subjectName`, `expectedScope`, `pageCount`, `studyMaterials`

### 2. 프론트엔드 API 클라이언트

모든 API 클라이언트가 `src/lib/api/` 디렉토리에 생성되었습니다:

1. `strategic-subject-selections.ts` - 기본 정보 API
2. `strategic-subjects.ts` - StrategicSubject CRUD
3. `strategic-subject-plans.ts` - StrategicSubjectPlan CRUD
4. `other-subjects.ts` - OtherSubject CRUD
5. `exam-scopes.ts` - ExamScope CRUD

각 파일에는 다음 함수들이 포함되어 있습니다:
- `getAll(sessionId)` - 모든 항목 조회
- `getById(id)` - 개별 항목 조회
- `create(data)` - 항목 생성
- `update(id, data)` - 항목 수정
- `delete(id)` - 항목 삭제
- `createDefaultXXX()` - 기본 항목 생성 함수
- `validateXXX(items)` - 검증 함수

## 프론트엔드 컴포넌트 통합 방법

### 현재 상황
`src/components/time-management/sections/EmbeddedStrategicSubjectSelection.tsx` 컴포넌트는 복잡한 로컬 상태 관리를 사용하고 있으며, 배치 API와 연동되지 않은 상태입니다.

### 통합 예시: StrategicSubjectPlan 사용

```typescript
import { useBatchDataHandler } from '@/hooks/useBatchDataHandler';
import {
  strategicSubjectPlanApi,
  createDefaultStrategicSubjectPlan,
  validateStrategicSubjectPlans
} from '@/lib/api/strategic-subject-plans';

const YourComponent = ({ sessionId, isEditMode }) => {
  // 전략과목 계획 배치 핸들러
  const strategicPlansHandler = useBatchDataHandler({
    apiEndpoint: '/api/time-management/strategic-subject-plans/batch',
    sessionId,
    defaultItem: createDefaultStrategicSubjectPlan,
    modelName: 'StrategicSubjectPlan',
    validate: validateStrategicSubjectPlans,
    loadData: strategicSubjectPlanApi.getAll
  });

  return (
    <div>
      {/* 데이터 표시 */}
      {strategicPlansHandler.data.map(plan => (
        <div key={plan.id}>
          <input
            value={plan.subjectName}
            onChange={(e) =>
              strategicPlansHandler.updateItem(plan.id, {
                subjectName: e.target.value
              })
            }
          />
          {/* 기타 필드들... */}
        </div>
      ))}

      {/* 버튼들 */}
      <button onClick={strategicPlansHandler.addItem}>추가</button>
      <button
        onClick={strategicPlansHandler.saveAll}
        disabled={strategicPlansHandler.isSaving}
      >
        저장
      </button>
    </div>
  );
};
```

### 전체 통합을 위한 4개 핸들러 사용 예시

```typescript
const StrategicSubjectSection = ({ sessionId, isEditMode }) => {
  // 1. 현재 내신 성적 (StrategicSubject)
  const subjectsHandler = useBatchDataHandler({
    apiEndpoint: '/api/time-management/strategic-subjects/batch',
    sessionId,
    defaultItem: createDefaultStrategicSubject,
    modelName: 'StrategicSubject',
    validate: validateStrategicSubjects,
    loadData: strategicSubjectApi.getAll
  });

  // 2. 전략과목 계획 (StrategicSubjectPlan)
  const plansHandler = useBatchDataHandler({
    apiEndpoint: '/api/time-management/strategic-subject-plans/batch',
    sessionId,
    defaultItem: createDefaultStrategicSubjectPlan,
    modelName: 'StrategicSubjectPlan',
    validate: validateStrategicSubjectPlans,
    loadData: strategicSubjectPlanApi.getAll
  });

  // 3. 기타 과목 (OtherSubject)
  const otherSubjectsHandler = useBatchDataHandler({
    apiEndpoint: '/api/time-management/other-subjects/batch',
    sessionId,
    defaultItem: createDefaultOtherSubject,
    modelName: 'OtherSubject',
    validate: validateOtherSubjects,
    loadData: otherSubjectApi.getAll
  });

  // 4. 예상 시험 범위 (ExamScope)
  const examScopesHandler = useBatchDataHandler({
    apiEndpoint: '/api/time-management/exam-scopes/batch',
    sessionId,
    defaultItem: createDefaultExamScope,
    modelName: 'ExamScope',
    validate: validateExamScopes,
    loadData: examScopeApi.getAll
  });

  return (
    <div>
      {/* 각 섹션별 UI... */}
    </div>
  );
};
```

## 데이터 구조 매핑

### 기존 프론트엔드 vs 새 백엔드

| 기존 프론트엔드 | 새 백엔드 모델 | 매핑 설명 |
|----------------|---------------|----------|
| `currentGrades.rows[].subjectScores[]` | `StrategicSubject` | 학년/학기/시험별 과목 점수를 단순 리스트로 변환 필요 |
| `strategicSubjects[]` | `StrategicSubjectPlan` | 전략과목 계획 (순위, 과목명, 목표 등) |
| `otherSubjects[]` | `OtherSubject` | 기타 과목 (과목명, 점수, 등급, 비고) |
| `examScopes[]` | `ExamScope` | 예상 시험 범위 (과목, 범위, 쪽 수, 자료) |

### 주의사항

1. **currentGrades 구조 변환**
   - 현재 프론트엔드의 `currentGrades`는 행(GradeRow) 기반으로 되어 있지만,
   - 백엔드 `StrategicSubject`는 단순 과목 리스트입니다.
   - 매핑 시 학년/학기/시험 정보를 어떻게 처리할지 결정 필요

2. **전략과목 유형 매핑**
   - 프론트엔드: `'전략과목1' | '전략과목2' | '취약과목1' | ...`
   - 백엔드: `strategicSubject` 문자열 필드
   - 매핑 시 타입을 문자열로 변환 필요

3. **등급 시스템**
   - 프론트엔드: 교육 단계별 등급 옵션 (9등급제, 학점제)
   - 백엔드: `gradeLevel` 문자열 필드
   - 일관성 유지 필요

## 다음 단계

1. **기본 정보 저장**
   - StrategicSubjectSelection API를 사용하여 학년, 학기, 시험 유형 등 기본 정보 저장

2. **각 섹션별 배치 API 통합**
   - 현재 내신 성적 섹션
   - 전략과목 선정 섹션
   - 기타 과목 섹션
   - 예상 시험 범위 섹션

3. **데이터 마이그레이션** (필요시)
   - 기존 weeklyPlanRows 기반 데이터를 새로운 테이블로 마이그레이션

4. **테스트**
   - 각 배치 API 엔드포인트 테스트
   - 프론트엔드 통합 테스트
   - E2E 테스트

## 참고 자료
- `BATCH_API_GUIDE.md` - 배치 API 시스템 전체 가이드
- `src/lib/batch-api-handler.ts` - 배치 API 핸들러 템플릿
- `src/hooks/useBatchDataHandler.ts` - 배치 데이터 핸들러 훅
- `src/app/api/time-management/study-subjects/batch/route.ts` - 참고 예시
