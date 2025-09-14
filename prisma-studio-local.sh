#!/bin/bash

# 호스트에서 직접 Prisma Studio 실행
echo "🎨 호스트에서 Prisma Studio 실행 중..."

# .env.local 파일이 있는지 확인
if [ ! -f .env.local ]; then
    echo "❌ .env.local 파일이 없습니다."
    exit 1
fi

# .env.local 파일을 소스로 로드
export $(grep -v '^#' .env.local | xargs)

# DATABASE_URL을 Docker 내부 URL에서 호스트 URL로 변경
export DATABASE_URL="postgresql://mindstory:mindstory123@localhost:5432/mindstory_db"

echo "📊 브라우저에서 http://localhost:5555 로 접속하세요"
echo "🛑 종료하려면 Ctrl+C를 누르세요"

npx prisma studio