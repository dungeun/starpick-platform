# 🎭 공연중계플랫폼 개발 문서

## 📋 프로젝트 개요

### 플랫폼 목표
- **기획사**: 소속 연예인 관리 및 행사 매칭
- **행사 주최자**: 연예인 섭외 및 행사 진행
- **평점 시스템**: 노쇼 방지 및 신뢰도 관리

## 🏗️ 시스템 아키텍처

### 기술 스택 (현재 유지)
- **Frontend**: Next.js 14, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes, PostgreSQL
- **Infrastructure**: Vercel, Supabase
- **State Management**: Zustand
- **Authentication**: JWT

## 👥 사용자 유형 및 역할

### 1. 기획사 (Agency) - 기존 Business 역할 대체
- 소속 연예인 프로필 관리
- 행사 제안 수신 및 관리
- 스케줄 관리
- 평점 및 리뷰 관리

### 2. 행사 주최자 (Event Organizer) - 기존 Influencer 역할 대체
- 연예인 검색 및 필터링
- 행사 의뢰 생성
- 기획사와 연락 (전화 연결)
- 행사 후 평점 등록

### 3. 관리자 (Admin)
- 플랫폼 전체 관리
- 분쟁 중재
- 평점 시스템 관리

## 📊 데이터베이스 스키마

### 핵심 테이블 구조

```sql
-- 기획사 테이블 (기존 businesses 대체)
CREATE TABLE agencies (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT,
    rating DECIMAL(3,2) DEFAULT 0,
    total_events INTEGER DEFAULT 0,
    no_show_count INTEGER DEFAULT 0,
    verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);

-- 연예인 테이블 (기존 campaigns 대체)
CREATE TABLE entertainers (
    id TEXT PRIMARY KEY,
    agency_id TEXT REFERENCES agencies(id),
    name TEXT NOT NULL,
    category TEXT NOT NULL, -- '가수', 'MC', '개그맨', '배우', '모델' 등
    profile_image TEXT,
    bio TEXT,
    career_highlights TEXT[],
    performance_fee_min DECIMAL,
    performance_fee_max DECIMAL,
    available_regions TEXT[],
    rating DECIMAL(3,2) DEFAULT 0,
    total_events INTEGER DEFAULT 0,
    status TEXT DEFAULT 'ACTIVE', -- ACTIVE, INACTIVE, BUSY
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);

-- 행사 의뢰 테이블 (기존 campaign_applications 대체)
CREATE TABLE event_requests (
    id TEXT PRIMARY KEY,
    organizer_id TEXT REFERENCES users(id),
    entertainer_id TEXT REFERENCES entertainers(id),
    agency_id TEXT REFERENCES agencies(id),
    event_name TEXT NOT NULL,
    event_type TEXT, -- '축제', '행사', '결혼식', '기업행사' 등
    event_date DATE NOT NULL,
    event_time TIME NOT NULL,
    venue_address TEXT NOT NULL,
    expected_audience INTEGER,
    budget DECIMAL,
    requirements TEXT,
    organizer_phone TEXT, -- 초기에는 숨김
    agency_phone TEXT, -- 초기에는 숨김
    status TEXT DEFAULT 'PENDING', -- PENDING, ACCEPTED, REJECTED, MATCHED, COMPLETED, CANCELLED
    matched_at TIMESTAMP, -- 매칭 성립 시간
    phone_revealed_at TIMESTAMP, -- 연락처 공개 시간
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP
);

-- 평점 테이블
CREATE TABLE ratings (
    id TEXT PRIMARY KEY,
    event_request_id TEXT REFERENCES event_requests(id),
    rater_type TEXT, -- 'ORGANIZER' or 'AGENCY'
    rater_id TEXT REFERENCES users(id),
    rated_id TEXT, -- agency_id or organizer_id
    rating INTEGER CHECK (rating >= 1 AND rating <= 5),
    comment TEXT,
    no_show BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 연예인 미디어 테이블
CREATE TABLE entertainer_media (
    id TEXT PRIMARY KEY,
    entertainer_id TEXT REFERENCES entertainers(id),
    media_type TEXT, -- 'VIDEO', 'IMAGE'
    media_url TEXT NOT NULL,
    thumbnail_url TEXT,
    title TEXT,
    description TEXT,
    order_index INTEGER,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## 🔄 주요 기능 흐름

### 1. 기획사 플로우
```
1. 회원가입/로그인
2. 기획사 프로필 생성
3. 소속 연예인 등록
   - 프로필 정보 입력
   - 카테고리 선택
   - 공연료 범위 설정
   - 활동 지역 설정
4. 행사 의뢰 수신
5. 의뢰 검토
6. 수락/거절 결정
7. [수락 시] 연락처 자동 공개 → 매칭 성립
8. 행사 진행
9. 상호 평점 등록
```

### 2. 행사 주최자 플로우
```
1. 회원가입/로그인
2. 연예인 검색
   - 카테고리 필터
   - 지역 필터
   - 예산 필터
   - 평점 필터
3. 연예인 상세 보기
4. 행사 의뢰 작성 및 제출
5. 기획사 응답 대기
6. [매칭 성립 시] 연락처 확인
7. 기획사와 직접 협의
8. 행사 진행 후 상호 평점 등록
```

## 🎯 핵심 기능 구현

### 1. 매칭 시스템
```typescript
// 매칭 플로우
interface MatchingSystem {
  // 행사 의뢰 생성 (연락처 미공개)
  createEventRequest(data: EventRequestData): Promise<EventRequest>;
  
  // 기획사 수락/거절
  handleAgencyResponse(
    requestId: string, 
    response: 'ACCEPT' | 'REJECT',
    message?: string
  ): Promise<MatchResult>;
  
  // 매칭 성립 시 연락처 공개
  revealContactInfo(requestId: string): Promise<ContactInfo>;
  
  // 매칭 통계
  getMatchingStats(): Promise<MatchingStats>;
}

// 구현 예시
const handleAgencyAcceptance = async (requestId: string) => {
  // 1. 상태 업데이트
  const request = await updateEventRequest(requestId, {
    status: 'MATCHED',
    matched_at: new Date()
  });
  
  // 2. 연락처 공개
  await revealContactInfo(requestId);
  
  // 3. 양측에 알림 발송
  await sendNotification(request.organizer_id, {
    type: 'MATCH_SUCCESS',
    message: '매칭이 성립되었습니다. 연락처를 확인하세요.'
  });
  
  // 4. 통계 업데이트
  await updateMatchingStats(request.agency_id, 'SUCCESS');
  
  return request;
};

// 연락처 공개 로직
const revealContactInfo = async (requestId: string) => {
  const request = await getEventRequest(requestId);
  
  // 매칭 상태 확인
  if (request.status !== 'MATCHED') {
    throw new Error('매칭이 성립되지 않았습니다.');
  }
  
  // 연락처 공개 시간 기록
  await updateEventRequest(requestId, {
    phone_revealed_at: new Date()
  });
  
  return {
    organizerPhone: request.organizer_phone,
    agencyPhone: request.agency_phone
  };
};
```

### 2. 평점 시스템 (매칭 후에만 가능)
```typescript
interface RatingSystem {
  // 매칭 확인 후 평점 가능
  canRateEvent(userId: string, eventId: string): Promise<boolean>;
  
  // 상호 평점 등록
  submitMutualRating(data: {
    eventId: string;
    fromUserId: string;
    toUserId: string;
    rating: number;
    comment: string;
    noShow?: boolean;
  }): Promise<void>;
  
  // 평점 계산
  calculateAverageRating(entityId: string): number;
  
  // 노쇼 비율 계산
  calculateNoShowRate(entityId: string): number;
  
  // 신뢰도 점수
  calculateTrustScore(rating: number, noShowRate: number): number;
}

// 평점 가능 여부 확인
const canRateEvent = async (userId: string, eventId: string): Promise<boolean> => {
  const event = await getEventRequest(eventId);
  
  // 매칭 상태 확인
  if (event.status !== 'COMPLETED' && event.status !== 'MATCHED') {
    return false;
  }
  
  // 당사자 확인
  const isParticipant = 
    event.organizer_id === userId || 
    event.agency.user_id === userId;
    
  if (!isParticipant) {
    return false;
  }
  
  // 이미 평점을 남겼는지 확인
  const existingRating = await getRating(eventId, userId);
  return !existingRating;
};

// 노쇼 방지 메커니즘
const preventNoShow = {
  // 매칭 후 취소 시 패널티
  applyMatchCancellationPenalty: (currentRating: number) => currentRating - 0.5,
  
  // 노쇼 시 강한 패널티
  applyNoShowPenalty: (currentRating: number) => currentRating - 1.5,
  
  // 임시 정지 (3회 노쇼)
  checkSuspensionStatus: (noShowCount: number) => noShowCount >= 3,
  
  // 신뢰도 배지 시스템
  getTrustBadge: (trustScore: number) => {
    if (trustScore >= 95) return '💎 다이아몬드';
    if (trustScore >= 90) return '🥇 골드';
    if (trustScore >= 80) return '🥈 실버';
    if (trustScore >= 70) return '🥉 브론즈';
    return '🆕 신규';
  }
};
```

### 3. 카테고리 시스템
```typescript
enum EntertainerCategory {
  SINGER = '가수',
  MC = 'MC/사회자',
  COMEDIAN = '개그맨',
  ACTOR = '배우',
  MODEL = '모델',
  DANCER = '댄서',
  MAGICIAN = '마술사',
  BAND = '밴드',
  DJ = 'DJ',
  TROT = '트로트가수',
  OTHER = '기타'
}

interface CategoryFilter {
  category: EntertainerCategory;
  subCategories?: string[];
  tags?: string[];
}
```

## 🔄 데이터 마이그레이션 전략

### 1. 기존 데이터 매핑
```
businesses → agencies
campaigns → entertainers
campaign_applications → event_requests
users (influencer) → users (organizer)
users (business) → users (agency)
```

### 2. 언어팩 제거
- language_packs 테이블 삭제
- ui_sections에서 다국어 필드 제거
- 한국어 단일 언어로 통일

## 📱 UI/UX 변경사항

### 1. 메인 페이지
- 인기 연예인 섹션
- 카테고리별 연예인
- 최근 행사 후기
- 평점 높은 기획사

### 2. 검색/필터 페이지
- 카테고리 필터 (가수, MC, 개그맨 등)
- 지역 필터
- 예산 범위 필터
- 평점 필터
- 가능 날짜 필터

### 3. 상세 페이지
- 연예인 프로필
- 공연 영상/사진
- 경력 사항
- 평점 및 후기
- 전화 연결 버튼 (강조)

## 💰 수익 모델

### 1. 기본 수수료
- 행사 성사 시 중개 수수료 (5-10%)
- 프리미엄 노출 광고료

### 2. 프리미엄 서비스
- 기획사 프리미엄 계정
- 우선 노출
- 상세 통계 제공

### 3. 부가 서비스
- 계약서 작성 지원
- 보험 연계 서비스

## 🚀 구현 우선순위

### Phase 1 (1-2주)
1. ✅ 데이터베이스 스키마 변경
2. ✅ 기본 CRUD API 구현
3. ✅ 인증/권한 시스템 수정

### Phase 2 (2-3주)
1. 기획사 대시보드
2. 연예인 관리 시스템
3. 행사 의뢰 시스템

### Phase 3 (3-4주)
1. 평점 시스템
2. 전화 연결 트래킹
3. 검색/필터 기능

### Phase 4 (4-5주)
1. 결제 시스템
2. 알림 시스템
3. 관리자 페이지

## 📈 성공 지표 (KPI)

1. **매칭 성공률**: 의뢰 대비 매칭 성립 비율 (목표: 40%)
2. **응답률**: 의뢰 대비 기획사 응답 비율 (목표: 70%)
3. **행사 성사율**: 매칭 대비 실제 행사 진행률 (목표: 80%)
4. **노쇼율**: 매칭된 행사 대비 노쇼 비율 (목표: <1%)
5. **평균 평점**: 플랫폼 전체 평균 평점 (목표: 4.2 이상)
6. **상호 평점률**: 완료된 행사 대비 상호 평점 비율 (목표: 90%)
7. **월간 활성 사용자**: MAU (목표: 1,000+)
8. **재사용률**: 3개월 내 재사용 비율 (목표: 60%)

## 🔒 보안 및 개인정보

1. 전화번호 암호화 저장
2. 개인정보 최소 수집
3. GDPR/KISA 준수
4. 분쟁 시 증거 자료 보관 (6개월)

## 📝 추가 고려사항

1. **법적 검토**
   - 중개업 관련 법규 검토
   - 표준 계약서 템플릿
   - 분쟁 해결 프로세스

2. **확장 가능성**
   - 장비 대여 서비스
   - 공연장 예약 시스템
   - 스태프 매칭 서비스

3. **파트너십**
   - 대형 기획사 제휴
   - 지역 축제 조직위
   - 웨딩/기업 이벤트 업체