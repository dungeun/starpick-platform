#!/bin/bash

# REVU Platform - Supabase에서 Podman 로컬 환경으로 데이터 마이그레이션

set -e

echo "================================================"
echo "REVU Platform - 데이터 마이그레이션"
echo "Supabase → Podman PostgreSQL"
echo "================================================"

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 프로젝트 루트
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

# 백업 디렉토리 생성
BACKUP_DIR="$PROJECT_ROOT/backups/$(date +%Y%m%d_%H%M%S)"
mkdir -p "$BACKUP_DIR"

echo -e "\n${YELLOW}백업 디렉토리: $BACKUP_DIR${NC}"

# 1. Supabase 데이터 백업
echo -e "\n${BLUE}1. Supabase 데이터베이스 백업...${NC}"

# .env 파일에서 DATABASE_URL 읽기
if [ -f .env ]; then
    source .env
elif [ -f .env.production ]; then
    source .env.production
else
    echo -e "${RED}❌ .env 파일을 찾을 수 없습니다.${NC}"
    exit 1
fi

# Supabase 연결 정보 파싱
SUPABASE_URL=$DATABASE_URL
echo "Supabase URL: ${SUPABASE_URL:0:50}..."

# pg_dump를 사용한 백업
echo "데이터베이스 덤프 생성 중..."
# pgbouncer 파라미터 제거 및 직접 연결 URL 사용
if [ -f .env ]; then
    DIRECT_URL=$(grep "^DIRECT_URL=" .env | cut -d '=' -f2- | tr -d '"')
    if [ -z "$DIRECT_URL" ]; then
        DIRECT_URL=$DATABASE_URL
    fi
else
    DIRECT_URL=$DATABASE_URL
fi

# URL에서 pgbouncer 파라미터 제거
CLEAN_URL=$(echo "$DIRECT_URL" | sed 's/\?pgbouncer=true//g' | sed 's/&pgbouncer=true//g')

# PostgreSQL 17 pg_dump 사용
PG_DUMP="/opt/homebrew/opt/postgresql@17/bin/pg_dump"
if [ ! -f "$PG_DUMP" ]; then
    PG_DUMP="pg_dump"  # 폴백
fi

PGPASSWORD=$(echo $CLEAN_URL | sed -n 's/.*:\([^@]*\)@.*/\1/p') \
$PG_DUMP "$CLEAN_URL" \
    --no-owner \
    --no-privileges \
    --no-acl \
    --clean \
    --if-exists \
    --schema=public \
    --exclude-schema=supabase_migrations \
    --exclude-schema=auth \
    --exclude-schema=storage \
    --exclude-schema=realtime \
    --exclude-schema=extensions \
    -f "$BACKUP_DIR/supabase_backup.sql"

echo -e "${GREEN}✅ 백업 완료: $BACKUP_DIR/supabase_backup.sql${NC}"

# 백업 파일 크기 확인
BACKUP_SIZE=$(du -h "$BACKUP_DIR/supabase_backup.sql" | cut -f1)
echo "백업 파일 크기: $BACKUP_SIZE"

# 2. 로컬 PostgreSQL 준비
echo -e "\n${BLUE}2. 로컬 PostgreSQL 준비...${NC}"

# Podman 컨테이너 실행 확인
if ! podman ps | grep -q revu-postgres-local; then
    echo -e "${YELLOW}PostgreSQL 컨테이너가 실행 중이 아닙니다. 시작 중...${NC}"
    ./scripts/podman-setup.sh
fi

# PostgreSQL 17 psql 사용
PSQL="/opt/homebrew/opt/postgresql@17/bin/psql"
if [ ! -f "$PSQL" ]; then
    PSQL="psql"  # 폴백
fi

# PostgreSQL 연결 테스트
echo "로컬 PostgreSQL 연결 테스트..."
if PGPASSWORD=revu_local_2024! $PSQL -h localhost -p 5433 -U postgres -d postgres -c '\q' 2>/dev/null; then
    echo -e "${GREEN}✅ 로컬 PostgreSQL 연결 성공${NC}"
else
    echo -e "${RED}❌ 로컬 PostgreSQL 연결 실패${NC}"
    exit 1
fi

# 3. 데이터베이스 초기화
echo -e "\n${BLUE}3. 로컬 데이터베이스 초기화...${NC}"

# 기존 데이터베이스 삭제 및 재생성
PGPASSWORD=revu_local_2024! $PSQL -h localhost -p 5433 -U postgres <<EOF
DROP DATABASE IF EXISTS revu_platform;
CREATE DATABASE revu_platform WITH ENCODING 'UTF8';
\c revu_platform
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
EOF

echo -e "${GREEN}✅ 데이터베이스 초기화 완료${NC}"

# 4. 백업 데이터 복원
echo -e "\n${BLUE}4. 데이터 복원 중...${NC}"

# SQL 파일 수정 (Supabase 특정 요소 제거)
echo "백업 파일 정리 중..."
sed -i.bak \
    -e '/^CREATE SCHEMA IF NOT EXISTS auth/d' \
    -e '/^CREATE SCHEMA IF NOT EXISTS storage/d' \
    -e '/^CREATE SCHEMA IF NOT EXISTS realtime/d' \
    -e '/^ALTER DEFAULT PRIVILEGES FOR ROLE postgres/d' \
    -e '/^GRANT ALL ON SCHEMA/d' \
    -e '/^CREATE POLICY/d' \
    -e '/^ALTER TABLE.*ENABLE ROW LEVEL SECURITY/d' \
    "$BACKUP_DIR/supabase_backup.sql"

# 데이터 복원
PGPASSWORD=revu_local_2024! $PSQL -h localhost -p 5433 -U postgres -d revu_platform \
    -f "$BACKUP_DIR/supabase_backup.sql" 2>"$BACKUP_DIR/restore_errors.log" || {
    echo -e "${YELLOW}⚠️ 일부 경고가 발생했습니다. $BACKUP_DIR/restore_errors.log 확인${NC}"
}

echo -e "${GREEN}✅ 데이터 복원 완료${NC}"

# 5. Prisma 마이그레이션
echo -e "\n${BLUE}5. Prisma 마이그레이션...${NC}"

# 환경 변수 명시적으로 설정
LOCAL_DB_URL="postgresql://postgres:revu_local_2024!@localhost:5433/revu_platform?schema=public"

# Prisma 클라이언트 재생성
DATABASE_URL="$LOCAL_DB_URL" npx prisma generate

# 마이그레이션 리셋 (기존 스키마가 있으므로)
echo "기존 마이그레이션 상태 리셋..."
DATABASE_URL="$LOCAL_DB_URL" npx prisma migrate reset --force --skip-generate || {
    echo -e "${YELLOW}마이그레이션 리셋 실패. DB 스키마 푸시 시도...${NC}"
    DATABASE_URL="$LOCAL_DB_URL" npx prisma db push --force-reset
}

echo -e "${GREEN}✅ Prisma 마이그레이션 완료${NC}"

# 6. 데이터 검증
echo -e "\n${BLUE}6. 데이터 검증...${NC}"

PGPASSWORD=revu_local_2024! $PSQL -h localhost -p 5433 -U postgres -d revu_platform <<EOF
SELECT 
    'Users' as table_name, COUNT(*) as count FROM "User"
UNION ALL
SELECT 'Campaigns', COUNT(*) FROM "Campaign"
UNION ALL
SELECT 'BusinessProfiles', COUNT(*) FROM "BusinessProfile"
UNION ALL
SELECT 'Categories', COUNT(*) FROM "Category"
UNION ALL
SELECT 'LanguagePacks', COUNT(*) FROM "LanguagePack"
UNION ALL
SELECT 'UISections', COUNT(*) FROM "UISection";
EOF

# 7. Redis 데이터 마이그레이션 (선택적)
echo -e "\n${BLUE}7. Redis 캐시 초기화...${NC}"

# Redis 연결 테스트 (podman exec 사용)
if podman exec revu-redis-local redis-cli -a revu_redis_2024! ping 2>/dev/null | grep -q PONG; then
    echo -e "${GREEN}✅ Redis 연결 성공${NC}"
    
    # 캐시 초기화
    podman exec revu-redis-local redis-cli -a revu_redis_2024! FLUSHDB 2>/dev/null
    echo "Redis 캐시 초기화 완료"
else
    echo -e "${YELLOW}⚠️ Redis 연결 실패 - 건너뜀${NC}"
fi

# 8. 환경 변수 업데이트
echo -e "\n${BLUE}8. 환경 변수 업데이트...${NC}"

if [ ! -f .env.backup ]; then
    cp .env .env.backup
    echo ".env 백업 완료"
fi

# .env.local을 Podman 설정으로 교체
cp .env.local.podman .env.local

# .env도 임시로 로컬 설정으로 변경 (Prisma 때문에)
cat > .env.local.temp <<EOF
DATABASE_URL="postgresql://postgres:revu_local_2024!@localhost:5433/revu_platform?schema=public"
DIRECT_URL="postgresql://postgres:revu_local_2024!@localhost:5433/revu_platform?schema=public"
REDIS_URL="redis://:revu_redis_2024!@localhost:6380/0"
KV_URL="redis://:revu_redis_2024!@localhost:6380/0"
EOF

echo -e "${GREEN}✅ 환경 변수 업데이트 완료${NC}"

# 9. 캐시 재생성
echo -e "\n${BLUE}9. 캐시 재생성...${NC}"
npm run cache:generate:unified || echo -e "${YELLOW}캐시 생성 실패 - 수동으로 실행 필요${NC}"

# 10. 완료
echo -e "\n${GREEN}================================================${NC}"
echo -e "${GREEN}🎉 마이그레이션 완료!${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""
echo "백업 위치: $BACKUP_DIR"
echo ""
echo "연결 정보:"
echo "  PostgreSQL: postgresql://postgres:revu_local_2024!@localhost:5433/revu_platform"
echo "  Redis: redis://:revu_redis_2024!@localhost:6380/0"
echo ""
echo "다음 단계:"
echo "  1. 애플리케이션 테스트: npm run dev"
echo "  2. 데이터 확인: psql -h localhost -p 5433 -U postgres -d revu_platform"
echo ""
echo "롤백 방법:"
echo "  1. cp .env.backup .env"
echo "  2. cp .env.local.backup .env.local"
echo "  3. 원래 Supabase 연결로 복원"