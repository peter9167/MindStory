# API 테스트 가이드

## 🚀 테스트 준비

### 1. 서버 실행
```bash
npm run dev
```
서버가 `http://localhost:3000`에서 실행되는지 확인하세요.

### 2. 데이터베이스 확인
Docker PostgreSQL이 실행 중인지 확인:
```bash
docker ps
```

## 🧪 자동 테스트 실행

### 전체 API 테스트 실행
```bash
npm run test:api
```

다음 테스트들이 자동으로 실행됩니다:
- ✅ OAuth 로그인 시작 (Google)
- ✅ 인증되지 않은 /me 호출
- ✅ Refresh Token 없이 갱신 시도
- ✅ 인증 없이 프로필 업데이트 시도
- ✅ 잘못된 OAuth 제공자
- ✅ 인증 없이 로그아웃
- ✅ 가짜 토큰으로 프로필 업데이트

## 🎯 개별 API 테스트

### OAuth 로그인 시작
```bash
# Google OAuth
npm run test:api:single oauth google

# Kakao OAuth  
npm run test:api:single oauth kakao

# Naver OAuth
npm run test:api:single oauth naver
```

### 사용자 정보 조회
```bash
# 토큰 없이
npm run test:api:single me

# 토큰과 함께 (토큰 값 필요)
npm run test:api:single me "your_jwt_token_here"
```

### 토큰 갱신
```bash
# Refresh Token 없이
npm run test:api:single refresh

# Refresh Token과 함께
npm run test:api:single refresh "your_refresh_token_here"
```

### 프로필 업데이트
```bash
# 토큰 없이
npm run test:api:single profile

# 토큰과 함께
npm run test:api:single profile "your_jwt_token_here"
```

### 로그아웃
```bash
# 토큰 없이
npm run test:api:single logout

# 토큰과 함께
npm run test:api:single logout "your_jwt_token_here"
```

### 모든 기본 테스트
```bash
npm run test:api:single all
```

## 🔗 실제 OAuth 플로우 테스트

### 브라우저에서 테스트
1. `npm run test:api:single oauth google` 실행
2. 응답에서 `redirectUrl` 복사
3. 브라우저에서 해당 URL 방문
4. Google 로그인 완료
5. 콜백 URL에서 결과 확인

### cURL을 사용한 테스트

#### 1. OAuth 시작
```bash
curl -X POST http://localhost:3000/api/auth/oauth/google \
  -H "Content-Type: application/json" \
  -c cookies.txt
```

#### 2. 사용자 정보 조회 (쿠키 사용)
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -b cookies.txt
```

#### 3. 프로필 업데이트 (쿠키 사용)
```bash
curl -X PATCH http://localhost:3000/api/auth/users/profile \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{"school":"테스트학교","grade":"1학년","userType":"general"}'
```

#### 4. 로그아웃
```bash
curl -X POST http://localhost:3000/api/auth/logout \
  -b cookies.txt \
  -c cookies.txt
```

## 📊 예상 응답

### 성공적인 OAuth 시작
```json
{
  "redirectUrl": "https://accounts.google.com/o/oauth2/v2/auth?client_id=..."
}
```

### 인증되지 않은 요청
```json
{
  "error": {
    "code": "UNAUTHORIZED",
    "message": "인증 토큰이 필요합니다"
  }
}
```

### 잘못된 제공자
```json
{
  "error": {
    "code": "INVALID_PROVIDER",
    "message": "지원하지 않는 OAuth 제공자입니다"
  }
}
```

### 성공적인 사용자 정보
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "홍길동",
  "profileImgUrl": "https://...",
  "school": "서울고등학교",
  "grade": "2학년",
  "address": "서울시 강남구",
  "phoneNumber": "010-1234-5678",
  "oauthProvider": "google",
  "userType": "general",
  "profileCompleted": true,
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

## 🐛 문제 해결

### 서버 연결 실패
- Next.js 개발 서버가 실행 중인지 확인
- 포트 3000이 사용 가능한지 확인

### 데이터베이스 연결 실패
- Docker PostgreSQL 컨테이너 상태 확인: `docker ps`
- 환경 변수 확인: `.env.local` 파일의 `DATABASE_URL`

### OAuth 에러
- 환경 변수 확인: Google/Kakao/Naver OAuth 키
- OAuth 앱 설정에서 리다이렉트 URI 확인

### 쿠키 문제
- HTTP 환경에서는 `secure: false`로 설정됨 (개발 환경)
- 브라우저의 쿠키 설정 확인

## 📝 테스트 로그

테스트 실행 후 다음 정보를 확인하세요:
- HTTP 상태 코드
- 응답 본문
- 설정된 쿠키 (Set-Cookie 헤더)
- 에러 메시지 및 코드

이 가이드를 통해 API가 올바르게 동작하는지 확인할 수 있습니다.