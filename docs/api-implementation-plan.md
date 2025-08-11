# API 구현 계획 - Camp 유저 진로성격 직접 입력 시스템

## 구현 순서

### Phase 1: 핵심 API 구현 (우선순위 1)
1. **RIASEC 점수 저장 API**
   - `POST /api/career-personality/camp/riasec-scores`
   - 점수 유효성 검사 및 진로코드 자동 계산
   - 데이터베이스 저장 로직

2. **진로 분석 데이터 저장 API**
   - `PUT /api/career-personality/camp/analysis/{resultId}`
   - 6개 분석 필드 저장/수정

3. **종합 프로파일 생성 API**
   - `POST /api/career-personality/camp/generate-profile/{resultId}`
   - 자동 텍스트 생성 로직

### Phase 2: 조회 및 유틸리티 API (우선순위 2)
4. **완전한 데이터 조회 API**
   - `GET /api/career-personality/camp/complete`
   - Join 쿼리를 통한 통합 데이터 조회

5. **데이터 삭제 API**
   - `DELETE /api/career-personality/camp/{resultId}`
   - Cascade 삭제 처리

### Phase 3: 테스트 및 최적화 (우선순위 3)
6. **API 테스트 작성**
7. **에러 핸들링 보완**
8. **성능 최적화**

## 필요한 파일 목록

### 1. API 라우트 파일들
```
src/app/api/career-personality/camp/
├── riasec-scores/
│   └── route.ts                    # RIASEC 점수 저장
├── analysis/
│   └── [resultId]/
│       └── route.ts               # 분석 데이터 저장/수정
├── generate-profile/
│   └── [resultId]/
│       └── route.ts               # 종합 프로파일 생성
├── complete/
│   └── route.ts                   # 완전한 데이터 조회
└── [resultId]/
    └── route.ts                   # 데이터 삭제
```

### 2. 비즈니스 로직 파일들
```
src/lib/
├── career-personality-camp.ts      # Camp 유저 전용 비즈니스 로직
├── riasec-calculator.ts           # RIASEC 점수 계산 유틸리티
├── profile-generator.ts           # 종합 프로파일 생성 로직
└── validators/
    ├── riasec-scores.ts          # RIASEC 점수 유효성 검사
    └── analysis-fields.ts        # 분석 필드 유효성 검사
```

### 3. 데이터베이스 액세스 파일들
```
src/lib/database/
├── career-personality-camp-repository.ts  # Camp 유저 전용 DB 액세스
└── prisma-helpers.ts                     # Prisma 유틸리티 함수
```

### 4. 타입 정의 파일들
```
src/types/
├── career-personality-camp.ts      # Camp 시스템 타입 정의
└── api-responses.ts               # API 응답 타입 정의
```

### 5. 테스트 파일들
```
__tests__/api/career-personality/camp/
├── riasec-scores.test.ts
├── analysis.test.ts
├── generate-profile.test.ts
├── complete.test.ts
└── delete.test.ts
```

### 6. 문서 파일들
```
docs/
├── api-camp-user-specification.md  # ✅ 이미 생성됨
├── api-implementation-plan.md      # ✅ 현재 파일
├── api-testing-guide.md           # 기존 파일 업데이트 필요
└── database/
    └── camp-user-erd.md           # Camp 유저 ERD 추가
```

## 구현 상세 계획

### 1. RIASEC 점수 저장 API

**파일**: `src/app/api/career-personality/camp/riasec-scores/route.ts`

**주요 로직**:
1. 사용자 인증 확인 (camp 유저 여부)
2. RIASEC 점수 유효성 검사 (0-100 범위)
3. 진로코드 자동 계산 (평균 기준 상위 2개)
4. CareerPersonalityResult 생성 (inputMethod: 'direct')
5. CareerPersonalityResultDetail 생성
6. CareerPersonalityAnalysis 빈 레코드 생성

**응답 데이터**:
- resultId
- careerCode
- 입력된 점수 및 계산된 평균
- 생성 시간

### 2. 진로 분석 데이터 저장 API

**파일**: `src/app/api/career-personality/camp/analysis/[resultId]/route.ts`

**주요 로직**:
1. resultId 소유권 확인
2. inputMethod가 'direct'인지 확인
3. 분석 필드 유효성 검사
4. CareerPersonalityAnalysis 업데이트
5. comprehensiveProfile은 null로 유지

**업데이트 필드**:
- majorField, majorDepartment, suitableJob
- personalityTraits, workTraits, learningPreference

### 3. 종합 프로파일 생성 API

**파일**: `src/app/api/career-personality/camp/generate-profile/[resultId]/route.ts`

**주요 로직**:
1. CareerPersonalityAnalysis 데이터 조회
2. 6개 필드 기반 구조화된 텍스트 생성
3. comprehensiveProfile 필드 업데이트

**생성 템플릿**:
```
【전공 적합도】
• 적합한 전공계열: {majorField}
• 적합한 전공학과: {majorDepartment}

【직업 적합도】
• 적합한 직업: {suitableJob}

【개인 특성】
• 성격특성: {personalityTraits}
• 작업특성: {workTraits}

【학습 전략】
• 선호학습: {learningPreference}

【종합 분석】
위의 분석 결과를 바탕으로, 개인의 진로 선택 시 고려해야 할 핵심 요소들을 종합적으로 검토하여 자신에게 가장 적합한 진로 방향을 설정할 수 있습니다.
```

### 4. 완전한 데이터 조회 API

**파일**: `src/app/api/career-personality/camp/complete/route.ts`

**주요 로직**:
1. 사용자의 최신 또는 전체 결과 조회
2. Join 쿼리: Result + ResultDetail + Analysis
3. 데이터 구조화 및 응답

**Join 쿼리**:
```prisma
careerPersonalityResult.findFirst({
  where: { userId, inputMethod: 'direct' },
  include: {
    careerPersonalityResultDetails: true,
    careerPersonalityAnalysis: true
  },
  orderBy: { createdAt: 'desc' }
})
```

### 5. 데이터 삭제 API

**파일**: `src/app/api/career-personality/camp/[resultId]/route.ts`

**주요 로직**:
1. resultId 소유권 확인
2. inputMethod가 'direct'인지 확인
3. Cascade 삭제 (Result → Detail + Analysis)
4. 성공 응답

## 공통 유틸리티 함수

### 1. RIASEC 계산기

**파일**: `src/lib/riasec-calculator.ts`

```typescript
export function calculateCareerCode(
  personality: RiasecScores,
  ability: RiasecScores
): string {
  // 평균 계산
  // RIASEC 순서 우선순위 적용
  // 상위 2개 유형 반환
}

export function calculateTotalScores(
  personality: RiasecScores,
  ability: RiasecScores
): RiasecScores {
  // 각 유형별 평균 계산
}
```

### 2. 프로파일 생성기

**파일**: `src/lib/profile-generator.ts`

```typescript
export function generateComprehensiveProfile(
  analysisData: CareerPersonalityAnalysis
): string {
  // 구조화된 프로파일 텍스트 생성
  // 템플릿 기반 문자열 조합
}
```

### 3. AI 종합 프로파일 생성기 (추가)

**파일**: `src/lib/ai-profile-generator.ts`

```typescript
export interface AIProfileInput {
  careerCode: string;
  analysisData: {
    majorField: string;
    majorDepartment: string;
    suitableJob: string;
    personalityTraits: string;
    workTraits: string;
    learningPreference: string;
  };
}

export async function generateAIComprehensiveProfile(
  input: AIProfileInput
): Promise<string> {
  // Gemini API를 사용한 AI 프로파일 생성
  // 진로코드 기반 맞춤 평가 및 피드백
  // 부족한 부분 지적 및 개선 방안 제시
}
```

**API 엔드포인트**:
- `POST /api/career-personality/camp/ai-profile/{resultId}`
  - AI가 종합 프로파일 생성
  - 사용자 입력 분석 및 피드백 제공
  - 진로코드 기반 개인화된 조언

### 4. 유효성 검사

**파일**: `src/lib/validators/riasec-scores.ts`

```typescript
export function validateRiasecScores(scores: RiasecScores): ValidationResult {
  // 0-100 범위 검사
  // 모든 필드 존재 검사
  // 숫자 타입 검사
}
```

## 에러 핸들링 전략

### 1. 공통 에러 핸들러
- 인증 실패: 401 Unauthorized
- 권한 없음: 403 Forbidden (camp 유저가 아님)
- 데이터 없음: 404 Not Found
- 유효성 검사 실패: 422 Unprocessable Entity
- 서버 오류: 500 Internal Server Error

### 2. Camp 전용 에러 코드
- `CAMP_USER_ONLY`: camp 유저만 접근 가능
- `INVALID_INPUT_METHOD`: 잘못된 입력 방식
- `RIASEC_VALIDATION_ERROR`: RIASEC 점수 유효성 검사 실패
- `INSUFFICIENT_DATA`: 프로파일 생성에 필요한 데이터 부족

## 성능 최적화 고려사항

### 1. 데이터베이스 최적화
- 적절한 인덱스 설정
- Join 쿼리 최적화
- 불필요한 필드 조회 방지

### 2. 캐싱 전략
- 종합 프로파일 생성 결과 캐싱
- 사용자별 최신 데이터 캐싱

### 3. 입력 데이터 검증
- 클라이언트와 서버 양쪽에서 검증
- 중복 검증 로직 최소화

## 테스트 전략

### 1. 단위 테스트
- 각 API 엔드포인트별 테스트
- 유효성 검사 로직 테스트
- 계산 함수 테스트

### 2. 통합 테스트
- 전체 플로우 테스트 (점수 입력 → 분석 → 프로파일 생성)
- 데이터베이스 연동 테스트

### 3. E2E 테스트
- 프론트엔드와 연동한 전체 시나리오 테스트

이제 이 계획에 따라 단계별로 API를 구현해 나가겠습니다! 🚀