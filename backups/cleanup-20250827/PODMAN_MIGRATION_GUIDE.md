# Podman 로컬 환경 마이그레이션 가이드

## 개요
프로덕션 환경과 동일한 구성으로 로컬 개발 환경을 구축하기 위해 Podman 컨테이너를 사용합니다.

## 사전 요구사항

### 1. Podman 설치
```bash
# macOS
brew install podman

# Podman 머신 초기화 (최초 1회)
podman machine init
podman machine start

# 설치 확인
podman --version
```

### 2. PostgreSQL 클라이언트 설치
```bash
# psql 명령어 사용을 위해
brew install postgresql
```

### 3. Redis 클라이언트 설치
```bash
# redis-cli 명령어 사용을 위해
brew install redis
```

## 마이그레이션 단계

### Step 1: 현재 상태 백업
```bash
# 현재 환경 변수 백업
cp .env .env.backup
cp .env.local .env.local.backup

# 현재 캐시 백업 (있는 경우)
cp -r public/cache public/cache.backup
```

### Step 2: Podman 컨테이너 설정 및 실행
```bash
# 컨테이너 설정 및 실행
./scripts/podman-setup.sh

# 실행 후 다음 정보가 표시됩니다:
# - PostgreSQL: localhost:5433 (user: postgres, password: revu_local_2024!)
# - Redis: localhost:6380 (password: revu_redis_2024!)
# - pgAdmin: http://localhost:5050 (선택적)
```

### Step 3: 데이터 마이그레이션
```bash
# Supabase에서 로컬 PostgreSQL로 데이터 마이그레이션
./scripts/migrate-to-podman.sh

# 이 스크립트는 다음 작업을 수행합니다:
# 1. Supabase 데이터베이스 백업
# 2. 로컬 PostgreSQL 초기화
# 3. 데이터 복원
# 4. Prisma 마이그레이션
# 5. 데이터 검증
# 6. Redis 초기화
# 7. 환경 변수 업데이트
```

### Step 4: 애플리케이션 테스트
```bash
# 개발 서버 시작
npm run dev

# 브라우저에서 확인
open http://localhost:3000
```

## 컨테이너 관리

### 컨테이너 상태 확인
```bash
# Pod 상태
podman pod ps

# 개별 컨테이너 상태
podman ps --filter pod=revu-pod

# 로그 확인
podman logs revu-postgres-local
podman logs revu-redis-local
```

### 컨테이너 시작/중지
```bash
# 전체 Pod 중지
podman pod stop revu-pod

# 전체 Pod 시작
podman pod start revu-pod

# 개별 컨테이너 재시작
podman restart revu-postgres-local
podman restart revu-redis-local
```

### 컨테이너 제거
```bash
# Pod 및 모든 컨테이너 제거
podman pod rm -f revu-pod

# 볼륨 제거 (데이터 삭제 주의!)
podman volume rm revu_postgres_data
podman volume rm revu_redis_data
```

## 데이터베이스 접속

### psql로 직접 접속
```bash
PGPASSWORD=revu_local_2024! psql -h localhost -p 5433 -U postgres -d revu_platform
```

### pgAdmin 웹 인터페이스
```
URL: http://localhost:5050
Email: admin@revu.com
Password: admin_revu_2024!

서버 추가 시:
- Host: localhost
- Port: 5433
- Username: postgres
- Password: revu_local_2024!
```

## Redis 접속

### redis-cli로 접속
```bash
redis-cli -h localhost -p 6380 -a revu_redis_2024!

# 기본 명령어
> PING
> INFO
> KEYS *
> FLUSHDB  # 모든 키 삭제 (주의!)
```

## 환경 변수 설정

### 로컬 개발용 (.env.local)
```env
# PostgreSQL (Podman)
DATABASE_URL="postgresql://postgres:revu_local_2024!@localhost:5433/revu_platform?schema=public"
DIRECT_URL="postgresql://postgres:revu_local_2024!@localhost:5433/revu_platform?schema=public"

# Redis (Podman)
REDIS_URL="redis://:revu_redis_2024!@localhost:6380/0"
KV_URL="redis://:revu_redis_2024!@localhost:6380/0"
```

### 프로덕션 복원 (.env)
```bash
# 프로덕션 환경으로 복원
cp .env.backup .env
cp .env.local.backup .env.local
```

## 트러블슈팅

### 포트 충돌 문제
```bash
# 사용 중인 포트 확인
lsof -i :5433  # PostgreSQL
lsof -i :6380  # Redis
lsof -i :5050  # pgAdmin

# 해결 방법:
# 1. docker/podman-compose.yml에서 포트 변경
# 2. .env.local.podman에서 연결 포트 변경
```

### PostgreSQL 연결 실패
```bash
# 컨테이너 상태 확인
podman logs revu-postgres-local

# 헬스체크
podman exec revu-postgres-local pg_isready -U postgres

# 재시작
podman restart revu-postgres-local
```

### Redis 연결 실패
```bash
# 컨테이너 로그 확인
podman logs revu-redis-local

# 연결 테스트
redis-cli -h localhost -p 6380 -a revu_redis_2024! ping

# 재시작
podman restart revu-redis-local
```

### Prisma 마이그레이션 오류
```bash
# 스키마 동기화
npx prisma db push

# 마이그레이션 리셋 (주의: 데이터 삭제)
npx prisma migrate reset

# 마이그레이션 상태 확인
npx prisma migrate status
```

## 성능 최적화

### PostgreSQL 튜닝
```sql
-- 컨테이너 내부에서 실행
ALTER SYSTEM SET shared_buffers = '512MB';
ALTER SYSTEM SET effective_cache_size = '2GB';
ALTER SYSTEM SET work_mem = '8MB';
ALTER SYSTEM SET maintenance_work_mem = '128MB';
SELECT pg_reload_conf();
```

### Redis 설정
```bash
# redis.conf 수정 또는 런타임 설정
redis-cli -h localhost -p 6380 -a revu_redis_2024! CONFIG SET maxmemory 256mb
redis-cli -h localhost -p 6380 -a revu_redis_2024! CONFIG SET maxmemory-policy allkeys-lru
```

## 백업 및 복원

### PostgreSQL 백업
```bash
# 전체 백업
PGPASSWORD=revu_local_2024! pg_dump -h localhost -p 5433 -U postgres \
  -d revu_platform > backup_$(date +%Y%m%d).sql

# 특정 테이블만 백업
PGPASSWORD=revu_local_2024! pg_dump -h localhost -p 5433 -U postgres \
  -d revu_platform -t "Campaign" -t "User" > partial_backup.sql
```

### PostgreSQL 복원
```bash
# 전체 복원
PGPASSWORD=revu_local_2024! psql -h localhost -p 5433 -U postgres \
  -d revu_platform < backup.sql
```

### Redis 백업
```bash
# RDB 스냅샷 생성
redis-cli -h localhost -p 6380 -a revu_redis_2024! BGSAVE

# 백업 파일 위치 확인
podman exec revu-redis-local ls /data
```

## 모니터링

### 리소스 사용량 확인
```bash
# CPU, 메모리 사용량
podman stats revu-postgres-local revu-redis-local

# 디스크 사용량
podman system df
```

### 로그 모니터링
```bash
# 실시간 로그 확인
podman logs -f revu-postgres-local
podman logs -f revu-redis-local

# 특정 시간 이후 로그
podman logs --since 1h revu-postgres-local
```

## 체크리스트

### 마이그레이션 전
- [ ] 현재 환경 변수 백업
- [ ] 현재 데이터베이스 백업
- [ ] Podman 설치 및 실행 확인
- [ ] 필요한 포트 사용 가능 확인

### 마이그레이션 후
- [ ] PostgreSQL 연결 테스트
- [ ] Redis 연결 테스트
- [ ] Prisma 마이그레이션 성공
- [ ] 애플리케이션 정상 실행
- [ ] 데이터 무결성 확인
- [ ] 캐시 시스템 동작 확인

## 지원

문제 발생 시:
1. 컨테이너 로그 확인: `podman logs [container-name]`
2. 환경 변수 확인: `.env.local`의 연결 정보 검증
3. 네트워크 확인: `podman network ls` 및 `podman port [container-name]`
4. 백업에서 복원: 백업 파일 사용하여 이전 상태로 복원