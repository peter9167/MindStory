#!/bin/bash

# 데이터베이스 분석 도구

case "$1" in
  "tables")
    echo "📊 현재 데이터베이스 테이블 목록:"
    docker exec mindstory-postgres psql -U mindstory -d mindstory_db -c "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;"
    ;;
    
  "migrations")
    echo "📋 Prisma 마이그레이션 히스토리:"
    docker exec mindstory-postgres psql -U mindstory -d mindstory_db -c "SELECT migration_name, finished_at FROM _prisma_migrations ORDER BY finished_at DESC;"
    ;;
    
  "counts")
    echo "📈 각 테이블의 데이터 개수:"
    docker exec mindstory-postgres psql -U mindstory -d mindstory_db -c "
    SELECT 
      schemaname,
      relname as tablename,
      n_tup_ins as row_count
    FROM pg_stat_user_tables 
    WHERE schemaname = 'public'
    ORDER BY n_tup_ins DESC;"
    ;;
    
  "users")
    echo "👥 사용자 데이터:"
    docker exec mindstory-postgres psql -U mindstory -d mindstory_db -c "SELECT id, email, name, oauth_provider, created_at FROM users ORDER BY created_at DESC;"
    ;;
    
  "sessions")
    echo "⏰ 시간관리 세션 데이터:"
    docker exec mindstory-postgres psql -U mindstory -d mindstory_db -c "SELECT id, session_name, user_id, is_completed, created_at FROM time_management_sessions ORDER BY created_at DESC;"
    ;;
    
  "volumes")
    echo "💾 Docker 볼륨 상태:"
    docker volume ls | grep mindstory
    echo ""
    docker volume inspect mindstory_postgres_data | jq '.[0].Mountpoint'
    ;;
    
  "structure")
    if [ -z "$2" ]; then
      echo "사용법: ./db-analyze.sh structure [테이블명]"
      exit 1
    fi
    echo "🏗️ $2 테이블 구조:"
    docker exec mindstory-postgres psql -U mindstory -d mindstory_db -c "\d $2"
    ;;
    
  "connect")
    echo "🔗 PostgreSQL에 직접 연결합니다..."
    docker exec -it mindstory-postgres psql -U mindstory -d mindstory_db
    ;;
    
  *)
    echo "🔍 데이터베이스 분석 도구"
    echo ""
    echo "사용 가능한 명령어:"
    echo "  tables      - 모든 테이블 목록"
    echo "  migrations  - 마이그레이션 히스토리" 
    echo "  counts      - 각 테이블의 데이터 개수"
    echo "  users       - 사용자 데이터 확인"
    echo "  sessions    - 시간관리 세션 데이터"
    echo "  volumes     - Docker 볼륨 상태"
    echo "  structure   - 특정 테이블 구조 (예: structure users)"
    echo "  connect     - PostgreSQL 직접 연결"
    echo ""
    echo "예시: ./db-analyze.sh tables"
    ;;
esac