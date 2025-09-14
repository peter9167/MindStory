#!/bin/bash

# Prisma 데이터베이스 관리 도구
# 사용법: ./prisma-tools.sh [command]

CONTAINER_NAME="mindstory-app"

case "$1" in
  "studio")
    echo "🎨 Prisma Studio 실행 중..."
    echo "브라우저에서 http://localhost:5555 로 접속하세요"
    docker exec -d $CONTAINER_NAME npx prisma studio --port 5555 --hostname 0.0.0.0
    echo "Prisma Studio가 백그라운드에서 실행되었습니다."
    ;;
  
  "migrate")
    echo "🔄 데이터베이스 마이그레이션 실행 중..."
    docker exec -it $CONTAINER_NAME npx prisma migrate dev
    ;;
  
  "generate")
    echo "⚙️ Prisma Client 생성 중..."
    docker exec -it $CONTAINER_NAME npx prisma generate
    ;;
  
  "reset")
    echo "🗑️ 데이터베이스 초기화 중..."
    read -p "정말로 데이터베이스를 초기화하시겠습니까? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
      docker exec -it $CONTAINER_NAME npx prisma migrate reset --force
    else
      echo "취소되었습니다."
    fi
    ;;
  
  "seed")
    echo "🌱 데이터베이스 시드 실행 중..."
    docker exec -it $CONTAINER_NAME npx prisma db seed
    ;;
  
  "status")
    echo "📊 데이터베이스 상태 확인 중..."
    docker exec -it $CONTAINER_NAME npx prisma migrate status
    ;;
  
  "format")
    echo "💅 Prisma 스키마 포맷팅 중..."
    docker exec -it $CONTAINER_NAME npx prisma format
    ;;
  
  "validate")
    echo "✅ Prisma 스키마 검증 중..."
    docker exec -it $CONTAINER_NAME npx prisma validate
    ;;
  
  "db-push")
    echo "📤 데이터베이스에 스키마 푸시 중..."
    docker exec -it $CONTAINER_NAME npx prisma db push
    ;;
  
  "inspect")
    echo "🔍 데이터베이스 구조 확인 중..."
    docker exec -it $CONTAINER_NAME npx prisma db pull
    ;;
  
  *)
    echo "🛠️ Prisma 데이터베이스 관리 도구"
    echo ""
    echo "사용 가능한 명령어:"
    echo "  studio    - Prisma Studio 실행 (GUI)"
    echo "  migrate   - 마이그레이션 실행"
    echo "  generate  - Prisma Client 생성"
    echo "  reset     - 데이터베이스 초기화"
    echo "  seed      - 시드 데이터 삽입"
    echo "  status    - 마이그레이션 상태 확인"
    echo "  format    - 스키마 파일 포맷팅"
    echo "  validate  - 스키마 검증"
    echo "  db-push   - 스키마를 DB에 강제 적용"
    echo "  inspect   - DB 구조를 스키마로 가져오기"
    echo ""
    echo "예시: ./prisma-tools.sh studio"
    ;;
esac