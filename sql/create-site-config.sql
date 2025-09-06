-- site_config 테이블 생성 (사이트 설정 관리용)
CREATE TABLE IF NOT EXISTS site_config (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) UNIQUE NOT NULL,
    value TEXT NOT NULL,
    description VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_site_config_key ON site_config(key);

-- 기본 설정값 삽입
INSERT INTO site_config (key, value, description) VALUES
('general', '{"siteName":"StarPick","siteDescription":"연예인 매칭 플랫폼","supportEmail":"support@starpick.co.kr","maintenanceMode":false,"registrationEnabled":true,"emailVerificationRequired":true}', '일반 사이트 설정'),
('website', '{"logo":"/logo.svg","favicon":"/favicon.svg","primaryColor":"#3B82F6","secondaryColor":"#10B981","footerEnabled":true,"footerText":"© 2024 StarPick. All rights reserved.","footerLinks":[{"title":"이용약관","url":"/terms","newWindow":false},{"title":"개인정보처리방침","url":"/privacy","newWindow":false},{"title":"고객지원","url":"/support","newWindow":false},{"title":"회사소개","url":"/about","newWindow":false}],"socialLinks":{"facebook":"","twitter":"","instagram":"","youtube":"","linkedin":""},"seo":{"metaTitle":"StarPick - 연예인 매칭 플랫폼","metaDescription":"최고의 연예인과 기획사를 연결하는 매칭 플랫폼입니다.","metaKeywords":"연예인,매칭,기획사,이벤트,공연","ogImage":"/og-image.svg"},"analytics":{"googleAnalyticsId":"","facebookPixelId":"","hotjarId":""}}', '웹사이트 설정')
ON CONFLICT (key) DO UPDATE SET
    value = EXCLUDED.value,
    updated_at = CURRENT_TIMESTAMP;

-- 업데이트 시간 자동 갱신 트리거
CREATE OR REPLACE FUNCTION update_site_config_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS trigger_update_site_config_updated_at ON site_config;
CREATE TRIGGER trigger_update_site_config_updated_at
    BEFORE UPDATE ON site_config
    FOR EACH ROW
    EXECUTE PROCEDURE update_site_config_updated_at();