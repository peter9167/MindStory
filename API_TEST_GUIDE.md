# 진로성격 API 테스트 가이드

## 🚨 Turbopack 문제 해결

현재 Turbopack으로 인한 모듈 경로 문제가 발생하고 있습니다. 다음 단계로 해결하세요:

### 1. 개발 서버 재시작
```bash
# 현재 실행 중인 서버 종료 (Ctrl+C)
# 그리고 다시 시작
npm run dev
```

### 2. 캐시 완전 삭제 (필요한 경우)
```bash
rm -rf .next
npm run dev
```

## 🧪 API 테스트 실행

### 기본 테스트 (인증 불필요)
```bash
node test-api-quick.js
```

이 테스트는 다음을 확인합니다:
- ✅ Holland Code 마스터 데이터 조회
- ✅ 진로성격 질문 조회 (전체)
- ✅ 필터링된 질문 조회 (R타입, 성격 질문)

### 전체 테스트 (인증 필요)
```bash
node test-career-personality-api.js
```

**주의**: 이 테스트는 유효한 JWT 토큰이 필요합니다.

## 📋 구현된 API 엔드포인트

### 🔓 인증 불필요 (바로 테스트 가능)
- `GET /api/career-personality/holland-codes` - Holland Code 6가지 유형 조회
- `GET /api/career-personality/questions` - 진로성격 질문 조회
  - 쿼리 파라미터: `type`, `hollandCode`, `active`

### 🔒 인증 필요 (JWT 토큰 필요)
- `GET /api/self-exploration/status` - 자기유형탐구 현황
- `POST /api/self-exploration/initialize` - 자기유형탐구 초기화
- `POST /api/career-personality/start` - 테스트 시작
- `POST /api/career-personality/responses` - 응답 제출
- `POST /api/career-personality/calculate` - 결과 계산
- `GET /api/career-personality/results` - 결과 조회
- `GET /api/career-personality/responses/[id]` - 응답 상세 조회
- `DELETE /api/career-personality/results/[id]` - 결과 삭제

## 🔑 인증 방법

### JWT 토큰 사용
```javascript
// Authorization 헤더 방식
headers: {
  'Authorization': 'Bearer your-jwt-token-here'
}

// 또는 쿠키 방식 (access_token 쿠키)
```

### 토큰 얻는 방법
1. 로그인 API를 통해 인증
2. 응답에서 JWT 토큰 추출
3. 테스트 파일의 `TEST_TOKEN` 변수에 설정

## 📊 예상 응답 예시

### Holland Code 조회
```json
[
  {
    "code": "R",
    "nameKr": "현실형",
    "nameEn": "Realistic",
    "description": "손이나 몸을 이용하여...",
    "characteristics": "실용적, 현실적, 체계적..."
  }
]
```

### 질문 조회
```json
{
  "questions": [...],
  "total": 60,
  "byType": {
    "personality": 30,
    "ability": 30
  },
  "byHollandCode": {
    "R": 10, "I": 10, "A": 10,
    "S": 10, "E": 10, "C": 10
  }
}
```

## 🐛 트러블슈팅

### "Cannot find module" 에러
- `.next` 폴더 삭제 후 서버 재시작
- Turbopack 없이 실행: `next dev` (package.json 이미 수정됨)

### 데이터베이스 연결 에러
- PostgreSQL 서버 실행 확인: `docker ps | grep postgres`
- 환경변수 확인: `.env.local`의 `DATABASE_URL`

### 인증 에러
- 유효한 JWT 토큰 필요
- 로그인 API를 통해 토큰 획득 후 테스트

## 🎯 성공 시 결과

모든 API가 정상 작동하면 다음과 같은 결과를 볼 수 있습니다:

```
✅ Holland Code 조회: 6개의 코드 반환
✅ 질문 조회: 60개의 질문 반환 (R:10, I:10, A:10, S:10, E:10, C:10)
✅ 필터링 조회: 조건에 맞는 질문만 반환
✅ 인증 API: JWT 토큰으로 정상 접근
```

이제 프론트엔드에서 이 API들을 사용하여 진로성격 테스트 UI를 구현할 수 있습니다!