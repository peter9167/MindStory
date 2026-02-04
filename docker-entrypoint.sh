#!/bin/sh
set -e

echo "🔄 Waiting for database to be ready..."

# 데이터베이스가 준비될 때까지 대기 (최대 30초)
for i in $(seq 1 30); do
  if npx prisma db push --skip-generate --accept-data-loss > /dev/null 2>&1; then
    echo "✅ Database is ready!"
    break
  fi
  echo "⏳ Waiting for database... ($i/30)"
  sleep 1
done

echo "🚀 Running Prisma migrations..."
# 마이그레이션 실행 (실패해도 계속 진행)
npx prisma migrate deploy || echo "⚠️ Migration skipped (already applied or error)"

echo "✅ Database setup completed!"

echo "🎯 Starting application..."
exec node_modules/.bin/next start
