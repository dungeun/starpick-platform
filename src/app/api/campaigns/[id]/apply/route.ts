import { logger } from '../../../../../lib/logger/production-logger';
import { NextRequest, NextResponse } from "next/server";
import { database } from "@/lib/db/index-new";
import { verifyJWT } from "@/lib/auth/jwt";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// POST /api/campaigns/[id]/apply - 캠페인 지원
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const authHeader = request.headers.get("Authorization");
    const token = authHeader?.replace("Bearer ", "") || "";

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let user;
    try {
      user = await verifyJWT(token);
    } catch (jwtError) {
      logger.error("JWT verification error:", jwtError);
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    if (!user || user.type !== "INFLUENCER") {
      return NextResponse.json(
        { error: "Only influencers can apply" },
        { status: 403 },
      );
    }

    const campaignId = params.id;

    // 캠페인 확인
    const campaign = await database.campaign.findUnique({
      where: { id: campaignId },
      select: [
        "id",
        "status",
        "applicationCount",
        "targetFollowers",
        "businessId",
        "title",
      ],
    });

    if (!campaign) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 },
      );
    }

    // 캠페인 상태 확인
    if (campaign.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Campaign is not active" },
        { status: 400 },
      );
    }

    // 모집 인원 확인 - 현재 지원자 수를 직접 조회
    const currentApplications = await database.campaignApplication.count({
      where: { campaignId: campaignId },
    });

    if (currentApplications >= campaign.applicationCount) {
      return NextResponse.json({ error: "Campaign is full" }, { status: 400 });
    }

    // 이미 지원했는지 확인
    const existingApplication = await database.campaignApplication.findFirst({
      where: {
        campaignId: campaignId,
        userId: user.id,
      },
      select: ["id"],
    });

    if (existingApplication) {
      return NextResponse.json(
        { error: "Already applied to this campaign" },
        { status: 400 },
      );
    }

    // 인플루언서 프로필 확인 (팔로워 수 등) - 단순화
    // 현재는 별도 프로필 체크 없이 지원 가능하도록 처리
    const influencerProfile = { instagramFollowers: 0 }; // 기본값

    // 팔로워 수 확인 (필수 아님 - 최소 팔로워 요구사항이 있을 경우만)
    if (campaign.targetFollowers && campaign.targetFollowers > 0) {
      const followers = influencerProfile?.instagramFollowers || 0;
      if (followers < campaign.targetFollowers) {
        return NextResponse.json(
          {
            error: `Minimum ${campaign.targetFollowers} followers required. You have ${followers} followers.`,
          },
          { status: 400 },
        );
      }
    }

    // request body에서 메시지 가져오기
    const body = await request.json();
    const { message = "", name, birthYear, gender, phone, address } = body;

    // 사용자 이름 업데이트 (제공된 경우)
    if (name) {
      await database.user.update({
        where: { id: user.id },
        data: { name: name },
      });
    }

    // 지원 생성
    const application = await database.campaignApplication.create({
      data: {
        campaignId: campaignId,
        userId: user.id,
        status: "PENDING",
        message: message || "",
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    // 알림 생성 (비즈니스에게)
    await database.notification.create({
      data: {
        userId: campaign.businessId,
        type: "APPLICATION",
        title: "새로운 캠페인 지원",
        message: `${(user as unknown).name || user.email}님이 "${campaign.title}" 캠페인에 지원했습니다.`,
        data: {
          applicationId: application.id,
          relatedType: "application",
        },
        isRead: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      applicationId: application.id,
      message: "Successfully applied to campaign",
    });
  } catch (error) {
    logger.error("Campaign apply error:", error);
    logger.error("Error details:", {
      message: (error as unknown).message,
      stack: (error as unknown).stack,
      code: (error as unknown).code,
    });
    return NextResponse.json(
      { error: (error as unknown).message || "Failed to apply to campaign" },
      { status: 500 },
    );
  }
}
