# 🔐 환경변수 설정 가이드

## 📋 개요

MindStory 프로젝트에서는 보안을 위해 중요한 설정 정보를 환경변수로 관리합니다.

## 🛠️ 환경변수 파일 설정

### 1. 환경변수 파일 복사
```bash
# 개발 환경용
cp .env.example .env.local

# 프로덕션 환경용 (이미 설정됨)
# .env.production 파일이 이미 존재
```

### 2. 필수 환경변수 설정

#### 📊 데이터베이스 (PostgreSQL)
```bash
POSTGRES_USER=mindstory                    # DB 사용자명
POSTGRES_PASSWORD=your-secure-password     # DB 비밀번호 (변경 필요!)
POSTGRES_DB=mindstory_db                   # DB 이름
POSTGRES_PORT=5432                         # DB 포트
```

#### 🔑 인증 시스템
```bash
NEXTAUTH_SECRET=your-secret-key             # NextAuth 비밀키
JWT_SECRET=your-jwt-secret                  # JWT 비밀키
```

#### 🌐 OAuth 제공자
```bash
# Google (Google Cloud Console에서 발급)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret

# Kakao (Kakao Developers에서 발급)
KAKAO_CLIENT_ID=your-kakao-client-id
KAKAO_CLIENT_SECRET=your-kakao-client-secret

# Naver (Naver Developers에서 발급)
NAVER_CLIENT_ID=your-naver-client-id
NAVER_CLIENT_SECRET=your-naver-client-secret
```

#### 🤖 AI API
```bash
# Google Gemini (Google AI Studio에서 발급)
GEMINI_API_KEY=your-gemini-api-key
```

## 🚀 Docker Compose 사용법

### 환경변수가 적용된 실행 방법

#### 🌐 프로덕션 환경
```bash
# 방법 1: 환경변수 직접 지정
ENVIRONMENT=production docker-compose -f docker-compose.example.yml up -d

# 방법 2: .env 파일 사용
cp .env.production .env
docker-compose -f docker-compose.example.yml up -d
```

#### 🛠️ 개발 환경
```bash
# 방법 1: 환경변수 직접 지정
ENVIRONMENT=development docker-compose -f docker-compose.example.yml up -d

# 방법 2: .env 파일 사용
cp .env.development .env
docker-compose -f docker-compose.example.yml up -d
```

### 환경변수 오버라이드 예시
```bash
# DB 비밀번호를 다르게 설정하여 실행
POSTGRES_PASSWORD=my-super-secret-password \
PGADMIN_PASSWORD=admin-password \
docker-compose -f docker-compose.example.yml up -d
```

## 🔒 보안 권장사항

### 1. 강력한 비밀번호 생성
```bash
# 랜덤 비밀번호 생성 (32자)
openssl rand -base64 32

# 또는 
python3 -c "import secrets; print(secrets.token_urlsafe(32))"
```

### 2. 환경별 비밀번호 분리
- 개발환경: 간단한 비밀번호 사용 가능
- 프로덕션: 반드시 복잡하고 고유한 비밀번호 사용

### 3. 환경변수 파일 관리
```bash
# 환경변수 파일들은 Git에서 제외됨 (.gitignore에 설정됨)
.env
.env.local
.env.production
.env.development

# 오직 .env.example만 Git에 포함됨
```

## 📝 파일별 용도

| 파일 | 용도 | Git 포함 |
|------|------|----------|
| `.env.example` | 템플릿 파일 | ✅ |
| `.env.local` | 로컬 개발용 | ❌ |
| `.env.development` | 개발 환경용 | ❌ |
| `.env.production` | 프로덕션용 | ❌ |
| `docker-compose.example.yml` | 환경변수 사용 예시 | ✅ |

## 🔍 문제 해결

### DB 연결 실패
```bash
# 1. DB 컨테이너 상태 확인
docker-compose ps

# 2. DB 로그 확인
docker-compose logs postgres

# 3. 환경변수 확인
docker-compose config
```

### 환경변수 확인
```bash
# 현재 설정된 환경변수 확인
docker-compose config
```