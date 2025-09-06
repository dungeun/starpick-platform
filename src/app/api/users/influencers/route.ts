import { NextRequest, NextResponse } from "next/server";
import { database } from "@/lib/db/index-new";
import { verifyJWT } from "@/lib/auth/jwt";
import { logger } from "@/lib/logger/production-logger";

/**
 * 인플루언서 목록 조회 (기획사용)
 * GET /api/users/influencers
 */
export async function GET(request: NextRequest) {
  try {
    // 토큰 검증 (선택사항 - 공개 API로도 사용 가능)
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.replace("Bearer ", "") || "";

    let user = null;
    if (token) {
      try {
        user = await verifyJWT(token);
      } catch (jwtError) {
        // 토큰이 유효하지 않아도 공개 정보는 조회 가능
        logger.warn("Invalid token, but allowing public access:", jwtError);
      }
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;
    const category = searchParams.get('category') || undefined;
    const page = Number(searchParams.get('page')) || 1;
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 100);
    const offset = (page - 1) * limit;

    // WHERE 조건 구성
    let whereCondition: any = {
      type: 'INFLUENCER',
      is_active: true,
    };

    // 검색어가 있으면 이름이나 이메일로 검색
    if (search) {
      whereCondition = {
        ...whereCondition,
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      };
    }

    // 인플루언서 목록 조회
    const [influencers, total] = await Promise.all([
      database.user.findMany({
        where: whereCondition,
        orderBy: { created_at: 'desc' },
        limit,
        offset,
        select: [
          "id",
          "name",
          "email",
          "profile_image_url",
          "created_at",
        ],
      }),
      database.user.count({
        where: whereCondition,
      }),
    ]);

    // 각 인플루언서의 프로필 정보 가져오기 (간소화된 버전)
    const influencersWithProfiles = await Promise.all(
      influencers.map(async (influencer) => {
        // 기본 프로필 정보 (실제 구현에서는 influencer_profiles 테이블에서 가져와야 함)
        const mockProfile = {
          profileImage: influencer.profile_image_url,
          bio: `${influencer.name}님의 프로필`,
          instagram: `@${influencer.name?.toLowerCase().replace(/\s+/g, '')}`,
          youtube: `${influencer.name} 채널`,
          instagramFollowers: Math.floor(Math.random() * 100000) + 10000,
          youtubeSubscribers: Math.floor(Math.random() * 50000) + 5000,
          averageEngagementRate: Math.round((Math.random() * 5 + 2) * 100) / 100,
          categories: ["라이프스타일", "뷰티"],
        };

        return {
          id: influencer.id,
          name: influencer.name,
          email: influencer.email,
          profile: mockProfile,
          createdAt: influencer.created_at,
        };
      })
    );

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      success: true,
      influencers: influencersWithProfiles,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });

  } catch (error) {
    logger.error("Influencers list error:", error as Error);
    return NextResponse.json(
      { error: "Failed to fetch influencers" },
      { status: 500 }
    );
  }
}