import { NextRequest, NextResponse } from "next/server";
import { EventRequestService, EventRequestFilters } from "@/lib/services/event-request-service";
import { serviceConfig } from "@/config/service.config";
import { logger } from "@/lib/logger/production-logger";

/**
 * 행사의뢰서 목록 조회
 * GET /api/event-requests
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const filters: EventRequestFilters = {
      agencyId: searchParams.get('agencyId') || undefined,
      categorySlug: searchParams.get('category') || undefined,
      status: searchParams.get('status') || 'ACTIVE',
      eventType: searchParams.get('eventType') || undefined,
      location: searchParams.get('location') || undefined,
      search: searchParams.get('search') || undefined,
      minBudget: searchParams.get('minBudget') ? Number(searchParams.get('minBudget')) : undefined,
      maxBudget: searchParams.get('maxBudget') ? Number(searchParams.get('maxBudget')) : undefined,
      sortBy: (searchParams.get('sortBy') as any) || 'latest',
      page: Number(searchParams.get('page')) || 1,
      limit: Math.min(Number(searchParams.get('limit')) || 20, 100), // 최대 100개
    };

    const result = await EventRequestService.getEventRequests(filters);

    return NextResponse.json({
      success: true,
      data: result.eventRequests,
      pagination: result.pagination,
      filters: {
        categories: Object.entries(serviceConfig.categories).map(([key, value]) => ({
          id: key,
          label: value.label,
          icon: value.icon,
        })),
        eventTypes: Object.entries(serviceConfig.eventTypes).map(([key, value]) => ({
          id: key,
          label: value.label,
          icon: value.icon,
        })),
        regions: Object.entries(serviceConfig.regions).map(([key, value]) => ({
          id: key,
          label: value,
        })),
      },
    });
  } catch (error) {
    logger.error("GET /api/event-requests error:", error as Error);
    return NextResponse.json(
      { success: false, error: '행사의뢰서 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 행사의뢰서 생성
 * POST /api/event-requests
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const agencyId = body.agencyId || 'temp-agency-id';
    
    // 필수 필드 검증
    const requiredFields = ['title', 'description', 'eventType', 'category', 'eventDate', 'location'];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { success: false, error: `${field}는 필수 입력 항목입니다.` },
          { status: 400 }
        );
      }
    }

    // 날짜 검증
    const eventDate = new Date(body.eventDate);
    if (isNaN(eventDate.getTime()) || eventDate <= new Date()) {
      return NextResponse.json(
        { success: false, error: '행사 날짜는 현재보다 미래여야 합니다.' },
        { status: 400 }
      );
    }

    // 카테고리 검증
    if (!serviceConfig.categories[body.category]) {
      return NextResponse.json(
        { success: false, error: '올바른 카테고리를 선택해주세요.' },
        { status: 400 }
      );
    }

    // 행사 유형 검증
    if (!serviceConfig.eventTypes[body.eventType]) {
      return NextResponse.json(
        { success: false, error: '올바른 행사 유형을 선택해주세요.' },
        { status: 400 }
      );
    }

    const eventRequestData = {
      title: body.title,
      description: body.description,
      eventType: body.eventType,
      category: body.category,
      eventDate: eventDate,
      eventDuration: body.eventDuration,
      location: body.location || '서울',
      venue: body.venue,
      budget: body.budget,
      budgetType: body.budgetType || 'NEGOTIABLE',
      minBudget: body.minBudget,
      maxBudget: body.maxBudget,
      requirements: body.requirements,
      experienceRequired: body.experienceRequired || '무관',
      performerCount: body.performerCount || 1,
      specialRequirements: body.specialRequirements,
      eventImageUrl: body.eventImageUrl,
      thumbnailImageUrl: body.thumbnailImageUrl,
      detailImages: body.detailImages,
      maxApplications: body.maxApplications || 10,
    };

    const result = await EventRequestService.createEventRequest(eventRequestData, agencyId);

    logger.info("Event request created", {
      eventRequestId: result.id,
      agencyId,
      title: result.title,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: '행사의뢰서가 성공적으로 등록되었습니다.',
    });
  } catch (error) {
    logger.error("POST /api/event-requests error:", error as Error);
    return NextResponse.json(
      { success: false, error: '행사의뢰서 등록 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}