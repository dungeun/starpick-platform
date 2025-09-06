import { NextRequest, NextResponse } from "next/server";
import { OrganizerService, OrganizerFilters } from "@/lib/services/organizer-service";
import { serviceConfig } from "@/config/service.config";
import { logger } from "@/lib/logger/production-logger";

/**
 * 연예인/오거나이저 목록 조회
 * GET /api/organizers
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const filters: OrganizerFilters = {
      category: searchParams.get('category') || undefined,
      verified: searchParams.get('verified') === 'true' ? true : searchParams.get('verified') === 'false' ? false : undefined,
      search: searchParams.get('search') || undefined,
      region: searchParams.get('region') || undefined,
      minRating: searchParams.get('minRating') ? Number(searchParams.get('minRating')) : undefined,
      sortBy: (searchParams.get('sortBy') as any) || 'latest',
      page: Number(searchParams.get('page')) || 1,
      limit: Math.min(Number(searchParams.get('limit')) || 20, 100), // 최대 100개
    };

    const result = await OrganizerService.getOrganizers(filters);

    return NextResponse.json({
      success: true,
      data: result.organizers,
      pagination: result.pagination,
      filters: {
        categories: Object.entries(serviceConfig.categories).map(([key, value]) => ({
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
    logger.error("GET /api/organizers error:", error as Error);
    return NextResponse.json(
      { success: false, error: '연예인 목록 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 연예인/오거나이저 프로필 생성/업데이트
 * POST /api/organizers
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const userId = body.userId || 'temp-user-id';
    
    // 필수 필드 검증
    const requiredFields = ['stageName', 'category'];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { success: false, error: `${field}는 필수 입력 항목입니다.` },
          { status: 400 }
        );
      }
    }

    // 카테고리 검증
    if (!serviceConfig.categories[body.category]) {
      return NextResponse.json(
        { success: false, error: '올바른 카테고리를 선택해주세요.' },
        { status: 400 }
      );
    }

    // 전화번호 형식 검증 (선택사항)
    if (body.phone) {
      const phoneRegex = /^01[0-9]-\d{3,4}-\d{4}$/;
      if (!phoneRegex.test(body.phone)) {
        return NextResponse.json(
          { success: false, error: '전화번호 형식이 올바르지 않습니다. (예: 010-1234-5678)' },
          { status: 400 }
        );
      }
    }

    // YouTube URL 형식 검증 (선택사항)
    if (body.youtubeUrl) {
      const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)\/.+$/;
      if (!youtubeRegex.test(body.youtubeUrl)) {
        return NextResponse.json(
          { success: false, error: 'YouTube URL 형식이 올바르지 않습니다.' },
          { status: 400 }
        );
      }
    }

    // Instagram URL 형식 검증 (선택사항)
    if (body.instagramUrl) {
      const instagramRegex = /^(https?:\/\/)?(www\.)?instagram\.com\/.+$/;
      if (!instagramRegex.test(body.instagramUrl)) {
        return NextResponse.json(
          { success: false, error: 'Instagram URL 형식이 올바르지 않습니다.' },
          { status: 400 }
        );
      }
    }

    const organizerData = {
      stageName: body.stageName,
      category: body.category,
      bio: body.bio,
      profileImageUrl: body.profileImageUrl,
      youtubeUrl: body.youtubeUrl,
      instagramUrl: body.instagramUrl,
      tiktokUrl: body.tiktokUrl,
      spotifyUrl: body.spotifyUrl,
      phone: body.phone,
      location: body.location || '서울',
      specialties: body.specialties,
      experience: body.experience,
      priceRange: body.priceRange,
      verified: false, // 새로운 연예인은 미인증 상태
    };

    const result = await OrganizerService.upsertOrganizerProfile(userId, organizerData);

    logger.info("Organizer profile upserted", {
      organizerId: result.id,
      userId,
      stageName: result.stageName,
      category: result.category,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: '연예인 프로필이 성공적으로 저장되었습니다.',
    });
  } catch (error) {
    logger.error("POST /api/organizers error:", error as Error);
    return NextResponse.json(
      { success: false, error: '연예인 프로필 저장 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 연예인/오거나이저 프로필 업데이트
 * PUT /api/organizers
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const userId = body.userId || 'temp-user-id';
    
    if (!body.id) {
      return NextResponse.json(
        { success: false, error: '연예인 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    const updateData = {
      stageName: body.stageName,
      category: body.category,
      bio: body.bio,
      profileImageUrl: body.profileImageUrl,
      youtubeUrl: body.youtubeUrl,
      instagramUrl: body.instagramUrl,
      tiktokUrl: body.tiktokUrl,
      spotifyUrl: body.spotifyUrl,
      phone: body.phone,
      location: body.location,
      specialties: body.specialties,
      experience: body.experience,
      priceRange: body.priceRange,
    };

    const result = await OrganizerService.upsertOrganizerProfile(userId, updateData);

    logger.info("Organizer profile updated", {
      organizerId: result.id,
      userId,
      stageName: result.stageName,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: '연예인 프로필이 성공적으로 업데이트되었습니다.',
    });
  } catch (error) {
    logger.error("PUT /api/organizers error:", error as Error);
    return NextResponse.json(
      { success: false, error: '연예인 프로필 업데이트 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 연예인/오거나이저 삭제
 * DELETE /api/organizers
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const organizerId = searchParams.get('id');
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const userId = searchParams.get('userId') || 'temp-user-id';
    
    if (!organizerId) {
      return NextResponse.json(
        { success: false, error: '연예인 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    const result = await OrganizerService.deleteOrganizer(organizerId, userId);

    logger.info("Organizer deleted", {
      organizerId,
      userId,
    });

    return NextResponse.json({
      success: true,
      message: '연예인이 성공적으로 삭제되었습니다.',
    });
  } catch (error) {
    logger.error("DELETE /api/organizers error:", error as Error);
    return NextResponse.json(
      { success: false, error: '연예인 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}