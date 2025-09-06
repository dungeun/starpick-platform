import { NextRequest, NextResponse } from "next/server";
import { AgencyService, AgencyFilters } from "@/lib/services/agency-service";
import { serviceConfig } from "@/config/service.config";
import { logger } from "@/lib/logger/production-logger";

/**
 * 기획사 목록 조회
 * GET /api/agencies
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const filters: AgencyFilters = {
      verified: searchParams.get('verified') === 'true' ? true : searchParams.get('verified') === 'false' ? false : undefined,
      search: searchParams.get('search') || undefined,
      region: searchParams.get('region') || undefined,
      category: searchParams.get('category') || undefined,
      sortBy: (searchParams.get('sortBy') as any) || 'latest',
      page: Number(searchParams.get('page')) || 1,
      limit: Math.min(Number(searchParams.get('limit')) || 20, 100), // 최대 100개
    };

    const result = await AgencyService.getAgencies(filters);

    return NextResponse.json({
      success: true,
      data: result.agencies,
      pagination: result.pagination,
      filters: {
        regions: Object.entries(serviceConfig.regions).map(([key, value]) => ({
          id: key,
          label: value,
        })),
        userRoles: Object.entries(serviceConfig.userRoles).map(([key, value]) => ({
          id: key,
          label: value.label,
          description: value.description,
        })),
      },
    });
  } catch (error) {
    logger.error("GET /api/agencies error:", error as Error);
    return NextResponse.json(
      { success: false, error: '기획사 목록 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 기획사 프로필 생성/업데이트
 * POST /api/agencies
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const userId = body.userId || 'temp-user-id';
    
    // 필수 필드 검증
    const requiredFields = ['companyName'];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { success: false, error: `${field}는 필수 입력 항목입니다.` },
          { status: 400 }
        );
      }
    }

    // 사업자등록번호 형식 검증 (선택사항)
    if (body.businessNumber) {
      const businessNumberRegex = /^\d{3}-\d{2}-\d{5}$/;
      if (!businessNumberRegex.test(body.businessNumber)) {
        return NextResponse.json(
          { success: false, error: '사업자등록번호 형식이 올바르지 않습니다. (예: 123-45-67890)' },
          { status: 400 }
        );
      }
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

    const agencyData = {
      companyName: body.companyName,
      businessNumber: body.businessNumber,
      representative: body.representative,
      phone: body.phone,
      officeAddress: body.officeAddress,
      description: body.description,
      logoUrl: body.logoUrl,
      website: body.website,
      specialties: body.specialties,
      verified: false, // 새로운 기획사는 미인증 상태
    };

    const result = await AgencyService.upsertAgencyProfile(userId, agencyData);

    logger.info("Agency profile upserted", {
      agencyId: result.id,
      userId,
      companyName: result.companyName,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: '기획사 프로필이 성공적으로 저장되었습니다.',
    });
  } catch (error) {
    logger.error("POST /api/agencies error:", error as Error);
    return NextResponse.json(
      { success: false, error: '기획사 프로필 저장 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 기획사 프로필 업데이트
 * PUT /api/agencies
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const userId = body.userId || 'temp-user-id';
    
    if (!body.id) {
      return NextResponse.json(
        { success: false, error: '기획사 ID가 필요합니다.' },
        { status: 400 }
      );
    }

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
      agencyId: result.id,
      userId,
      companyName: result.companyName,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: '기획사 프로필이 성공적으로 업데이트되었습니다.',
    });
  } catch (error) {
    logger.error("PUT /api/agencies error:", error as Error);
    return NextResponse.json(
      { success: false, error: '기획사 프로필 업데이트 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 기획사 삭제
 * DELETE /api/agencies
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const agencyId = searchParams.get('id');
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const userId = searchParams.get('userId') || 'temp-user-id';
    
    if (!agencyId) {
      return NextResponse.json(
        { success: false, error: '기획사 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    const result = await AgencyService.deleteAgency(agencyId, userId);

    logger.info("Agency deleted", {
      agencyId,
      userId,
    });

    return NextResponse.json({
      success: true,
      message: '기획사가 성공적으로 삭제되었습니다.',
    });
  } catch (error) {
    logger.error("DELETE /api/agencies error:", error as Error);
    return NextResponse.json(
      { success: false, error: '기획사 삭제 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}