import { NextRequest, NextResponse } from "next/server";
import { OrganizerService } from "@/lib/services/organizer-service";
import { logger } from "@/lib/logger/production-logger";

/**
 * 연예인/오거나이저 상세 조회
 * GET /api/organizers/[id]
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    const organizer = await OrganizerService.getOrganizerById(id);
    
    if (!organizer) {
      return NextResponse.json(
        { success: false, error: '연예인을 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: organizer,
    });
  } catch (error) {
    logger.error(`GET /api/organizers/${params.id} error:`, error as Error);
    return NextResponse.json(
      { success: false, error: '연예인 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 연예인/오거나이저 프로필 업데이트
 * PUT /api/organizers/[id]
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const userId = body.userId || 'temp-user-id';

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
      organizerId: id,
      userId,
      stageName: result.stageName,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: '연예인 프로필이 성공적으로 업데이트되었습니다.',
    });
  } catch (error) {
    logger.error(`PUT /api/organizers/${params.id} error:`, error as Error);
    return NextResponse.json(
      { success: false, error: '연예인 프로필 업데이트 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 연예인/오거나이저 삭제
 * DELETE /api/organizers/[id]
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId') || 'temp-user-id';

    const result = await OrganizerService.deleteOrganizer(id, userId);

    logger.info("Organizer deleted", {
      organizerId: id,
      userId,
    });

    return NextResponse.json({
      success: true,
      message: '연예인이 성공적으로 삭제되었습니다.',
    });
  } catch (error) {
    logger.error(`DELETE /api/organizers/${params.id} error:`, error as Error);
    return NextResponse.json(
      { success: false, error: '연예인 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}