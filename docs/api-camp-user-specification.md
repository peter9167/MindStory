# API 명세서 - Camp 유저 진로성격 직접 입력 시스템

## 개요

Camp 유저를 위한 진로성격 직접 입력 시스템의 API 명세서입니다.
기존 설문 기반 시스템과 별도로, RIASEC 점수를 직접 입력하고 진로 분석 정보를 작성할 수 있는 API를 제공합니다.

## 시스템 구조

```
Camp 유저 → 직접 입력 시스템
├── RIASEC 점수 직접 입력 (성격적성, 능력적성)
├── 진로코드 자동 계산 (상위 2개 유형)
├── 6개 진로 분석 필드 작성
└── 종합 프로파일 자동 생성
```

## 인증 방식

모든 API는 다음 중 하나의 인증 방식을 사용합니다:
- `Authorization: Bearer {accessToken}` 헤더
- `access_token` 쿠키 사용

## 1. RIASEC 점수 저장

Camp 유저가 직접 입력한 RIASEC 점수를 저장합니다.

```
POST /api/career-personality/camp/riasec-scores
```

### Request Body
```json
{
  "personality": {
    "R": 75,
    "I": 60,
    "A": 30,
    "S": 85,
    "E": 45,
    "C": 70
  },
  "ability": {
    "R": 80,
    "I": 65,
    "A": 25,
    "S": 90,
    "E": 50,
    "C": 75
  }
}
```

### Validation Rules
- 각 점수는 0-100 범위의 정수
- 모든 RIASEC 유형 (R, I, A, S, E, C) 필수 입력
- userType이 'camp'인 사용자만 허용

### Response
```json
{
  "success": true,
  "data": {
    "resultId": 123,
    "careerCode": "SR",
    "scores": {
      "personality": {
        "R": 75, "I": 60, "A": 30, "S": 85, "E": 45, "C": 70
      },
      "ability": {
        "R": 80, "I": 65, "A": 25, "S": 90, "E": 50, "C": 75
      },
      "total": {
        "R": 77.5, "I": 62.5, "A": 27.5, "S": 87.5, "E": 47.5, "C": 72.5
      }
    },
    "createdAt": "2024-01-01T00:00:00Z"
  }
}
```

### 자동 처리 로직
1. CareerPersonalityResult 생성 (inputMethod: 'direct')
2. CareerPersonalityResultDetail 생성 (점수 저장)
3. 진로코드 자동 계산 (평균 기준 상위 2개)
4. CareerPersonalityAnalysis 빈 레코드 생성

## 2. 진로 분석 데이터 저장/수정

6개 진로 분석 필드를 저장하거나 수정합니다.

```
PUT /api/career-personality/camp/analysis/{resultId}
```

### Request Body
```json
{
  "majorField": "공학계열, 자연과학계열",
  "majorDepartment": "기계공학과, 컴퓨터공학과, 물리학과",
  "suitableJob": "기계설계사, 소프트웨어개발자, 연구원",
  "personalityTraits": "꼼꼼하고 체계적, 논리적이고 분석적",
  "workTraits": "실무중심의 구체적 작업, 탐구와 연구 중심 작업",
  "learningPreference": "실습과 실험 중심 학습, 이론과 연구 중심 학습"
}
```

### Validation Rules
- resultId는 현재 로그인 사용자의 결과여야 함
- inputMethod가 'direct'인 결과여야 함
- 모든 필드는 선택사항 (null 허용)
- 각 필드는 최대 2000자

### Response
```json
{
  "success": true,
  "data": {
    "resultId": 123,
    "analysis": {
      "majorField": "공학계열, 자연과학계열",
      "majorDepartment": "기계공학과, 컴퓨터공학과, 물리학과",
      "suitableJob": "기계설계사, 소프트웨어개발자, 연구원",
      "personalityTraits": "꼼꼼하고 체계적, 논리적이고 분석적",
      "workTraits": "실무중심의 구체적 작업, 탐구와 연구 중심 작업",
      "learningPreference": "실습과 실험 중심 학습, 이론과 연구 중심 학습",
      "comprehensiveProfile": null
    },
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

## 3. 종합 프로파일 생성

6개 분석 필드를 바탕으로 종합 프로파일을 자동 생성합니다.

```
POST /api/career-personality/camp/generate-profile/{resultId}
```

### Request Body
```json
{}
```

### 생성 로직
1. CareerPersonalityAnalysis에서 6개 필드 조회
2. 구조화된 종합 프로파일 텍스트 생성
3. comprehensiveProfile 필드 업데이트

### Response
```json
{
  "success": true,
  "data": {
    "resultId": 123,
    "comprehensiveProfile": "【전공 적합도】\n• 적합한 전공계열: 공학계열, 자연과학계열\n• 적합한 전공학과: 기계공학과, 컴퓨터공학과, 물리학과\n\n【직업 적합도】\n• 적합한 직업: 기계설계사, 소프트웨어개발자, 연구원\n\n【개인 특성】\n• 성격특성: 꼼꼼하고 체계적, 논리적이고 분석적\n• 작업특성: 실무중심의 구체적 작업, 탐구와 연구 중심 작업\n\n【학습 전략】\n• 선호학습: 실습과 실험 중심 학습, 이론과 연구 중심 학습\n\n【종합 분석】\n위의 분석 결과를 바탕으로, 개인의 진로 선택 시 고려해야 할 핵심 요소들을 종합적으로 검토하여 자신에게 가장 적합한 진로 방향을 설정할 수 있습니다.",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

## 4. 완전한 진로성격 데이터 조회

사용자의 완전한 진로성격 데이터를 조회합니다.

```
GET /api/career-personality/camp/complete
```

### Query Parameters
- `latest` (선택): 최신 결과만 조회 (`true` | `false`, 기본값: `true`)

### Response
```json
{
  "success": true,
  "data": {
    "resultId": 123,
    "userId": "uuid",
    "careerCode": "SR",
    "inputMethod": "direct",
    "scores": {
      "personality": {
        "R": 75, "I": 60, "A": 30, "S": 85, "E": 45, "C": 70
      },
      "ability": {
        "R": 80, "I": 65, "A": 25, "S": 90, "E": 50, "C": 75
      },
      "total": {
        "R": 77.5, "I": 62.5, "A": 27.5, "S": 87.5, "E": 47.5, "C": 72.5
      }
    },
    "analysis": {
      "majorField": "공학계열, 자연과학계열",
      "majorDepartment": "기계공학과, 컴퓨터공학과, 물리학과",
      "suitableJob": "기계설계사, 소프트웨어개발자, 연구원",
      "personalityTraits": "꼼꼼하고 체계적, 논리적이고 분석적",
      "workTraits": "실무중심의 구체적 작업, 탐구와 연구 중심 작업",
      "learningPreference": "실습과 실험 중심 학습, 이론과 연구 중심 학습",
      "comprehensiveProfile": "【전공 적합도】\n• 적합한 전공계열: 공학계열, 자연과학계열..."
    },
    "createdAt": "2024-01-01T00:00:00Z",
    "updatedAt": "2024-01-01T00:00:00Z"
  }
}
```

## 5. 진로성격 데이터 삭제

Camp 유저의 진로성격 데이터를 삭제합니다.

```
DELETE /api/career-personality/camp/{resultId}
```

### Response
```json
{
  "success": true,
  "message": "진로성격 데이터가 성공적으로 삭제되었습니다"
}
```

## 에러 응답

### 에러 형식
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "에러 메시지",
    "details": {
      "field": "잘못된 필드 정보"
    }
  }
}
```

### Camp 유저 전용 에러 코드
- `CAMP_USER_ONLY`: camp 유저만 접근 가능
- `INVALID_INPUT_METHOD`: 잘못된 입력 방식
- `RIASEC_VALIDATION_ERROR`: RIASEC 점수 유효성 검사 실패
- `ANALYSIS_NOT_FOUND`: 분석 데이터를 찾을 수 없음
- `PROFILE_GENERATION_ERROR`: 종합 프로파일 생성 실패
- `INSUFFICIENT_DATA`: 프로파일 생성에 필요한 데이터 부족

### HTTP Status Codes
- `200`: 성공
- `201`: 생성 성공
- `400`: 잘못된 요청
- `401`: 인증 실패
- `403`: 권한 없음 (camp 유저가 아님)
- `404`: 데이터를 찾을 수 없음
- `422`: 유효성 검사 실패
- `500`: 서버 내부 오류

## 데이터베이스 테이블 매핑

### CareerPersonalityResult
- inputMethod: 'direct' (camp 유저 구분)
- recommendedCareerCode: 자동 계산된 진로코드

### CareerPersonalityResultDetail
- RIASEC 각 유형별 성격점수, 능력점수, 총점수 저장

### CareerPersonalityAnalysis (신규)
- 6개 분석 필드 + 종합 프로파일 저장
- camp 유저 전용 테이블

## 프론트엔드 연동 가이드

### 1. RIASEC 점수 입력 완료 시
```typescript
const saveRiasecScores = async (scores) => {
  const response = await fetch('/api/career-personality/camp/riasec-scores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(scores)
  });
  return response.json();
};
```

### 2. 분석 필드 저장 시
```typescript
const updateAnalysis = async (resultId, analysisData) => {
  const response = await fetch(`/api/career-personality/camp/analysis/${resultId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(analysisData)
  });
  return response.json();
};
```

### 3. 종합 프로파일 생성 시
```typescript
const generateProfile = async (resultId) => {
  const response = await fetch(`/api/career-personality/camp/generate-profile/${resultId}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({})
  });
  return response.json();
};
```

### 4. 완전한 데이터 조회 시
```typescript
const getCompleteData = async () => {
  const response = await fetch('/api/career-personality/camp/complete', {
    method: 'GET',
    credentials: 'include'
  });
  return response.json();
};
```