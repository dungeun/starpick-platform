-- StarPick Database Schema
-- PostgreSQL 전용 스키마 (Prisma 사용 안 함)

-- 사용자 유형 ENUM
CREATE TYPE user_type AS ENUM ('ENTERTAINER', 'CLIENT', 'ADMIN');

-- 연예인 카테고리 ENUM  
CREATE TYPE entertainer_category AS ENUM (
  'SINGER',      -- 가수
  'MC',          -- MC/사회자
  'COMEDIAN',    -- 개그맨
  'ACTOR',       -- 배우
  'MODEL',       -- 모델
  'DANCER',      -- 댄서
  'MAGICIAN',    -- 마술사
  'BAND',        -- 밴드
  'DJ',          -- DJ
  'TROT',        -- 트로트가수
  'INFLUENCER'   -- 인플루언서
);

-- 이벤트 상태 ENUM
CREATE TYPE event_status AS ENUM ('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED');

-- 사용자 테이블
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  name VARCHAR(100) NOT NULL,
  type user_type NOT NULL,
  phone VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 연예인 프로필 테이블
CREATE TABLE entertainer_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category entertainer_category NOT NULL,
  description TEXT,
  profile_image VARCHAR(500),
  price_per_event INTEGER,
  
  -- SNS 계정 정보
  instagram VARCHAR(100),
  instagram_followers INTEGER DEFAULT 0,
  youtube VARCHAR(100),
  youtube_subscribers INTEGER DEFAULT 0,
  tiktok VARCHAR(100),
  tiktok_followers INTEGER DEFAULT 0,
  naver_blog VARCHAR(100),
  naver_blog_followers INTEGER DEFAULT 0,
  
  total_followers INTEGER DEFAULT 0,
  rating DECIMAL(3,2) DEFAULT 0.0,
  total_events INTEGER DEFAULT 0,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 클라이언트(고객) 프로필 테이블
CREATE TABLE client_profiles (
  id SERIAL PRIMARY KEY,
  user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(200),
  business_number VARCHAR(50),
  address TEXT,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 이벤트 요청 테이블
CREATE TABLE events (
  id SERIAL PRIMARY KEY,
  client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entertainer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  
  title VARCHAR(200) NOT NULL,
  description TEXT,
  event_date DATE NOT NULL,
  event_time TIME,
  location VARCHAR(300),
  budget INTEGER,
  status event_status DEFAULT 'PENDING',
  
  -- 이벤트 세부 정보
  duration_hours INTEGER DEFAULT 2,
  audience_size INTEGER,
  event_type VARCHAR(100),
  special_requirements TEXT,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 리뷰 테이블
CREATE TABLE reviews (
  id SERIAL PRIMARY KEY,
  event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  reviewer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entertainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 포트폴리오 이미지 테이블
CREATE TABLE portfolio_images (
  id SERIAL PRIMARY KEY,
  entertainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  image_url VARCHAR(500) NOT NULL,
  caption VARCHAR(200),
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 알림 테이블
CREATE TABLE notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  message TEXT,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 인덱스 추가 (성능 최적화)
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_type ON users(type);
CREATE INDEX idx_entertainer_category ON entertainer_profiles(category);
CREATE INDEX idx_events_client ON events(client_id);
CREATE INDEX idx_events_entertainer ON events(entertainer_id);
CREATE INDEX idx_events_status ON events(status);
CREATE INDEX idx_events_date ON events(event_date);
CREATE INDEX idx_reviews_entertainer ON reviews(entertainer_id);
CREATE INDEX idx_notifications_user ON notifications(user_id);

-- 업데이트 시간 자동 갱신 트리거
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_entertainer_profiles_updated_at BEFORE UPDATE ON entertainer_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_client_profiles_updated_at BEFORE UPDATE ON client_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();