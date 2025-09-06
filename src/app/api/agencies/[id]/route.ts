import { NextRequest, NextResponse } from "next/server";
import { AgencyService } from "@/lib/services/agency-service";
import { logger } from "@/lib/logger/production-logger";

/**
 * 기획사 상세 조회
 * GET /api/agencies/[id]
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    
    const agency = await AgencyService.getAgencyById(id);
    
    if (!agency) {
      return NextResponse.json(
        { success: false, error: '기획사를 찾을 수 없습니다.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: agency,
    });
  } catch (error) {
    logger.error(`GET /api/agencies/${params.id} error:`, error as Error);
    return NextResponse.json(
      { success: false, error: '기획사 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 기획사 프로필 업데이트
 * PUT /api/agencies/[id]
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
      companyName: body.companyName,
      businessNumber: body.businessNumber,
      representative: body.representative,
      phone: body.phone,
      officeAddress: body.officeAddress,
      description: body.description,
      logoUrl: body.logoUrl,
      website: body.website,
      specialties: body.specialties,
    };

    const result = await AgencyService.upsertAgencyProfile(userId, updateData);

    logger.info("Agency profile updated", {
      agencyId: id,
      userId,
      companyName: result.companyName,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: '기획사 프로필이 성공적으로 업데이트되었습니다.',
    });
  } catch (error) {
    logger.error(`PUT /api/agencies/${params.id} error:`, error as Error);
    return NextResponse.json(
      { success: false, error: '기획사 프로필 업데이트 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 기획사 삭제
 * DELETE /api/agencies/[id]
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

    const result = await AgencyService.deleteAgency(id, userId);

    logger.info("Agency deleted", {
      agencyId: id,
      userId,
    });

    return NextResponse.json({
      success: true,
      message: '기획사가 성공적으로 삭제되었습니다.',
    });
  } catch (error) {
    logger.error(`DELETE /api/agencies/${params.id} error:`, error as Error);
    return NextResponse.json(
      { success: false, error: '기획사 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}