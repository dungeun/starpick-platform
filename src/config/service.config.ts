/**
 * StarPick 서비스 설정
 * 하드코딩 제거 및 중앙 관리를 위한 설정 파일
 */

export const serviceConfig = {
  // 서비스 기본 정보
  service: {
    name: process.env.NEXT_PUBLIC_SERVICE_NAME || 'StarPick',
    domain: process.env.NEXT_PUBLIC_DOMAIN || 'starpick.co.kr',
    logo: process.env.NEXT_PUBLIC_LOGO || '/images/starpick-logo.png',
    favicon: process.env.NEXT_PUBLIC_FAVICON || '/favicon.ico',
  },

  // 서비스 텍스트 (한국어 단일)
  text: {
    title: '스타픽 - 공연중계플랫폼',
    shortTitle: '스타픽',
    description: '연예인과 행사를 연결하는 스마트 매칭 플랫폼',
    keywords: '연예인섭외, 행사, 공연, 매칭, 기획사, MC, 가수, 개그맨',
    copyright: '© 2025 StarPick. All rights reserved.',
  },

  // 연예인 카테고리
  categories: {
    SINGER: { id: 'singer', label: '가수', icon: '🎤' },
    MC: { id: 'mc', label: 'MC/사회자', icon: '🎙️' },
    COMEDIAN: { id: 'comedian', label: '개그맨', icon: '😄' },
    ACTOR: { id: 'actor', label: '배우', icon: '🎭' },
    MODEL: { id: 'model', label: '모델', icon: '👔' },
    DANCER: { id: 'dancer', label: '댄서', icon: '💃' },
    MAGICIAN: { id: 'magician', label: '마술사', icon: '🎩' },
    BAND: { id: 'band', label: '밴드', icon: '🎸' },
    DJ: { id: 'dj', label: 'DJ', icon: '🎧' },
    TROT: { id: 'trot', label: '트로트가수', icon: '🎵' },
    INFLUENCER: { id: 'influencer', label: '인플루언서', icon: '📱' },
    OTHER: { id: 'other', label: '기타', icon: '⭐' },
  },

  // 행사 유형
  eventTypes: {
    FESTIVAL: { id: 'festival', label: '축제', icon: '🎉' },
    CORPORATE: { id: 'corporate', label: '기업행사', icon: '🏢' },
    WEDDING: { id: 'wedding', label: '결혼식', icon: '💒' },
    UNIVERSITY: { id: 'university', label: '대학행사', icon: '🎓' },
    GOVERNMENT: { id: 'government', label: '관공서행사', icon: '🏛️' },
    BROADCAST: { id: 'broadcast', label: '방송', icon: '📺' },
    CONCERT: { id: 'concert', label: '콘서트', icon: '🎪' },
    OTHER: { id: 'other', label: '기타', icon: '📋' },
  },

  // 지역 설정
  regions: {
    SEOUL: '서울',
    GYEONGGI: '경기',
    INCHEON: '인천',
    BUSAN: '부산',
    DAEGU: '대구',
    GWANGJU: '광주',
    DAEJEON: '대전',
    ULSAN: '울산',
    SEJONG: '세종',
    GANGWON: '강원',
    CHUNGBUK: '충북',
    CHUNGNAM: '충남',
    JEONBUK: '전북',
    JEONNAM: '전남',
    GYEONGBUK: '경북',
    GYEONGNAM: '경남',
    JEJU: '제주',
    NATIONWIDE: '전국',
  },

  // 사용자 역할
  userRoles: {
    ADMIN: { id: 'admin', label: '관리자' },
    AGENCY: { id: 'agency', label: '기획사' },
    ORGANIZER: { id: 'organizer', label: '행사주최자' },
  },

  // 상태 정의
  status: {
    // 행사 의뢰 상태
    eventRequest: {
      PENDING: { id: 'pending', label: '검토중', color: 'yellow' },
      ACCEPTED: { id: 'accepted', label: '수락', color: 'green' },
      REJECTED: { id: 'rejected', label: '거절', color: 'red' },
      MATCHED: { id: 'matched', label: '매칭완료', color: 'blue' },
      COMPLETED: { id: 'completed', label: '행사완료', color: 'gray' },
      CANCELLED: { id: 'cancelled', label: '취소', color: 'red' },
    },
    // 연예인 상태
    entertainer: {
      ACTIVE: { id: 'active', label: '활동중', color: 'green' },
      INACTIVE: { id: 'inactive', label: '비활동', color: 'gray' },
      BUSY: { id: 'busy', label: '일정있음', color: 'yellow' },
    },
  },

  // 평점 배지
  trustBadges: {
    DIAMOND: { min: 95, label: '💎 다이아몬드', color: 'cyan' },
    GOLD: { min: 90, label: '🥇 골드', color: 'yellow' },
    SILVER: { min: 80, label: '🥈 실버', color: 'gray' },
    BRONZE: { min: 70, label: '🥉 브론즈', color: 'orange' },
    NEW: { min: 0, label: '🆕 신규', color: 'green' },
  },

  // 수수료 설정
  commission: {
    base: 0.05, // 기본 5%
    premium: 0.08, // 프리미엄 8%
    vip: 0.10, // VIP 10%
    noShowPenalty: 0.50, // 노쇼 패널티 50%
    cancellationPenalty: 0.20, // 취소 패널티 20%
  },

  // 페이지네이션
  pagination: {
    defaultLimit: 20,
    maxLimit: 100,
  },

  // 연락처
  contact: {
    email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'contact@starpick.co.kr',
    phone: process.env.NEXT_PUBLIC_CONTACT_PHONE || '1588-0000',
    kakao: process.env.NEXT_PUBLIC_KAKAO_CHANNEL || '@starpick',
    address: '서울특별시 강남구 테헤란로 123',
  },

  // 소셜 미디어
  social: {
    instagram: 'https://instagram.com/starpick_official',
    youtube: 'https://youtube.com/@starpick',
    facebook: 'https://facebook.com/starpick',
    blog: 'https://blog.naver.com/starpick',
  },

  // API 설정
  api: {
    baseUrl: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005',
    timeout: 30000,
    retryCount: 3,
  },

  // 기능 플래그
  features: {
    enableRating: true,
    enableMatching: true,
    enablePayment: false, // Phase 2
    enableNotification: false, // Phase 2
    enableChat: false, // Future
    maxFileUploadSize: 10 * 1024 * 1024, // 10MB
  },
};

// 타입 정의
export type ServiceConfig = typeof serviceConfig;
export type Category = keyof typeof serviceConfig.categories;
export type EventType = keyof typeof serviceConfig.eventTypes;
export type Region = keyof typeof serviceConfig.regions;
export type UserRole = keyof typeof serviceConfig.userRoles;
export type EventRequestStatus = keyof typeof serviceConfig.status.eventRequest;
export type EntertainerStatus = keyof typeof serviceConfig.status.entertainer;