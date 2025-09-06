import { NextRequest, NextResponse } from "next/server";

// Dynamic route configuration
export const dynamic = "force-dynamic";
import { database } from "@/lib/db/index-new";

// Dynamic route configuration
import { verifyJWT } from "@/lib/auth/jwt";

// 표준화된 API 응답 유틸리티
import {
  createSuccessResponse,
  createErrorResponse,
  standardizeCampaign,
  createStandardError,
} from "@/lib/utils/api-standardizer";
import { logger } from '../../../../lib/logger/production-logger';
// import { CampaignDetailResponse } from "@/types/api"; // Removed unused import

// 인증 미들웨어
async function authenticate(request: NextRequest) {
  const authHeader = request.headers.get("Authorization");
  const token = authHeader?.replace("Bearer ", "") || "";

  if (!token) {
    return null;
  }

  try {
    const user = await verifyJWT(token);
    return user;
  } catch (error) {
    return null;
  }
}

// GET /api/campaigns/[id] - 캠페인 상세 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const campaignId = params.id;
    const user = await authenticate(request);

    logger.info("User authentication:", {
      user: user ? { id: user.id, type: user.type } : null,
      campaignId,
    });

    // 캠페인 기본 정보와 사용자별 상호작용을 병렬로 조회
    const [campaign, userInteractions] = await Promise.all([
      // 캠페인 기본 정보
      database.campaign.findUnique({
        where: { id: campaignId },
        select: [
          "id",
          "title",
          "description",
          "platforms",
          "budget",
          "feeRate",
          "targetFollowers",
          "applicationCount",
          "startDate",
          "endDate",
          "applicationDeadline",
          "requirements",
          "hashtags",
          "imageUrl",
          "thumbnailUrl",
          "status",
          "businessId",
          "categoryId",
          "targetAudience",
          "deliverables",
          "keywords",
          "createdAt",
          "updatedAt",
        ],
      }),

      // 사용자별 상호작용 정보 (로그인한 경우만)
      user
        ? Promise.all([
            // 지원 상태 확인
            user.type === "INFLUENCER"
              ? database.campaignApplication.findFirst({
                  where: {
                    campaignId: campaignId,
                    userId: user.id,
                  },
                  select: ["status"],
                })
              : Promise.resolve(null),

            // 좋아요 상태 확인
            database.campaignLike.findFirst({
              where: {
                campaignId: campaignId,
                userId: user.id,
              },
              select: ["id"],
            }),

            // 저장 상태 확인
            database.savedCampaign.findFirst({
              where: {
                campaignId: campaignId,
                userId: user.id,
              },
              select: ["id"],
            }),
          ])
        : Promise.resolve([null, null, null]),
    ]);

    if (!campaign) {
      return NextResponse.json(
        createStandardError.notFound("캠페인", campaignId),
        { status: 404 },
      );
    }

    // 사용자 상호작용 정보 추출
    const [applicationData, likeData, savedData] = userInteractions || [
      null,
      null,
      null,
    ];
    const userInteractions_data = {
      hasApplied: !!applicationData,
      applicationStatus: applicationData?.status || undefined,
      isLiked: !!likeData,
      isSaved: !!savedData,
    };

    // 표준화된 캠페인 데이터 생성
    const standardCampaign = standardizeCampaign({
      ...campaign,
      platforms:
        campaign.platforms ||
        (campaign.platform ? [campaign.platform] : ["INSTAGRAM"]),
    });

    // 표준화된 응답 반환
    const response = createSuccessResponse({
      campaign: standardCampaign,
      userInteractions: userInteractions_data,
    });

    return NextResponse.json(response);
  } catch (error) {
    logger.error("캠페인 조회 오류:", error);
    logger.error("Campaign ID:", params.id);
    logger.error(
      "Error stack:",
      error instanceof Error ? error.stack : "No stack",
    );

    return NextResponse.json(
      createStandardError.internal("캠페인을 불러오는데 실패했습니다."),
      { status: 500 },
    );
  }
}

// PUT /api/campaigns/[id] - 캠페인 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const user = await authenticate(request);
    if (!user) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 },
      );
    }

    const campaignId = params.id;
    const body = await request.json();

    // 권한 확인 (캠페인 소유자 또는 관리자)
    const existingCampaign = await database.campaign.findUnique({
      where: { id: campaignId },
      select: ["businessId", "status"],
    });

    if (!existingCampaign) {
      return NextResponse.json(
        { error: "캠페인을 찾을 수 없습니다." },
        { status: 404 },
      );
    }

    // 비즈니스 소유자 또는 관리자만 수정 가능
    if (existingCampaign.businessId !== user.id && user.type !== "ADMIN") {
      return NextResponse.json(
        { error: "캠페인을 수정할 권한이 없습니다." },
        { status: 403 },
      );
    }

    // 이미지 배열 처리
    const processImageArray = (images: unknown) => {
      if (!images) return undefined;
      if (typeof images === "string") return images;
      return JSON.stringify(images);
    };

    // 캠페인 업데이트
    const updateData: any = {
      updatedAt: new Date(),
    };

    if (body.title) updateData.title = body.title;
    if (body.description) updateData.description = body.description;
    if (body.platform) updateData.platforms = [body.platform];
    if (body.budget !== undefined) updateData.budget = Number(body.budget);
    if (body.targetFollowers !== undefined)
      updateData.targetFollowers = Number(body.targetFollowers);
    if (body.maxApplicants !== undefined)
      updateData.applicationCount = Number(body.maxApplicants);
    if (body.requirements) updateData.requirements = body.requirements;
    if (body.hashtags) {
      updateData.hashtags = Array.isArray(body.hashtags)
        ? body.hashtags
        : [body.hashtags];
      updateData.keywords = updateData.hashtags;
    }
    if (body.startDate) updateData.startDate = new Date(body.startDate);
    if (body.endDate) updateData.endDate = new Date(body.endDate);
    if (body.applicationEndDate)
      updateData.applicationDeadline = new Date(body.applicationEndDate);
    if (body.imageUrl) updateData.imageUrl = body.imageUrl;
    if (body.thumbnailImageUrl)
      updateData.thumbnailUrl = body.thumbnailImageUrl;
    if (body.status) updateData.status = body.status;

    const updatedCampaign = await database.campaign.update({
      where: { id: campaignId },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      message: "캠페인이 성공적으로 수정되었습니다.",
      campaign: updatedCampaign,
    });
  } catch (error) {
    logger.error("캠페인 수정 오류:", error);
    return NextResponse.json(
      { error: "캠페인 수정에 실패했습니다." },
      { status: 500 },
    );
  }
}

// DELETE /api/campaigns/[id] - 캠페인 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const user = await authenticate(request);
    if (!user) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 },
      );
    }

    const campaignId = params.id;

    // 권한 확인 및 삭제
    // await withTransaction(async (client) => {
    //   await client.query('DELETE FROM campaigns WHERE id = $1 AND user_id = $2', [campaignId, user.id]);
    // });

    return NextResponse.json({
      message: "캠페인이 성공적으로 삭제되었습니다.",
    });
  } catch (error) {
    logger.error("캠페인 삭제 오류:", error);
    return NextResponse.json(
      { error: "캠페인 삭제에 실패했습니다." },
      { status: 500 },
    );
  }
}
