# API 명세서 - 구현 완료

## 인증 (Authentication)

### 1. OAuth 로그인 시작
OAuth 제공자의 로그인 페이지로 리다이렉트 URL을 생성합니다.

```
POST /api/auth/oauth/{provider}
```

#### Parameters
- `provider` (path): OAuth 제공자
  - `google`: Google OAuth
  - `kakao`: Kakao OAuth
  - `naver`: Naver OAuth

#### Response
```json
{
  "redirectUrl": "https://accounts.google.com/o/oauth2/v2/auth?client_id=..."
}
```

#### 쿠키 설정
- `oauth_state_{provider}`: CSRF 방지용 state 값 (5분 유효)

### 2. OAuth 콜백 처리
OAuth 제공자로부터 받은 인증 코드를 처리하고 사용자 인증을 완료합니다.

```
GET /api/auth/callback/{provider}?code={code}&state={state}
```

#### Parameters
- `provider` (path): OAuth 제공자 (google | kakao | naver)
- `code` (query): OAuth 인증 코드
- `state` (query): CSRF 방지용 상태 값

#### Response
HTTP 302 리다이렉트:
- 프로필 완료시: `/` (홈페이지)
- 프로필 미완료시: `/signup/complete` (추가 정보 입력)

#### 쿠키 설정
- `access_token`: JWT 액세스 토큰 (1시간 유효, httpOnly)
- `refresh_token`: JWT 리프레시 토큰 (14일 유효, httpOnly)

#### 에러 리다이렉트
- `/login?error=missing_parameters`: 필수 파라미터 누락
- `/login?error=invalid_provider`: 지원하지 않는 제공자
- `/login?error=invalid_state`: CSRF 검증 실패
- `/login?error=no_email`: 이메일 정보 없음
- `/login?error=auth_failed`: 인증 처리 실패

### 3. 현재 사용자 정보 조회
현재 로그인한 사용자의 정보를 조회합니다.

```
GET /api/auth/me
```

#### 인증 방법
- `Authorization: Bearer {accessToken}` 헤더 **또는**
- `access_token` 쿠키 사용

#### Response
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

### 4. 토큰 갱신
만료된 액세스 토큰을 갱신합니다.

```
POST /api/auth/refresh
```

#### Body (선택사항)
```json
{
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```
**참고**: Body가 비어있으면 쿠키의 `refresh_token` 사용

#### Response
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIs...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
}
```

#### 쿠키 업데이트
- `access_token`: 새로운 액세스 토큰으로 업데이트

### 5. 로그아웃
사용자를 로그아웃 처리하고 모든 리프레시 토큰을 무효화합니다.

```
POST /api/auth/logout
```

#### 인증 방법 (선택사항)
- `Authorization: Bearer {accessToken}` 헤더 **또는**
- `access_token` / `refresh_token` 쿠키 사용

#### Response
```json
{
  "message": "로그아웃되었습니다"
}
```

#### 쿠키 삭제
- `access_token` 쿠키 삭제
- `refresh_token` 쿠키 삭제

## 사용자 (User)

### 1. 프로필 추가 정보 입력/수정
회원가입 후 추가 정보를 입력하거나 기존 정보를 수정합니다.

```
PATCH /api/users/profile
```

#### 인증 방법
- `Authorization: Bearer {accessToken}` 헤더 **또는**
- `access_token` 쿠키 사용

#### Body (모든 필드 선택사항)
```json
{
  "school": "서울고등학교",
  "grade": "2학년", 
  "address": "서울시 강남구",
  "phoneNumber": "010-1234-5678",
  "userType": "general"
}
```

#### 유효성 검사
- `userType`: `"general"` 또는 `"camp"` 만 허용
- 모든 필수 정보 입력시 `profileCompleted` 자동으로 `true` 설정

#### Response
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

## 에러 응답 형식

모든 API는 에러 발생 시 다음과 같은 형식으로 응답합니다.

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "에러 메시지",
    "details": {}
  }
}
```

### 주요 에러 코드
- `UNAUTHORIZED`: 인증되지 않은 요청
- `FORBIDDEN`: 권한이 없는 요청
- `NOT_FOUND`: 리소스를 찾을 수 없음
- `VALIDATION_ERROR`: 유효성 검사 실패
- `INTERNAL_SERVER_ERROR`: 서버 내부 오류

## OAuth 제공자별 설정

### Google OAuth
- Client ID: `GOOGLE_CLIENT_ID`
- Client Secret: `GOOGLE_CLIENT_SECRET`
- Redirect URI: `{BASE_URL}/api/auth/callback/google`
- Scopes: `email`, `profile`

### Kakao OAuth
- App Key: `KAKAO_APP_KEY`
- Redirect URI: `{BASE_URL}/api/auth/callback/kakao`
- Scopes: `profile_nickname`, `profile_image`, `account_email`

### Naver OAuth
- Client ID: `NAVER_CLIENT_ID`
- Client Secret: `NAVER_CLIENT_SECRET`
- Redirect URI: `{BASE_URL}/api/auth/callback/naver`
- Scopes: `email`, `name`, `profile_image`

## 인증 토큰 정책

### Access Token
- 유효 기간: 1시간
- 저장 위치: 메모리 또는 sessionStorage
- 형식: JWT

### Refresh Token
- 유효 기간: 14일
- 저장 위치: httpOnly cookie
- 형식: JWT

### 보안 고려사항
- HTTPS 필수
- CORS 설정
- CSRF 토큰 사용
- Rate Limiting 적용