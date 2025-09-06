import { NextRequest, NextResponse } from "next/server";
import { database } from "@/lib/db/index-new";
import { verifyJWT } from "@/lib/auth/jwt";
import { logger } from "@/lib/logger/production-logger";

/**
 * 협업 요청 생성 (기획사 → 인플루언서)
 * POST /api/collaboration-requests
 */
export async function POST(request: NextRequest) {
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

    if (!user || user.type !== "BUSINESS") {
      return NextResponse.json(
        { error: "Only business accounts can create collaboration requests" },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      influencerId, // 인플루언서 ID
      campaignTitle,
      message,
      budget,
      timeline,
    } = body;

    // 필수 필드 검증
    if (!influencerId || !campaignTitle || !message) {
      return NextResponse.json(
        { error: "influencerId, campaignTitle, message are required" },
        { status: 400 }
      );
    }

    // 기획사 사용자 확인 (business_profiles 테이블 사용)
    const businessUser = await database.user.findUnique({
      where: { id: user.id },
      select: ["id", "name", "email"],
    });

    if (!businessUser) {
      return NextResponse.json(
        { error: "Business user not found" },
        { status: 404 }
      );
    }

    // 기획사 프로필 확인
    const businessProfile = await database.businessProfile.findFirst({
      where: { user_id: user.id },
      select: ["id", "business_name"],
    });

    if (!businessProfile) {
      return NextResponse.json(
        { error: "Business profile not found. Please complete your profile first." },
        { status: 404 }
      );
    }

    // 인플루언서 확인
    const influencerUser = await database.user.findUnique({
      where: { id: influencerId },
      select: ["id", "name", "email", "type"],
    });

    if (!influencerUser || influencerUser.type !== "INFLUENCER") {
      return NextResponse.json(
        { error: "Influencer not found" },
        { status: 404 }
      );
    }

    // 예산 파싱 (₩1,000,000 -> 1000000)
    let parsedBudget = null;
    if (budget && budget.trim()) {
      const numericBudget = budget.replace(/[₩,\s]/g, '');
      if (!isNaN(numericBudget) && numericBudget) {
        parsedBudget = parseInt(numericBudget, 10);
      }
    }

    // 협업 요청을 event_request로 저장 (스타픽 DB 활용)
    const eventRequest = await database.eventRequest.create({
      data: {
        agency_id: businessProfile.id,
        title: campaignTitle,
        description: message,
        budget: parsedBudget,
        timeline: timeline || null,
        event_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30일 후 기본값
        event_location: '온라인',
        status: 'PENDING',
        max_applications: 1,
        created_at: new Date(),
        updated_at: new Date(),
        // 추가 필드들
        special_requirements: `타겟 인플루언서: ${influencerUser.name} (${influencerUser.email})`,
        event_type: 'COLLABORATION',
      },
      select: ["id", "title", "status", "created_at"],
    });

    // 인플루언서에게 알림 생성
    await database.notification.create({
      data: {
        user_id: influencerId,
        type: 'COLLABORATION_REQUEST',
        title: '새로운 협업 요청',
        message: `${businessProfile.business_name || businessUser.name}에서 "${campaignTitle}" 협업을 요청했습니다.`,
        data: {
          eventRequestId: eventRequest.id,
          businessName: businessProfile.business_name,
          campaignTitle: campaignTitle,
          relatedType: 'collaboration_request',
        },
        is_read: false,
        created_at: new Date(),
        updated_at: new Date(),
      },
    });

    logger.info("Collaboration request created successfully", {
      eventRequestId: eventRequest.id,
      businessId: businessProfile.id,
      influencerId: influencerId,
      title: campaignTitle,
      budget: parsedBudget,
    });

    return NextResponse.json({
      success: true,
      eventRequest: eventRequest,
      message: "협업 요청이 성공적으로 전송되었습니다.",
    });

  } catch (error) {
    logger.error("Collaboration request creation error:", error as Error);
    return NextResponse.json(
      { error: "Failed to create collaboration request" },
      { status: 500 }
    );
  }
}

/**
 * 협업 요청 목록 조회
 * GET /api/collaboration-requests
 */
export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || undefined;
    const page = Number(searchParams.get('page')) || 1;
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 100);
    const offset = (page - 1) * limit;

    let whereCondition: any = {
      event_type: 'COLLABORATION',
    };

    // 사용자 유형에 따른 필터링
    if (user.type === "BUSINESS") {
      // 기획사: 자신이 요청한 것들
      const businessProfile = await database.businessProfile.findFirst({
        where: { user_id: user.id },
        select: ["id"],
      });
      
      if (businessProfile) {
        whereCondition.agency_id = businessProfile.id;
      }
    } else if (user.type === "INFLUENCER") {
      // 인플루언서: 자신에게 온 요청들을 알림에서 확인
      const notifications = await database.notification.findMany({
        where: {
          user_id: user.id,
          type: 'COLLABORATION_REQUEST',
        },
        select: ["data"],
      });

      const eventRequestIds = notifications
        .map(n => n.data?.eventRequestId)
        .filter(id => id);

      if (eventRequestIds.length > 0) {
        whereCondition.id = { in: eventRequestIds };
      } else {
        // 해당하는 요청이 없으면 빈 결과 반환
        return NextResponse.json({
          success: true,
          collaborationRequests: [],
          pagination: {
            total: 0,
            page: 1,
            limit,
            totalPages: 0,
            hasNextPage: false,
            hasPreviousPage: false,
          },
        });
      }
    }

    if (status) {
      whereCondition.status = status;
    }

    // 협업 요청 목록 조회
    const [collaborationRequests, total] = await Promise.all([
      database.eventRequest.findMany({
        where: whereCondition,
        orderBy: { created_at: 'desc' },
        limit,
        offset,
        select: [
          "id",
          "agency_id",
          "title",
          "description",
          "budget",
          "timeline",
          "event_date",
          "status",
          "created_at",
          "updated_at",
          "special_requirements"
        ],
      }),
      database.eventRequest.count({
        where: whereCondition,
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    // 응답 데이터를 프론트엔드 인터페이스에 맞게 변환
    const formattedRequests = collaborationRequests.map(req => ({
      id: req.id,
      title: req.title,
      description: req.description,
      budget: req.budget,
      timeline: req.timeline,
      status: req.status,
      created_at: req.created_at,
      updated_at: req.updated_at,
      special_requirements: req.special_requirements
    }));

    return NextResponse.json({
      success: true,
      collaborationRequests: formattedRequests,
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
    logger.error("Collaboration request list error:", error as Error);
    return NextResponse.json(
      { error: "Failed to fetch collaboration requests" },
      { status: 500 }
    );
  }
}