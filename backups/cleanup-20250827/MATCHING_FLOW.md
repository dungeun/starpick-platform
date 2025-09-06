# 🤝 매칭 시스템 상세 플로우

## 📊 매칭 프로세스 다이어그램

```mermaid
graph TD
    A[행사 주최자] -->|연예인 검색| B[연예인 상세보기]
    B -->|행사 의뢰 작성| C[의뢰 제출]
    C -->|알림 발송| D[기획사 확인]
    D -->|검토| E{수락/거절}
    E -->|수락| F[매칭 성립]
    E -->|거절| G[의뢰 종료]
    F -->|연락처 공개| H[양측 연락처 교환]
    H -->|직접 협의| I[행사 진행]
    I -->|행사 완료| J[상호 평점]
    J --> K[통계 업데이트]
```

## 🔐 연락처 보호 단계

### 1단계: 의뢰 생성
- 행사 주최자가 의뢰 작성
- 연락처는 시스템에 암호화 저장
- 기획사는 의뢰 내용만 확인 가능
- 연락처 미노출 상태

### 2단계: 기획사 응답
- 의뢰 검토 후 수락/거절 결정
- 거절 시: 의뢰 종료, 통계에만 반영
- 수락 시: 다음 단계 진행

### 3단계: 매칭 성립
- 기획사 수락 즉시 매칭 성립
- 양측 연락처 자동 공개
- 알림 발송 (SMS/카카오톡)
- 매칭 시간 기록

### 4단계: 직접 협의
- 전화/메시지로 상세 협의
- 계약 조건 확정
- 플랫폼 외부에서 진행

### 5단계: 평점 등록
- 행사 완료 후 상호 평점
- 매칭된 건만 평점 가능
- 노쇼 발생 시 패널티

## 📈 통계 추적 항목

### 기획사 통계
```typescript
interface AgencyStats {
  totalRequests: number;      // 총 의뢰 수
  acceptedRequests: number;    // 수락한 의뢰
  rejectedRequests: number;    // 거절한 의뢰
  matchingRate: number;        // 매칭 성공률
  completedEvents: number;     // 완료된 행사
  averageRating: number;       // 평균 평점
  noShowCount: number;         // 노쇼 횟수
  responseTime: number;        // 평균 응답 시간(시간)
}
```

### 행사 주최자 통계
```typescript
interface OrganizerStats {
  totalRequests: number;       // 총 의뢰 수
  matchedRequests: number;     // 매칭된 의뢰
  completedEvents: number;     // 완료된 행사
  averageRating: number;       // 평균 평점
  noShowCount: number;         // 노쇼 당한 횟수
  preferredCategories: string[]; // 선호 카테고리
  averageBudget: number;       // 평균 예산
}
```

## 🎯 매칭 알고리즘

### 매칭 점수 계산
```typescript
function calculateMatchScore(
  entertainer: Entertainer,
  request: EventRequest
): number {
  let score = 0;
  
  // 1. 예산 매칭 (40%)
  if (request.budget >= entertainer.fee_min && 
      request.budget <= entertainer.fee_max) {
    score += 40;
  }
  
  // 2. 지역 매칭 (30%)
  if (entertainer.available_regions.includes(request.region)) {
    score += 30;
  }
  
  // 3. 일정 가능 (20%)
  if (checkScheduleAvailability(entertainer.id, request.date)) {
    score += 20;
  }
  
  // 4. 평점 가산 (10%)
  score += Math.min(10, entertainer.rating * 2);
  
  return score;
}
```

### 자동 매칭 추천
```typescript
function getRecommendedEntertainer(request: EventRequest) {
  const entertainers = await getEntertainersByCategory(request.category);
  
  const scores = entertainers.map(e => ({
    entertainer: e,
    score: calculateMatchScore(e, request)
  }));
  
  // 점수 순으로 정렬
  scores.sort((a, b) => b.score - a.score);
  
  // 상위 5개 추천
  return scores.slice(0, 5);
}
```

## 🔔 알림 시스템

### 기획사 알림
1. **새 의뢰 도착**: 즉시 알림
2. **매칭 성립**: 연락처 공개 알림
3. **평점 등록됨**: 새 평점 알림
4. **의뢰 마감 임박**: 24시간 전 알림

### 행사 주최자 알림
1. **기획사 응답**: 수락/거절 알림
2. **매칭 성립**: 연락처 공개 알림
3. **평점 요청**: 행사 후 평점 요청
4. **연예인 추천**: 매칭 점수 높은 연예인

## 💰 수수료 정산

### 매칭 성사 시점
- 기획사 수락 → 매칭 성립
- 연락처 공개 시점에 수수료 확정
- 행사 완료 후 정산

### 수수료 구조
```typescript
interface CommissionStructure {
  baseRate: 0.05,              // 기본 5%
  premiumRate: 0.08,            // 프리미엄 8%
  vipRate: 0.10,                // VIP 10%
  
  // 조건별 할인
  volumeDiscount: {
    10: 0.01,   // 10건 이상 1% 할인
    50: 0.02,   // 50건 이상 2% 할인
    100: 0.03   // 100건 이상 3% 할인
  },
  
  // 패널티
  noShowPenalty: 0.50,         // 노쇼 시 50% 수수료
  cancellationPenalty: 0.20    // 매칭 후 취소 시 20%
}
```

## 🚫 노쇼 방지 정책

### 사전 예방
1. **신뢰도 배지**: 평점/이력 기반 배지
2. **보증금 제도**: 고액 행사 시 보증금
3. **실명 인증**: 본인 확인 필수

### 사후 관리
1. **즉시 패널티**: 평점 -1.5점
2. **수수료 패널티**: 50% 추가 수수료
3. **이용 제한**: 3회 누적 시 30일 정지
4. **영구 정지**: 5회 누적 시

### 분쟁 해결
1. **증거 제출**: 양측 증거 제출
2. **중재 위원회**: 3영업일 내 결정
3. **보상 정책**: 피해자 보상 (수수료 환불)

## 📱 UI/UX 개선

### 매칭 전 (연락처 숨김)
```
┌─────────────────────────┐
│  🎭 연예인 정보         │
│  ─────────────────      │
│  이름: 김가수           │
│  소속: ABC 기획사       │
│  평점: ⭐ 4.5          │
│                         │
│  📞 연락처: [매칭 후 공개] │
│                         │
│  [행사 의뢰하기]        │
└─────────────────────────┘
```

### 매칭 후 (연락처 공개)
```
┌─────────────────────────┐
│  ✅ 매칭 성공!          │
│  ─────────────────      │
│  이름: 김가수           │
│  소속: ABC 기획사       │
│                         │
│  📞 기획사: 010-1234-5678 │
│  담당자: 이매니저       │
│                         │
│  [전화 연결]  [메시지]   │
└─────────────────────────┘
```