import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireAdminAuth } from "@/lib/admin-auth";

import { logger } from '../../../../lib/logger/production-logger';
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET /api/admin/dashboard - 관리자 대시보드 통계
export async function GET(request: NextRequest) {
  try {
    // 개발 환경에서 디버깅을 위한 간단한 체크
    if (process.env.NODE_ENV === "development") {
      logger.info("[Dashboard API] Request received");
      logger.info(
        "[Dashboard API] Authorization:", request.headers.get("authorization")?.substring(0, 50) + "...",
      );
    }

    // 공통 인증 함수 사용
    const authResult = await requireAdminAuth(request);
    if (authResult.error) {
      logger.info("[Dashboard API] Auth failed:", authResult.error);
      return authResult.error;
    }
    const { user } = authResult;

    if (process.env.NODE_ENV === "development") {
      logger.info("[Dashboard API] Authenticated user:", user.email, user.type);
    }

    // 통계 데이터 조회
    const [
      totalUsers,
      activeUsers,
      totalCampaigns,
      activeCampaigns,
      totalPayments,
      newUsersToday,
      pendingBusinessProfiles,
      pendingInfluencerProfiles,
      recentUsers,
      recentCampaigns,
      recentApplications,
      recentPayments,
    ] = await Promise.all([
      // 전체 사용자 수
      prisma.user.count(),

      // 활성 사용자 수 (최근 7일 이내 로그인)
      prisma.user.count({
        where: {
          lastLogin: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),

      // 전체 캠페인 수
      prisma.campaign.count(),

      // 활성 캠페인 수
      prisma.campaign.count({
        where: { status: "ACTIVE" },
      }),

      // 총 결제 금액
      prisma.payment.aggregate({
        where: { status: "COMPLETED" },
        _sum: { amount: true },
      }),

      // 오늘 가입한 사용자 수
      prisma.user.count({
        where: {
          createdAt: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),

      // 승인 대기 중인 비즈니스 프로필
      prisma.businessProfile.count({
        where: { isVerified: false },
      }),

      // 승인 대기 중인 인플루언서 프로필
      prisma.profile.count({
        where: { isVerified: false },
      }),

      // 최근 가입한 사용자 (5명)
      prisma.user.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          name: true,
          email: true,
          type: true,
          createdAt: true,
        },
      }),

      // 최근 생성된 캠페인 (5개)
      prisma.campaign.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          business: {
            select: {
              name: true,
              businessProfile: {
                select: { companyName: true },
              },
            },
          },
        },
      }),

      // 최근 캠페인 지원 (5개)
      prisma.campaignApplication.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          campaign: {
            select: { title: true },
          },
          influencer: {
            select: { name: true },
          },
        },
      }),

      // 최근 결제 (5개)
      prisma.payment.findMany({
        take: 5,
        orderBy: { createdAt: "desc" },
        where: { status: "COMPLETED" },
        include: {
          user: {
            select: { name: true },
          },
          campaign: {
            select: { title: true },
          },
        },
      }),
    ]);

    // 성장률 계산 (지난 30일 대비)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const previousMonthUsers = await prisma.user.count({
      where: {
        createdAt: { lt: thirtyDaysAgo },
      },
    });
    const growth =
      previousMonthUsers > 0
        ? (
            ((totalUsers - previousMonthUsers) / previousMonthUsers) *
            100
          ).toFixed(1)
        : 0;

    // 최근 활동 데이터 포맷팅
    const recentActivities = [
      ...recentUsers.map((user) => ({
        id: `user-${user.id}`,
        type: "user_registered",
        title: "새 사용자 가입",
        description: `${user.type === "BUSINESS" ? "비즈니스" : "인플루언서"} "${user.name}"님이 가입했습니다.`,
        time: getRelativeTime(user.createdAt),
        icon: "👤",
      })),
      ...recentCampaigns.map((campaign) => ({
        id: `campaign-${campaign.id}`,
        type: "campaign_created",
        title: "새 캠페인 생성",
        description: `${campaign.business.businessProfile?.companyName || campaign.business.name}에서 "${campaign.title}" 캠페인을 생성했습니다.`,
        time: getRelativeTime(campaign.createdAt),
        icon: "📢",
      })),
      ...recentApplications.map((app) => ({
        id: `app-${app.id}`,
        type: "application_submitted",
        title: "캠페인 지원",
        description: `${app.influencer.name}님이 "${app.campaign.title}" 캠페인에 지원했습니다.`,
        time: getRelativeTime(app.createdAt),
        icon: "📝",
      })),
    ].slice(0, 5); // 5개만 표시 (성능 최적화)

    // 시스템 알림 (예시)
    const systemAlerts = [];

    // 승인 대기 알림
    const pendingApprovals =
      pendingBusinessProfiles + pendingInfluencerProfiles;
    if (pendingApprovals > 0) {
      systemAlerts.push({
        id: "pending-approvals",
        type: "warning",
        message: `${pendingApprovals}개의 프로필이 승인 대기 중입니다.`,
        time: "지금",
      });
    }

    // 응답 데이터
    const stats = {
      totalUsers,
      activeUsers,
      totalCampaigns,
      activeCampaigns,
      revenue: totalPayments._sum.amount || 0,
      growth: Number(growth),
      newUsers: newUsersToday,
      pendingApprovals,
    };

    return NextResponse.json({
      stats,
      recentActivities,
      systemAlerts,
    });
  } catch (error) {
    logger.error("대시보드 데이터 조회 오류:", error as Error);
    return NextResponse.json(
      { error: "대시보드 데이터를 불러오는데 실패했습니다." },
      { status: 500 },
    );
  }
}

// 상대 시간 계산 함수
function getRelativeTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);

  if (minutes < 1) return "방금 전";
  if (minutes < 60) return `${minutes}분 전`;
  if (hours < 24) return `${hours}시간 전`;
  if (days < 7) return `${days}일 전`;
  if (days < 30) return `${Math.floor(days / 7)}주 전`;
  if (days < 365) return `${Math.floor(days / 30)}개월 전`;
  return `${Math.floor(days / 365)}년 전`;
}

// 상대 시간을 밀리초로 변환 (정렬용)
function parseRelativeTime(time: string): number {
  const now = Date.now();
  if (time === "방금 전") return now;
  if (time === "지금") return now;

  const match = time.match(/(\d+)(분|시간|일|주|개월|년) 전/);
  if (!match) return 0;

  const [, num, unit] = match;
  const value = parseInt(num);

  switch (unit) {
    case "분":
      return now - value * 60000;
    case "시간":
      return now - value * 3600000;
    case "일":
      return now - value * 86400000;
    case "주":
      return now - value * 604800000;
    case "개월":
      return now - value * 2592000000;
    case "년":
      return now - value * 31536000000;
    default:
      return 0;
  }
}
