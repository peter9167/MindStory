#!/bin/bash

# 프로덕션 환경으로 Docker Compose 실행
export ENVIRONMENT=production
echo "🚀 프로덕션 환경으로 Docker Compose 실행 중..."
echo "환경 파일: .env.production"
echo "Compose 파일: docker-compose.yml + docker-compose.prod.yml"

# 컨테이너 정리 (필요한 경우)
echo "🧹 기존 컨테이너 정리..."
docker-compose -f docker-compose.yml -f docker-compose.prod.yml down

# 프로덕션 환경 실행
echo "📦 컨테이너 빌드 및 실행..."
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build

echo "✅ 프로덕션 환경 실행 완료!"
echo "📊 앱: http://localhost:2388"
echo "🔒 보안: Prisma Studio, PostgreSQL 포트 차단됨"
echo "🔍 로그 확인: docker-compose -f docker-compose.yml -f docker-compose.prod.yml logs -f"