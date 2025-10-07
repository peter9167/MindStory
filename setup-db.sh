#!/bin/bash

# PostgreSQL 데이터베이스 설정 스크립트
# Ubuntu 환경용

set -e

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 환경 변수 설정 (기본값)
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-mindstory}
DB_USER=${DB_USER:-postgres}
DB_PASSWORD=${DB_PASSWORD:-postgres}

echo -e "${GREEN}=== MindStory PostgreSQL 데이터베이스 설정 ===${NC}"
echo ""

# .env 파일에서 환경 변수 로드
if [ -f .env ]; then
    echo -e "${YELLOW}📄 .env 파일에서 설정 로드 중...${NC}"
    export $(cat .env | grep -v '^#' | grep DATABASE_URL | xargs)

    # DATABASE_URL에서 정보 추출 (형식: postgresql://user:password@host:port/database)
    if [ ! -z "$DATABASE_URL" ]; then
        DB_USER=$(echo $DATABASE_URL | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
        DB_PASSWORD=$(echo $DATABASE_URL | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
        DB_HOST=$(echo $DATABASE_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
        DB_PORT=$(echo $DATABASE_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
        DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')
    fi
fi

echo -e "${YELLOW}🔧 데이터베이스 설정:${NC}"
echo "   Host: $DB_HOST"
echo "   Port: $DB_PORT"
echo "   Database: $DB_NAME"
echo "   User: $DB_USER"
echo ""

# PostgreSQL 설치 확인
if ! command -v psql &> /dev/null; then
    echo -e "${RED}❌ PostgreSQL이 설치되어 있지 않습니다.${NC}"
    echo -e "${YELLOW}다음 명령어로 PostgreSQL을 설치하세요:${NC}"
    echo "   sudo apt update"
    echo "   sudo apt install postgresql postgresql-contrib"
    exit 1
fi

# PostgreSQL 서비스 확인
if ! sudo systemctl is-active --quiet postgresql; then
    echo -e "${YELLOW}⚠️  PostgreSQL 서비스가 실행 중이 아닙니다. 시작합니다...${NC}"
    sudo systemctl start postgresql
fi

echo -e "${GREEN}✓ PostgreSQL 설치 및 실행 확인${NC}"

# 데이터베이스 존재 확인 및 재생성 옵션
DB_EXISTS=$(sudo -u postgres psql -lqt | cut -d \| -f 1 | grep -w $DB_NAME | wc -l)
RECREATE_DB=0

if [ $DB_EXISTS -eq 1 ]; then
    echo -e "${YELLOW}⚠️  데이터베이스 '$DB_NAME'이 이미 존재합니다.${NC}"
    read -p "기존 데이터베이스를 삭제하고 다시 생성하시겠습니까? (y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        echo -e "${YELLOW}🗑️  기존 데이터베이스 삭제 중...${NC}"
        sudo -u postgres psql -c "DROP DATABASE IF EXISTS $DB_NAME;"
        echo -e "${GREEN}✓ 기존 데이터베이스 삭제 완료${NC}"
        RECREATE_DB=1
    else
        echo -e "${YELLOW}기존 데이터베이스를 유지합니다.${NC}"
    fi
fi

# 데이터베이스 생성
if [ $DB_EXISTS -eq 0 ] || [ $RECREATE_DB -eq 1 ]; then
    echo -e "${YELLOW}📦 데이터베이스 생성 중...${NC}"
    sudo -u postgres psql -c "CREATE DATABASE $DB_NAME;"
    echo -e "${GREEN}✓ 데이터베이스 '$DB_NAME' 생성 완료${NC}"
fi

# 사용자 생성 (이미 존재하지 않는 경우)
if [ "$DB_USER" != "postgres" ]; then
    USER_EXISTS=$(sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" 2>/dev/null)

    if [ -z "$USER_EXISTS" ]; then
        echo -e "${YELLOW}👤 사용자 생성 중...${NC}"
        sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASSWORD';"
        echo -e "${GREEN}✓ 사용자 '$DB_USER' 생성 완료${NC}"
    else
        echo -e "${GREEN}✓ 사용자 '$DB_USER' 이미 존재${NC}"
    fi
fi

# 권한 부여
if [ "$DB_USER" != "postgres" ]; then
    echo -e "${YELLOW}🔐 권한 부여 중...${NC}"
    sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"
    sudo -u postgres psql -d $DB_NAME -c "GRANT ALL ON SCHEMA public TO $DB_USER;"
    sudo -u postgres psql -d $DB_NAME -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO $DB_USER;"
    sudo -u postgres psql -d $DB_NAME -c "ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO $DB_USER;"
    echo -e "${GREEN}✓ 권한 부여 완료${NC}"
fi

# UUID 확장 설치
echo -e "${YELLOW}🔌 UUID 확장 설치 중...${NC}"
sudo -u postgres psql -d $DB_NAME -c "CREATE EXTENSION IF NOT EXISTS \"uuid-ossp\";"
echo -e "${GREEN}✓ UUID 확장 설치 완료${NC}"

# Prisma 클라이언트 생성
echo -e "${YELLOW}📦 Prisma 클라이언트 생성 중...${NC}"
npx prisma generate
echo -e "${GREEN}✓ Prisma 클라이언트 생성 완료${NC}"

# Prisma 마이그레이션 실행
echo ""
echo -e "${YELLOW}🚀 Prisma 마이그레이션 실행 중...${NC}"
npx prisma migrate deploy

echo ""
echo -e "${GREEN}✅ 데이터베이스 설정이 완료되었습니다!${NC}"
echo ""
echo -e "${YELLOW}📊 데이터베이스 정보:${NC}"
sudo -u postgres psql -d $DB_NAME -c "\dt"
echo ""
echo -e "${GREEN}=== 설정 완료 ===${NC}"
