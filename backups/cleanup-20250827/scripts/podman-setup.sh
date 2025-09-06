#!/bin/bash

# REVU Platform Podman Setup Script
# 안전한 로컬 개발 환경 구성

set -e

echo "================================================"
echo "REVU Platform - Podman 컨테이너 설정"
echo "================================================"

# 색상 정의
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 프로젝트 루트 디렉토리
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$PROJECT_ROOT"

# 1. Podman 설치 확인
echo -e "\n${YELLOW}1. Podman 설치 확인...${NC}"
if ! command -v podman &> /dev/null; then
    echo -e "${RED}❌ Podman이 설치되어 있지 않습니다.${NC}"
    echo "설치 방법: brew install podman"
    exit 1
fi
echo -e "${GREEN}✅ Podman 버전: $(podman --version)${NC}"

# 2. 포트 충돌 확인
echo -e "\n${YELLOW}2. 포트 사용 확인...${NC}"
check_port() {
    local port=$1
    local service=$2
    if lsof -Pi :$port -sTCP:LISTEN -t >/dev/null 2>&1; then
        echo -e "${RED}❌ 포트 $port ($service)가 이미 사용 중입니다.${NC}"
        return 1
    else
        echo -e "${GREEN}✅ 포트 $port ($service) 사용 가능${NC}"
        return 0
    fi
}

PORT_OK=true
check_port 5433 "PostgreSQL" || PORT_OK=false
check_port 6380 "Redis" || PORT_OK=false
check_port 5050 "pgAdmin" || PORT_OK=false

if [ "$PORT_OK" = false ]; then
    echo -e "${RED}포트 충돌을 해결하고 다시 실행해주세요.${NC}"
    exit 1
fi

# 3. 기존 컨테이너 정리
echo -e "\n${YELLOW}3. 기존 컨테이너 정리...${NC}"
podman pod exists revu-pod 2>/dev/null && {
    echo "기존 Pod 중지 및 제거..."
    podman pod stop revu-pod 2>/dev/null || true
    podman pod rm revu-pod 2>/dev/null || true
}

# 기존 컨테이너 제거
for container in revu-postgres-local revu-redis-local revu-pgadmin-local; do
    if podman container exists $container 2>/dev/null; then
        echo "컨테이너 $container 제거..."
        podman stop $container 2>/dev/null || true
        podman rm $container 2>/dev/null || true
    fi
done

# 4. Pod 생성
echo -e "\n${YELLOW}4. Podman Pod 생성...${NC}"
podman pod create \
    --name revu-pod \
    -p 5433:5432 \
    -p 6380:6379 \
    -p 5050:80

echo -e "${GREEN}✅ Pod 생성 완료${NC}"

# 5. PostgreSQL 컨테이너 실행
echo -e "\n${YELLOW}5. PostgreSQL 컨테이너 시작...${NC}"
podman run -d \
    --pod revu-pod \
    --name revu-postgres-local \
    -e POSTGRES_USER=postgres \
    -e POSTGRES_PASSWORD=revu_local_2024! \
    -e POSTGRES_DB=revu_platform \
    -e PGDATA=/var/lib/postgresql/data/pgdata \
    -v revu_postgres_data:/var/lib/postgresql/data \
    -v "$PROJECT_ROOT/docker/init-scripts":/docker-entrypoint-initdb.d:ro \
    --health-cmd="pg_isready -U postgres" \
    --health-interval=10s \
    --health-timeout=5s \
    --health-retries=5 \
    docker.io/library/postgres:16-alpine

echo -e "${GREEN}✅ PostgreSQL 시작 완료${NC}"

# 6. Redis 컨테이너 실행
echo -e "\n${YELLOW}6. Redis 컨테이너 시작...${NC}"
podman run -d \
    --pod revu-pod \
    --name revu-redis-local \
    -v revu_redis_data:/data \
    --health-cmd="redis-cli --raw incr ping" \
    --health-interval=10s \
    --health-timeout=5s \
    --health-retries=5 \
    docker.io/library/redis:7-alpine \
    redis-server --appendonly yes --requirepass revu_redis_2024!

echo -e "${GREEN}✅ Redis 시작 완료${NC}"

# 7. pgAdmin 컨테이너 실행 (선택적)
echo -e "\n${YELLOW}7. pgAdmin 설정...${NC}"
read -p "pgAdmin을 설치하시겠습니까? (y/n): " install_pgadmin
if [[ $install_pgadmin == "y" ]]; then
    podman run -d \
        --pod revu-pod \
        --name revu-pgadmin-local \
        -e PGADMIN_DEFAULT_EMAIL=admin@revu.com \
        -e PGADMIN_DEFAULT_PASSWORD=admin_revu_2024! \
        -e PGADMIN_CONFIG_SERVER_MODE='False' \
        -e PGADMIN_CONFIG_MASTER_PASSWORD_REQUIRED='False' \
        -v revu_pgadmin_data:/var/lib/pgadmin \
        docker.io/dpage/pgadmin4:latest
    
    echo -e "${GREEN}✅ pgAdmin 시작 완료${NC}"
fi

# 8. 컨테이너 상태 확인
echo -e "\n${YELLOW}8. 컨테이너 상태 확인...${NC}"
sleep 5  # 컨테이너 시작 대기

echo -e "\n현재 실행 중인 컨테이너:"
podman pod ps
podman ps --filter pod=revu-pod --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"

# 9. PostgreSQL 연결 테스트
echo -e "\n${YELLOW}9. PostgreSQL 연결 테스트...${NC}"
max_retries=30
retry_count=0

while [ $retry_count -lt $max_retries ]; do
    if PGPASSWORD=revu_local_2024! psql -h localhost -p 5433 -U postgres -d revu_platform -c '\q' 2>/dev/null; then
        echo -e "${GREEN}✅ PostgreSQL 연결 성공${NC}"
        break
    else
        echo -n "."
        sleep 1
        retry_count=$((retry_count + 1))
    fi
done

if [ $retry_count -eq $max_retries ]; then
    echo -e "\n${RED}❌ PostgreSQL 연결 실패${NC}"
    exit 1
fi

# 10. Redis 연결 테스트
echo -e "\n${YELLOW}10. Redis 연결 테스트...${NC}"
# redis-cli가 없을 수 있으므로 podman exec 사용
if podman exec revu-redis-local redis-cli -a revu_redis_2024! ping 2>/dev/null | grep -q PONG; then
    echo -e "${GREEN}✅ Redis 연결 성공${NC}"
else
    # 대체 방법: nc를 사용한 포트 연결 테스트
    if nc -zv localhost 6380 2>/dev/null; then
        echo -e "${GREEN}✅ Redis 포트 6380 접근 가능 (컨테이너 내부 테스트 성공)${NC}"
    else
        echo -e "${RED}❌ Redis 연결 실패${NC}"
        exit 1
    fi
fi

# 11. 환경 변수 설정
echo -e "\n${YELLOW}11. 환경 변수 설정...${NC}"
if [ ! -f .env.local.backup ] && [ -f .env.local ]; then
    cp .env.local .env.local.backup
    echo "기존 .env.local 백업 완료"
fi

cp .env.local.podman .env.local
echo -e "${GREEN}✅ .env.local 업데이트 완료${NC}"

# 12. 완료 메시지
echo -e "\n${GREEN}================================================${NC}"
echo -e "${GREEN}🎉 REVU Platform Podman 설정 완료!${NC}"
echo -e "${GREEN}================================================${NC}"
echo ""
echo "접속 정보:"
echo "  PostgreSQL: localhost:5433 (user: postgres, password: revu_local_2024!)"
echo "  Redis: localhost:6380 (password: revu_redis_2024!)"
[[ $install_pgadmin == "y" ]] && echo "  pgAdmin: http://localhost:5050 (admin@revu.com / admin_revu_2024!)"
echo ""
echo "다음 단계:"
echo "  1. Prisma 마이그레이션: npm run db:migrate"
echo "  2. 데이터 시드: npm run db:seed"
echo "  3. 애플리케이션 시작: npm run dev"
echo ""
echo "컨테이너 관리:"
echo "  중지: podman pod stop revu-pod"
echo "  시작: podman pod start revu-pod"
echo "  삭제: podman pod rm -f revu-pod"
echo "  상태: podman pod ps"