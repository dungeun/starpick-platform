-- Revu Platform Database Initialization Script
-- 이 스크립트는 컨테이너 첫 실행 시 자동으로 실행됩니다

-- Extensions 활성화
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "citext";

-- 성능 최적화 설정
ALTER SYSTEM SET shared_buffers = '256MB';
ALTER SYSTEM SET effective_cache_size = '1GB';
ALTER SYSTEM SET maintenance_work_mem = '64MB';
ALTER SYSTEM SET work_mem = '4MB';
ALTER SYSTEM SET max_connections = 100;

-- 로깅 설정
ALTER SYSTEM SET log_statement = 'all';
ALTER SYSTEM SET log_duration = on;
ALTER SYSTEM SET log_min_duration_statement = 100; -- 100ms 이상 쿼리 로깅

-- 기본 스키마 생성
CREATE SCHEMA IF NOT EXISTS public;
GRANT ALL ON SCHEMA public TO postgres;
GRANT ALL ON SCHEMA public TO public;

-- 기본 권한 설정
ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT ALL ON TABLES TO postgres;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT ALL ON SEQUENCES TO postgres;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
GRANT ALL ON FUNCTIONS TO postgres;

-- 타임존 설정
SET timezone = 'Asia/Seoul';

-- 설정 적용
SELECT pg_reload_conf();

-- 초기화 완료 메시지
DO $$
BEGIN
  RAISE NOTICE 'Revu Platform Database initialized successfully!';
  RAISE NOTICE 'Database: revu_platform';
  RAISE NOTICE 'User: postgres';
  RAISE NOTICE 'Port: 5432 (mapped to 5433)';
END $$;