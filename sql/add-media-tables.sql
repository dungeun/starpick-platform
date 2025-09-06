-- 기획사 프로필 확장 (기존 client_profiles 테이블에 컬럼 추가)
ALTER TABLE client_profiles ADD COLUMN IF NOT EXISTS profile_image VARCHAR(500);
ALTER TABLE client_profiles ADD COLUMN IF NOT EXISTS cover_image VARCHAR(500);
ALTER TABLE client_profiles ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE client_profiles ADD COLUMN IF NOT EXISTS website VARCHAR(255);
ALTER TABLE client_profiles ADD COLUMN IF NOT EXISTS instagram VARCHAR(100);
ALTER TABLE client_profiles ADD COLUMN IF NOT EXISTS youtube VARCHAR(100);
ALTER TABLE client_profiles ADD COLUMN IF NOT EXISTS established_date DATE;
ALTER TABLE client_profiles ADD COLUMN IF NOT EXISTS employee_count INTEGER;

-- 미디어 아이템 테이블 생성
CREATE TABLE IF NOT EXISTS client_media (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type VARCHAR(10) NOT NULL CHECK (type IN ('image', 'video')),
    url VARCHAR(500) NOT NULL,
    thumbnail_url VARCHAR(500),
    title VARCHAR(255),
    description TEXT,
    view_count INTEGER DEFAULT 0,
    like_count INTEGER DEFAULT 0,
    is_featured BOOLEAN DEFAULT FALSE,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_client_media_client_id ON client_media(client_id);
CREATE INDEX IF NOT EXISTS idx_client_media_type ON client_media(type);
CREATE INDEX IF NOT EXISTS idx_client_media_featured ON client_media(is_featured);
CREATE INDEX IF NOT EXISTS idx_client_media_created ON client_media(created_at DESC);

-- 프로젝트 테이블 생성 (매칭 관리용)
CREATE TABLE IF NOT EXISTS projects (
    id SERIAL PRIMARY KEY,
    client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    event_date DATE,
    event_time TIME,
    location VARCHAR(500),
    budget_min INTEGER,
    budget_max INTEGER,
    required_performers INTEGER DEFAULT 1,
    category VARCHAR(50),
    status VARCHAR(20) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'in_progress', 'completed', 'cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 매칭 요청 테이블
CREATE TABLE IF NOT EXISTS matching_requests (
    id SERIAL PRIMARY KEY,
    project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    entertainer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    client_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'cancelled')),
    message TEXT,
    response_message TEXT,
    proposed_fee INTEGER,
    final_fee INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMP,
    UNIQUE(project_id, entertainer_id)
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_projects_client_id ON projects(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_matching_requests_project ON matching_requests(project_id);
CREATE INDEX IF NOT EXISTS idx_matching_requests_entertainer ON matching_requests(entertainer_id);
CREATE INDEX IF NOT EXISTS idx_matching_requests_client ON matching_requests(client_id);
CREATE INDEX IF NOT EXISTS idx_matching_requests_status ON matching_requests(status);

-- 샘플 데이터 삽입 (기획사 프로필 업데이트)
UPDATE client_profiles 
SET 
    description = '최고의 이벤트를 만들어드립니다. 10년 이상의 경험과 노하우로 성공적인 행사를 보장합니다.',
    website = 'https://starevent.co.kr',
    instagram = '@starevent_official',
    youtube = 'StarEventChannel',
    established_date = '2015-03-15',
    employee_count = 25
WHERE user_id = (SELECT id FROM users WHERE email = 'event1@client.com');

-- 샘플 미디어 데이터
INSERT INTO client_media (client_id, type, url, title, description, view_count, like_count, is_featured) VALUES
((SELECT id FROM users WHERE email = 'event1@client.com'), 'image', 'https://via.placeholder.com/600x600/FF6B6B/FFFFFF?text=Wedding+Event', '대형 웨딩 이벤트', '500명 규모의 웨딩 이벤트 진행', 1234, 89, true),
((SELECT id FROM users WHERE email = 'event1@client.com'), 'image', 'https://via.placeholder.com/600x600/4ECDC4/FFFFFF?text=Corporate+Event', '기업 연말 행사', 'SK그룹 연말 파티 기획 및 진행', 2341, 156, false),
((SELECT id FROM users WHERE email = 'event1@client.com'), 'video', 'https://www.youtube.com/embed/dQw4w9WgXcQ', '2024 신년 행사 하이라이트', '신년 행사 영상 스케치', 12340, 890, true),
((SELECT id FROM users WHERE email = 'wedding@client.com'), 'image', 'https://via.placeholder.com/600x600/95E1D3/FFFFFF?text=Luxury+Wedding', '럭셔리 웨딩', '호텔 웨딩 전문 기획', 5678, 234, true),
((SELECT id FROM users WHERE email = 'corporate@client.com'), 'image', 'https://via.placeholder.com/600x600/FFE66D/FFFFFF?text=Conference', '국제 컨퍼런스', 'COEX 국제 컨퍼런스 진행', 3456, 178, false);

-- 샘플 프로젝트 데이터
INSERT INTO projects (client_id, title, description, event_date, location, budget_min, budget_max, category, status) VALUES
((SELECT id FROM users WHERE email = 'event1@client.com'), '기업 창립 50주년 행사', '대규모 창립 기념 행사를 준비합니다', '2024-05-15', '서울 워커힐 호텔', 5000000, 10000000, 'CORPORATE', 'published'),
((SELECT id FROM users WHERE email = 'wedding@client.com'), '프리미엄 웨딩 이벤트', '300명 규모의 럭셔리 웨딩', '2024-06-20', '신라호텔', 3000000, 5000000, 'WEDDING', 'published'),
((SELECT id FROM users WHERE email = 'corporate@client.com'), 'IT 컨퍼런스 2024', '글로벌 IT 기업 컨퍼런스', '2024-04-10', 'COEX', 8000000, 15000000, 'CONFERENCE', 'in_progress');

-- 샘플 매칭 요청 데이터
INSERT INTO matching_requests (project_id, entertainer_id, client_id, status, message, proposed_fee) VALUES
(1, (SELECT id FROM users WHERE email = 'kimstar@starpick.co.kr'), (SELECT id FROM users WHERE email = 'event1@client.com'), 'pending', '축하 공연 요청드립니다', 2000000),
(1, (SELECT id FROM users WHERE email = 'choimc@starpick.co.kr'), (SELECT id FROM users WHERE email = 'event1@client.com'), 'accepted', 'MC 진행 요청', 1500000),
(2, (SELECT id FROM users WHERE email = 'parksinger@starpick.co.kr'), (SELECT id FROM users WHERE email = 'wedding@client.com'), 'pending', '축가 요청', 1000000);