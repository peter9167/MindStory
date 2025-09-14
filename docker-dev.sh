#!/bin/bash

# 개발 환경으로 Docker Compose 실행
export ENVIRONMENT=local
echo "🚀 개발 환경으로 Docker Compose 실행 중..."
echo "환경 파일: .env.local"
echo "Compose 파일: docker-compose.yml + docker-compose.override.yml"

# 컨테이너 정리 (필요한 경우)
echo "🧹 기존 컨테이너 정리..."
docker-compose down

# 개발 환경 실행 (override 파일 자동 사용)
echo "📦 컨테이너 빌드 및 실행..."
docker-compose up -d --build

echo "✅ 개발 환경 실행 완료!"
echo "📊 앱: http://localhost:2388"
echo "🎨 Prisma Studio: http://localhost:5555"
echo "🗄️ PostgreSQL: localhost:5433"
echo "🔍 로그 확인: docker-compose logs -f"