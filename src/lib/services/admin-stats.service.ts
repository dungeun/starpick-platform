import { db } from '@/db';
import { 
  events,
  eventRequests,
  eventRatings,
  agencyProfiles,
  entertainerProfiles,
  users
} from '@/db/schema';
import { eq, sql, desc, and, gte, lte } from 'drizzle-orm';

export interface DashboardStats {
  totalEvents: number;
  completedEvents: number;
  pendingRequests: number;
  totalAgencies: number;
  totalEntertainers: number;
  totalUsers: number;
  matchingRate: number;
  averageRating: number;
  monthlyGrowth: {
    events: number;
    users: number;
    revenue: number;
  };
}

export interface MatchingStats {
  totalMatches: number;
  successfulMatches: number;
  matchingRate: number;
  averageResponseTime: string;
  byCategory: Array<{
    category: string;
    count: number;
    successRate: number;
  }>;
  byMonth: Array<{
    month: string;
    matches: number;
    successful: number;
  }>;
}

export interface RankingItem {
  id: number;
  name: string;
  type: 'AGENCY' | 'ENTERTAINER';
  profileImage?: string;
  rating: number;
  totalRatings: number;
  completedEvents: number;
  revenue?: number;
  category?: string;
  badges?: string[];
}

export interface RevenueStats {
  totalRevenue: number;
  monthlyRevenue: number;
  averageEventPrice: number;
  topRevenueEvents: Array<{
    id: number;
    title: string;
    price: number;
    date: string;
  }>;
}

export class AdminStatsService {
  // 대시보드 전체 통계
  static async getDashboardStats(): Promise<DashboardStats> {
    try {
      // 현재 날짜와 30일 전 날짜
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

      // 전체 이벤트 수
      const totalEventsResult = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(events);

      // 완료된 이벤트 수
      const completedEventsResult = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(events)
        .where(eq(events.status, 'COMPLETED' as any));

      // 대기 중인 요청 수
      const pendingRequestsResult = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(eventRequests)
        .where(eq(eventRequests.status, 'PENDING'));

      // 기획사 수
      const totalAgenciesResult = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(agencyProfiles)
        .where(eq(agencyProfiles.isActive, true));

      // 아티스트 수
      const totalEntertainersResult = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(entertainerProfiles)
        .where(eq(entertainerProfiles.isActive, true));

      // 전체 사용자 수
      const totalUsersResult = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(users);

      // 매칭률 계산
      const acceptedRequestsResult = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(eventRequests)
        .where(eq(eventRequests.status, 'ACCEPTED'));

      const totalRequestsResult = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(eventRequests);

      const matchingRate = totalRequestsResult[0].count > 0 
        ? (acceptedRequestsResult[0].count / totalRequestsResult[0].count) * 100 
        : 0;

      // 평균 평점
      const avgRatingResult = await db
        .select({ 
          avg: sql<number>`avg(rating)::numeric(3,2)` 
        })
        .from(eventRatings);

      // 월간 성장률 계산
      const thisMonthEvents = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(events)
        .where(gte(events.createdAt, thirtyDaysAgo));

      const lastMonthEvents = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(events)
        .where(
          and(
            gte(events.createdAt, new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000)),
            lte(events.createdAt, thirtyDaysAgo)
          )
        );

      const eventGrowth = lastMonthEvents[0].count > 0
        ? ((thisMonthEvents[0].count - lastMonthEvents[0].count) / lastMonthEvents[0].count) * 100
        : 100;

      return {
        totalEvents: totalEventsResult[0].count || 0,
        completedEvents: completedEventsResult[0].count || 0,
        pendingRequests: pendingRequestsResult[0].count || 0,
        totalAgencies: totalAgenciesResult[0].count || 0,
        totalEntertainers: totalEntertainersResult[0].count || 0,
        totalUsers: totalUsersResult[0].count || 0,
        matchingRate: Math.round(matchingRate * 10) / 10,
        averageRating: parseFloat(avgRatingResult[0].avg || '0'),
        monthlyGrowth: {
          events: Math.round(eventGrowth),
          users: 15, // TODO: 실제 계산 구현
          revenue: 25, // TODO: 실제 계산 구현
        }
      };
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      throw error;
    }
  }

  // 매칭 통계
  static async getMatchingStats(): Promise<MatchingStats> {
    try {
      // 전체 매칭 시도
      const totalMatchesResult = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(eventRequests);

      // 성공적인 매칭
      const successfulMatchesResult = await db
        .select({ count: sql<number>`count(*)::integer` })
        .from(eventRequests)
        .where(eq(eventRequests.status, 'ACCEPTED'));

      // 평균 응답 시간
      const avgResponseTimeResult = await db
        .select({
          avgHours: sql<number>`
            avg(
              EXTRACT(EPOCH FROM (responded_at - created_at)) / 3600
            )::numeric(10,2)
          `
        })
        .from(eventRequests)
        .where(sql`responded_at IS NOT NULL`);

      const avgHours = avgResponseTimeResult[0]?.avgHours || 0;
      const avgResponseTime = avgHours < 24 
        ? `${Math.round(avgHours)}시간`
        : `${Math.round(avgHours / 24)}일`;

      // 카테고리별 통계
      const categoryStats = await db
        .select({
          category: entertainerProfiles.category,
          totalCount: sql<number>`count(distinct er.id)::integer`,
          acceptedCount: sql<number>`
            count(distinct case when er.status = 'ACCEPTED' then er.id end)::integer
          `
        })
        .from(eventRequests as any)
        .leftJoin(entertainerProfiles, eq((eventRequests as any).entertainerId, entertainerProfiles.id))
        .where(sql`${entertainerProfiles.category} IS NOT NULL`)
        .groupBy(entertainerProfiles.category);

      // 월별 통계 (최근 6개월)
      const monthlyStats = [];
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const monthStart = new Date(date.getFullYear(), date.getMonth(), 1);
        const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0);

        const monthData = await db
          .select({
            total: sql<number>`count(*)::integer`,
            successful: sql<number>`count(case when status = 'ACCEPTED' then 1 end)::integer`
          })
          .from(eventRequests)
          .where(
            and(
              gte(eventRequests.createdAt, monthStart),
              lte(eventRequests.createdAt, monthEnd)
            )
          );

        monthlyStats.push({
          month: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
          matches: monthData[0]?.total || 0,
          successful: monthData[0]?.successful || 0
        });
      }

      return {
        totalMatches: totalMatchesResult[0].count || 0,
        successfulMatches: successfulMatchesResult[0].count || 0,
        matchingRate: totalMatchesResult[0].count > 0
          ? Math.round((successfulMatchesResult[0].count / totalMatchesResult[0].count) * 100)
          : 0,
        averageResponseTime: avgResponseTime,
        byCategory: categoryStats.map(stat => ({
          category: stat.category || 'Unknown',
          count: stat.totalCount,
          successRate: stat.totalCount > 0 
            ? Math.round((stat.acceptedCount / stat.totalCount) * 100)
            : 0
        })),
        byMonth: monthlyStats
      };
    } catch (error) {
      console.error('Error fetching matching stats:', error);
      throw error;
    }
  }

  // TOP 랭킹 (기획사)
  static async getAgencyRanking(limit: number = 10): Promise<RankingItem[]> {
    try {
      const agencies = await db
        .select({
          id: agencyProfiles.id,
          userId: agencyProfiles.userId,
          companyName: agencyProfiles.companyName,
          logoUrl: agencyProfiles.logoUrl,
          rating: agencyProfiles.rating,
          completedProjects: agencyProfiles.completedProjects
        })
        .from(agencyProfiles)
        .where(eq(agencyProfiles.isActive, true))
        .orderBy(desc(agencyProfiles.rating), desc(agencyProfiles.completedProjects))
        .limit(limit);

      const rankings: RankingItem[] = [];

      for (const agency of agencies) {
        // 평점 통계
        const ratingStats = await db
          .select({
            totalRatings: sql<number>`count(*)::integer`,
            avgRating: sql<number>`avg(rating)::numeric(3,2)`
          })
          .from(eventRatings)
          .where(eq(eventRatings.ratedUserId, agency.userId));

        // 총 수익 계산
        const revenueResult = await db
          .select({
            totalRevenue: sql<number>`sum(agreed_price)::integer`
          })
          .from(events)
          .where(
            and(
              eq(events.agencyId, agency.id),
              eq(events.status, 'COMPLETED' as any)
            )
          );

        // 배지 부여
        const badges: string[] = [];
        if (agency.rating >= 90) badges.push('⭐ 프리미엄');
        if (agency.completedProjects >= 100) badges.push('🏆 베테랑');
        if (ratingStats[0].totalRatings >= 50) badges.push('💯 신뢰');
        if (revenueResult[0].totalRevenue >= 100000000) badges.push('💎 VIP');

        rankings.push({
          id: agency.id,
          name: agency.companyName,
          type: 'AGENCY',
          profileImage: agency.logoUrl || undefined,
          rating: agency.rating || 0,
          totalRatings: ratingStats[0].totalRatings || 0,
          completedEvents: agency.completedProjects || 0,
          revenue: revenueResult[0].totalRevenue || 0,
          badges
        });
      }

      return rankings;
    } catch (error) {
      console.error('Error fetching agency ranking:', error);
      throw error;
    }
  }

  // TOP 랭킹 (아티스트)
  static async getEntertainerRanking(limit: number = 10): Promise<RankingItem[]> {
    try {
      const entertainers = await db
        .select({
          id: entertainerProfiles.id,
          userId: entertainerProfiles.userId,
          category: entertainerProfiles.category,
          profileImage: entertainerProfiles.profileImage,
          rating: entertainerProfiles.rating,
          completedEvents: entertainerProfiles.completedEvents,
          userName: users.name
        })
        .from(entertainerProfiles)
        .innerJoin(users, eq(entertainerProfiles.userId, users.id))
        .where(eq(entertainerProfiles.isActive, true))
        .orderBy(desc(entertainerProfiles.rating), desc(entertainerProfiles.completedEvents))
        .limit(limit);

      const rankings: RankingItem[] = [];

      for (const entertainer of entertainers) {
        // 평점 통계
        const ratingStats = await db
          .select({
            totalRatings: sql<number>`count(*)::integer`,
            avgRating: sql<number>`avg(rating)::numeric(3,2)`
          })
          .from(eventRatings)
          .where(eq(eventRatings.ratedUserId, entertainer.userId));

        // 총 수익 계산
        const revenueResult = await db
          .select({
            totalRevenue: sql<number>`sum(agreed_price)::integer`
          })
          .from(events)
          .where(
            and(
              eq(events.entertainerId, entertainer.id),
              eq(events.status, 'COMPLETED' as any)
            )
          );

        // 배지 부여
        const badges: string[] = [];
        if (entertainer.rating >= 90) badges.push('⭐ 스타');
        if (entertainer.completedEvents >= 50) badges.push('🎤 프로');
        if (ratingStats[0].totalRatings >= 30) badges.push('👍 인기');
        if (entertainer.category === 'SINGER' && entertainer.rating >= 85) badges.push('🎵 명창');

        rankings.push({
          id: entertainer.id,
          name: entertainer.userName || 'Unknown',
          type: 'ENTERTAINER',
          profileImage: entertainer.profileImage || undefined,
          rating: entertainer.rating || 0,
          totalRatings: ratingStats[0].totalRatings || 0,
          completedEvents: entertainer.completedEvents || 0,
          revenue: revenueResult[0].totalRevenue || 0,
          category: entertainer.category,
          badges
        });
      }

      return rankings;
    } catch (error) {
      console.error('Error fetching entertainer ranking:', error);
      throw error;
    }
  }

  // 수익 통계
  static async getRevenueStats(): Promise<RevenueStats> {
    try {
      // 전체 수익
      const totalRevenueResult = await db
        .select({
          total: sql<number>`sum(agreed_price)::integer`
        })
        .from(events)
        .where(eq(events.status, 'COMPLETED' as any));

      // 이번 달 수익
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      const monthlyRevenueResult = await db
        .select({
          total: sql<number>`sum(agreed_price)::integer`
        })
        .from(events)
        .where(
          and(
            eq(events.status, 'COMPLETED' as any),
            gte(events.createdAt, monthStart)
          )
        );

      // 평균 이벤트 가격
      const avgPriceResult = await db
        .select({
          avg: sql<number>`avg(agreed_price)::integer`
        })
        .from(events)
        .where(
          and(
            eq(events.status, 'COMPLETED' as any),
            sql`agreed_price IS NOT NULL`
          )
        );

      // TOP 수익 이벤트
      const topRevenueEvents = await db
        .select({
          id: events.id,
          title: events.title,
          agreedPrice: events.agreedPrice,
          eventDate: events.eventDate
        })
        .from(events)
        .where(
          and(
            eq(events.status, 'COMPLETED' as any),
            sql`agreed_price IS NOT NULL`
          )
        )
        .orderBy(desc(events.agreedPrice))
        .limit(5);

      return {
        totalRevenue: totalRevenueResult[0]?.total || 0,
        monthlyRevenue: monthlyRevenueResult[0]?.total || 0,
        averageEventPrice: avgPriceResult[0]?.avg || 0,
        topRevenueEvents: topRevenueEvents.map(event => ({
          id: event.id,
          title: event.title,
          price: event.agreedPrice || 0,
          date: event.eventDate.toISOString()
        }))
      };
    } catch (error) {
      console.error('Error fetching revenue stats:', error);
      throw error;
    }
  }

  // 노쇼 통계
  static async getNoShowStats() {
    try {
      const noShowStats = await db
        .select({
          userId: eventRatings.ratedUserId,
          userName: users.name,
          userType: sql<string>`
            CASE 
              WHEN EXISTS (SELECT 1 FROM agency_profiles WHERE user_id = ${eventRatings.ratedUserId}) THEN 'AGENCY'
              WHEN EXISTS (SELECT 1 FROM entertainer_profiles WHERE user_id = ${eventRatings.ratedUserId}) THEN 'ENTERTAINER'
              ELSE 'CLIENT'
            END
          `,
          noShowCount: sql<number>`sum(case when is_no_show then 1 else 0 end)::integer`,
          totalEvents: sql<number>`count(*)::integer`
        })
        .from(eventRatings)
        .innerJoin(users, eq(eventRatings.ratedUserId, users.id))
        .groupBy(eventRatings.ratedUserId, users.name)
        .having(sql`sum(case when is_no_show then 1 else 0 end) > 0`)
        .orderBy(desc(sql`sum(case when is_no_show then 1 else 0 end)`))
        .limit(10);

      return noShowStats;
    } catch (error) {
      console.error('Error fetching no-show stats:', error);
      throw error;
    }
  }
}