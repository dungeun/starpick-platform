import { NextRequest, NextResponse } from "next/server";
import { database } from "@/lib/db/index-new";
import { verifyJWT } from "@/lib/auth/jwt";
import { logger } from "@/lib/logger/production-logger";

/**
 * 협업 요청에 응답 (인플루언서 → 기획사)
 * PUT /api/collaboration-requests/[id]/respond
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 토큰 검증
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
        { error: "Only influencer accounts can respond to collaboration requests" },
        { status: 403 }
      );
    }

    const eventRequestId = params.id;
    const body = await request.json();
    const { status } = body;

    // 응답 상태 검증
    if (!status || !["ACCEPTED", "REJECTED"].includes(status)) {
      return NextResponse.json(
        { error: "Status must be either ACCEPTED or REJECTED" },
        { status: 400 }
      );
    }

    // 협업 요청 존재 여부 확인
    const eventRequest = await database.eventRequest.findUnique({
      where: { id: eventRequestId },
      select: [
        "id",
        "agency_id", 
        "title",
        "description",
        "status",
        "special_requirements"
      ],
    });

    if (!eventRequest) {
      return NextResponse.json(
        { error: "Collaboration request not found" },
        { status: 404 }
      );
    }

    // 이미 응답한 요청인지 확인
    if (eventRequest.status !== "PENDING") {
      return NextResponse.json(
        { error: "This collaboration request has already been responded to" },
        { status: 400 }
      );
    }

    // 인플루언서가 해당 요청의 대상인지 확인 (special_requirements에서 확인)
    const isTargetInfluencer = eventRequest.special_requirements?.includes(user.email || '');
    if (!isTargetInfluencer) {
      return NextResponse.json(
        { error: "You are not the target influencer for this collaboration request" },
        { status: 403 }
      );
    }

    // 협업 요청 상태 업데이트
    const updatedEventRequest = await database.eventRequest.update({
      where: { id: eventRequestId },
      data: {
        status: status,
        updated_at: new Date(),
      },
      select: [
        "id",
        "title",
        "status",
        "agency_id"
      ],
    });

    // 기획사 정보 조회
    const businessProfile = await database.businessProfile.findUnique({
      where: { id: eventRequest.agency_id },
      include: {
        user: {
          select: ["id", "name", "email"]
        }
      }
    });

    // 기획사에게 알림 생성
    if (businessProfile?.user?.id) {
      const statusText = status === "ACCEPTED" ? "수락" : "거절";
      await database.notification.create({
        data: {
          user_id: businessProfile.user.id,
          type: 'COLLABORATION_RESPONSE',
          title: `협업 요청 ${statusText}`,
          message: `${user.name}님이 "${eventRequest.title}" 협업을 ${statusText}했습니다.`,
          data: {
            eventRequestId: eventRequest.id,
            influencerName: user.name,
            influencerEmail: user.email,
            responseStatus: status,
            campaignTitle: eventRequest.title,
            relatedType: 'collaboration_response',
          },
          is_read: false,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
    }

    // 매칭이 성공한 경우 매칭 기록 생성
    if (status === "ACCEPTED") {
      await database.match.create({
        data: {
          agency_id: eventRequest.agency_id,
          influencer_id: user.id,
          event_request_id: eventRequestId,
          match_status: 'MATCHED',
          created_at: new Date(),
          updated_at: new Date(),
        },
      });

      logger.info("Successful collaboration match created", {
        eventRequestId: eventRequestId,
        agencyId: eventRequest.agency_id,
        influencerId: user.id,
        status: status,
      });
    }

    logger.info("Collaboration request response processed", {
      eventRequestId: eventRequestId,
      influencerId: user.id,
      status: status,
    });

    return NextResponse.json({
      success: true,
      eventRequest: updatedEventRequest,
      message: status === "ACCEPTED" 
        ? "협업 요청을 수락했습니다!" 
        : "협업 요청을 거절했습니다.",
    });

  } catch (error) {
    logger.error("Collaboration request response error:", error as Error);
    return NextResponse.json(
      { error: "Failed to process collaboration request response" },
      { status: 500 }
    );
  }
}