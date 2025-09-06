-- 헤더 메뉴 통합을 위한 PostgreSQL 테이블 생성
-- 기존 header.json의 메뉴를 DB로 옮기고 Admin과 연동

-- 헤더 메뉴 테이블 생성
CREATE TABLE IF NOT EXISTS header_menus (
    id SERIAL PRIMARY KEY,
    menu_id VARCHAR(100) UNIQUE NOT NULL,
    label VARCHAR(100) NOT NULL,
    href VARCHAR(200) NOT NULL,
    icon VARCHAR(20),
    visible BOOLEAN DEFAULT true,
    order_index INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_header_menus_visible ON header_menus(visible);
CREATE INDEX IF NOT EXISTS idx_header_menus_order ON header_menus(order_index);

-- 기존 header.json 데이터 마이그레이션
INSERT INTO header_menus (menu_id, label, href, order_index, visible) VALUES
('hospital', '병원', '/category/hospital', 1, true),
('campaign', '캠페인', '/category/campaign', 2, true),
('review', '구매평', '/category/review', 3, true),
('community', '커뮤니티', '/community', 4, true)
ON CONFLICT (menu_id) DO UPDATE SET
    label = EXCLUDED.label,
    href = EXCLUDED.href,
    order_index = EXCLUDED.order_index,
    visible = EXCLUDED.visible,
    updated_at = CURRENT_TIMESTAMP;

-- 업데이트 시간 자동 갱신 트리거
CREATE OR REPLACE FUNCTION update_header_menu_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS trigger_update_header_menu_updated_at ON header_menus;
CREATE TRIGGER trigger_update_header_menu_updated_at
    BEFORE UPDATE ON header_menus
    FOR EACH ROW
    EXECUTE PROCEDURE update_header_menu_updated_at();