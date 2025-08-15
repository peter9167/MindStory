#!/bin/bash

echo "🛠️ 개발 환경으로 배포 시작..."
echo "📍 도메인: http://localhost:2388"

# 기존 컨테이너 정리
echo "🧹 기존 컨테이너 정리 중..."
docker-compose down

# 개발 환경으로 빌드 및 실행
echo "🔨 개발 환경 빌드 및 실행 중..."
ENVIRONMENT=development docker-compose up --build -d

# 상태 확인
echo "✅ 배포 완료! 상태 확인 중..."
sleep 5
docker-compose ps

echo ""
echo "🎉 개발 환경 배포 완료!"
echo "📱 접속 URL: http://localhost:2388"
echo "📋 로그 확인: docker-compose logs -f"