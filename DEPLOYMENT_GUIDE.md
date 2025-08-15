# 🚀 Docker Compose 배포 가이드

## 📋 배포 개요

- **프론트엔드 포트**: 2388 (외부 접근 가능)
- **도메인**: http://ms12.org:2388
- **데이터베이스**: PostgreSQL (내부 네트워크만, 외부 접근 차단)
- **보안**: PostgreSQL은 컨테이너 내부에서만 접근 가능

## 🛠️ 배포 전 준비사항

### 1. 환경변수 설정
`.env.production` 파일에서 다음 값들을 실제 값으로 변경하세요:

```bash
# OAuth 설정 (Google, Naver, Kakao)
GOOGLE_CLIENT_ID=실제_구글_클라이언트_ID
GOOGLE_CLIENT_SECRET=실제_구글_클라이언트_시크릿

# AI API 키
GEMINI_API_KEY=실제_제미나이_API_키

# 보안 키 (랜덤 문자열로 변경)
NEXTAUTH_SECRET=안전한_랜덤_문자열
```

### 2. 도메인 설정
ms12.org 도메인이 서버 IP를 가리키도록 DNS 설정

## 🚀 배포 명령어

### 1. 환경별 빌드 및 실행

#### 🌐 프로덕션 환경 (ms12.org:2388)
```bash
# 프로덕션 환경으로 빌드 및 실행
ENVIRONMENT=production docker-compose up --build -d

# 또는 기본값 사용 (production이 기본값)
docker-compose up --build -d
```

#### 🛠️ 개발 환경 (localhost:2388)
```bash
# 개발 환경으로 빌드 및 실행
ENVIRONMENT=development docker-compose up --build -d
```

### 2. 로그 확인
```bash
# 로그 확인
docker-compose logs -f

# 특정 서비스 로그만 확인
docker-compose logs -f app
docker-compose logs -f postgres
```

### 2. 상태 확인
```bash
# 컨테이너 상태 확인
docker-compose ps

# 서비스 헬스체크
curl http://ms12.org:2388
```

### 3. 업데이트 배포
```bash
# 이미지 다시 빌드
docker-compose build app

# 서비스 재시작
docker-compose up -d app
```

## 🛑 중지 및 정리

```bash
# 서비스 중지
docker-compose down

# 볼륨까지 모두 삭제 (주의: 데이터 손실)
docker-compose down -v

# 이미지도 삭제
docker-compose down --rmi all
```

## 🔍 트러블슈팅

### 앱이 시작되지 않는 경우
```bash
# 로그 확인
docker-compose logs app

# 컨테이너 내부 접속
docker-compose exec app sh
```

### 데이터베이스 연결 문제
```bash
# PostgreSQL 상태 확인
docker-compose logs postgres

# 수동으로 DB 연결 테스트
docker-compose exec app npx prisma migrate status
```

### 포트 충돌
기존에 2388 포트를 사용하는 서비스가 있는지 확인:
```bash
lsof -i :2388
```

## 📁 파일 구조

```
📦 MindStory
├── 📄 Dockerfile              # Next.js 앱 컨테이너 설정
├── 📄 docker-compose.yml      # 서비스 구성
├── 📄 docker-entrypoint.sh    # 시작 스크립트
├── 📄 .env.production          # 프로덕션 환경변수
├── 📄 .dockerignore           # Docker 빌드 제외 파일
└── 📄 DEPLOYMENT_GUIDE.md     # 이 문서
```

## 🔐 보안 설정

- ✅ PostgreSQL: 외부 접근 차단 (내부 네트워크만)
- ✅ 환경변수: 민감 정보 분리
- ✅ 프로덕션 모드: 최적화된 빌드
- ⚠️ HTTPS: 필요시 nginx 리버스 프록시 추가 권장

## 🎯 성공적인 배포 확인

1. ✅ http://ms12.org:2388 접속 가능
2. ✅ 로그인/회원가입 기능 동작
3. ✅ 데이터베이스 연결 정상
4. ✅ API 호출 정상 작동

## 📞 문제 발생 시

로그를 확인하고 다음 정보를 포함해서 문의:
- `docker-compose logs`
- 서버 환경 정보
- 발생한 오류 메시지