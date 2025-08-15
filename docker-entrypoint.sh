#!/bin/sh

# Exit on any error
set -e

echo "🚀 Starting Docker container..."

# Wait for PostgreSQL to be ready
echo "⏳ Waiting for PostgreSQL to be ready..."
until pg_isready -h postgres -p 5432 -U mindstory -d mindstory_db; do
  echo "Waiting for PostgreSQL..."
  sleep 2
done
echo "✅ PostgreSQL is ready!"

# Run Prisma migrations
echo "🔄 Running Prisma migrations..."
npx prisma migrate deploy

# Force regenerate Prisma client to ensure compatibility with runtime
echo "🔄 Regenerating Prisma client for runtime compatibility..."
# Temporarily switch to root to generate Prisma client
if [ "$(id -u)" = "1001" ]; then
  # If running as nextjs user, try with current permissions first
  if npx prisma generate 2>/dev/null; then
    echo "✅ Prisma client generated successfully"
  else
    echo "❌ Permission issue detected, skipping Prisma regeneration"
    echo "✅ Using pre-built Prisma client from build stage"
  fi
else
  # If running as root, generate normally
  npx prisma generate
  echo "✅ Prisma client generated successfully"
fi

echo "🎉 Setup complete! Starting the application..."

# Start the application
exec "$@"