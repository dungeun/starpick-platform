-- StarPick 초기 데이터 시드
-- 데모 계정과 샘플 데이터

-- 비밀번호는 모두 bcrypt로 해시된 'password2024' 입니다
-- 실제로는 애플리케이션에서 bcrypt 라이브러리를 사용해서 해시해야 합니다

-- 관리자 계정
INSERT INTO users (email, password, name, type) VALUES
('admin@starpick.co.kr', '$2a$10$YourHashedPasswordHere', 'StarPick Admin', 'ADMIN');

-- 연예인 계정들
INSERT INTO users (email, password, name, type, phone) VALUES
('kimstar@starpick.co.kr', '$2a$10$YourHashedPasswordHere', '김스타', 'ENTERTAINER', '010-1111-2222'),
('leecomedy@starpick.co.kr', '$2a$10$YourHashedPasswordHere', '이코미디', 'ENTERTAINER', '010-3333-4444'),
('parksinger@starpick.co.kr', '$2a$10$YourHashedPasswordHere', '박가수', 'ENTERTAINER', '010-5555-6666'),
('choimc@starpick.co.kr', '$2a$10$YourHashedPasswordHere', '최MC', 'ENTERTAINER', '010-7777-8888'),
('jungdancer@starpick.co.kr', '$2a$10$YourHashedPasswordHere', '정댄서', 'ENTERTAINER', '010-9999-0000');

-- 클라이언트 계정들
INSERT INTO users (email, password, name, type, phone) VALUES
('event1@client.com', '$2a$10$YourHashedPasswordHere', '이벤트기획사', 'CLIENT', '02-1234-5678'),
('wedding@client.com', '$2a$10$YourHashedPasswordHere', '웨딩컴퍼니', 'CLIENT', '02-2222-3333'),
('corporate@client.com', '$2a$10$YourHashedPasswordHere', '기업행사팀', 'CLIENT', '02-4444-5555');

-- 연예인 프로필 추가
INSERT INTO entertainer_profiles (
  user_id, category, description, profile_image, price_per_event,
  instagram, instagram_followers, youtube, youtube_subscribers,
  tiktok, tiktok_followers, total_followers, rating
) VALUES
(2, 'SINGER', '7년차 실력파 가수입니다. 발라드, 댄스, 트로트까지 다양한 장르 가능합니다.', 
 '/images/kimstar.jpg', 3000000, 
 '@kimstar_official', 15400, 'kimstar_channel', 8200, 
 '@kimstar_tiktok', 12100, 35700, 4.8),

(3, 'COMEDIAN', '웃음이 필요한 곳이라면 어디든! 10년차 개그맨입니다.', 
 '/images/leecomedy.jpg', 2000000,
 '@leecomedy', 25000, 'leecomedy_tv', 18000,
 '@funny_lee', 30000, 73000, 4.9),

(4, 'SINGER', 'K-POP 전문 싱어입니다. 댄스 퍼포먼스와 라이브 동시 가능!', 
 '/images/parksinger.jpg', 2500000,
 '@park_singer', 45000, 'parksinger_official', 35000,
 NULL, 0, 80000, 4.7),

(5, 'MC', '결혼식, 기업행사, 축제 등 다양한 행사 진행 경험이 있습니다.', 
 '/images/choimc.jpg', 1500000,
 '@choi_mc', 8000, NULL, 0,
 '@mc_choi', 5000, 13000, 4.6),

(6, 'DANCER', '스트릿댄스부터 한국무용까지, 모든 춤을 추는 댄서입니다.', 
 '/images/jungdancer.jpg', 1800000,
 '@jung_dancer', 20000, 'dancewith_jung', 15000,
 '@dance_jung', 25000, 60000, 4.5);

-- 클라이언트 프로필 추가
INSERT INTO client_profiles (user_id, company_name, business_number, address, description) VALUES
(7, '스타이벤트', '123-45-67890', '서울시 강남구 테헤란로 123', '각종 기업행사 및 페스티벌 기획 전문'),
(8, '드림웨딩', '234-56-78901', '서울시 서초구 서초대로 456', '프리미엄 웨딩 플래닝 전문 업체'),
(9, '코포레이트플러스', '345-67-89012', '서울시 중구 을지로 789', '대기업 행사 기획 및 운영');

-- 샘플 이벤트 데이터
INSERT INTO events (
  client_id, entertainer_id, title, description, event_date, event_time,
  location, budget, status, duration_hours, audience_size, event_type
) VALUES
(7, 2, '봄맞이 기업 단합대회', '직원들을 위한 봄맞이 단합대회에서 축하공연을 부탁드립니다.', 
 '2024-03-15', '18:00:00', '서울 잠실체육관', 5000000, 'CONFIRMED', 2, 500, '기업행사'),

(8, 5, '김철수♥이영희 결혼식', '결혼식 사회를 부탁드립니다. 격식있고 감동적인 진행 원합니다.', 
 '2024-03-20', '14:00:00', '서울 웨딩홀', 1500000, 'CONFIRMED', 3, 200, '결혼식'),

(9, 3, '창립 10주년 기념식', '창립기념식에서 직원들을 위한 개그 공연을 부탁드립니다.', 
 '2024-04-01', '19:00:00', '본사 대강당', 3000000, 'PENDING', 1, 300, '기념식'),

(7, 4, '여름 페스티벌', '야외 여름 페스티벌 메인 무대 공연입니다.', 
 '2024-07-15', '20:00:00', '한강공원', 8000000, 'PENDING', 3, 2000, '페스티벌'),

(8, NULL, '가을 결혼식', '10월 결혼식 사회자를 찾고 있습니다.', 
 '2024-10-10', '15:00:00', '부산 웨딩홀', 1200000, 'PENDING', 3, 150, '결혼식');

-- 샘플 리뷰 데이터
INSERT INTO reviews (event_id, reviewer_id, entertainer_id, rating, comment) VALUES
(1, 7, 2, 5, '정말 프로페셔널하고 멋진 공연이었습니다! 직원들이 모두 만족했어요.'),
(2, 8, 5, 5, '결혼식을 너무 감동적으로 진행해주셔서 감사합니다. 하객들도 칭찬이 자자했어요.');

-- 포트폴리오 이미지 샘플
INSERT INTO portfolio_images (entertainer_id, image_url, caption, display_order) VALUES
(2, '/portfolio/kimstar_1.jpg', '2023 여름 콘서트', 1),
(2, '/portfolio/kimstar_2.jpg', '방송 출연', 2),
(3, '/portfolio/leecomedy_1.jpg', 'TV 개그 프로그램', 1),
(4, '/portfolio/parksinger_1.jpg', '뮤직비디오 촬영', 1),
(5, '/portfolio/choimc_1.jpg', '대형 이벤트 진행', 1);

-- 알림 샘플
INSERT INTO notifications (user_id, title, message, is_read) VALUES
(2, '새로운 이벤트 요청', '여름 페스티벌 출연 요청이 있습니다.', FALSE),
(5, '예약 확정', '3월 20일 결혼식 사회가 확정되었습니다.', TRUE),
(7, '리뷰가 등록되었습니다', '김스타님에 대한 5점 리뷰가 등록되었습니다.', FALSE);

-- 통계 확인
SELECT 'Users' as table_name, COUNT(*) as count FROM users
UNION ALL
SELECT 'Entertainers', COUNT(*) FROM entertainer_profiles
UNION ALL
SELECT 'Clients', COUNT(*) FROM client_profiles
UNION ALL
SELECT 'Events', COUNT(*) FROM events
UNION ALL
SELECT 'Reviews', COUNT(*) FROM reviews;