import { NextRequest, NextResponse } from "next/server";
import { DatabaseClient } from "@/lib/db/postgres";
import { logger } from "@/lib/logger/production-logger";

export const dynamic = "force-dynamic";

// GET: 추천 기획사 목록 가져오기
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "6", 10);
    const offset = parseInt(searchParams.get("offset") || "0", 10);

    logger.info(`Fetching featured agencies: limit=${limit}, offset=${offset}`);

    // 기획사 프로필 데이터 조회
    const agencies = await DatabaseClient.findMany<any>(
      "client_profiles cp",
      {},
      {
        select: [
          "cp.id",
          "cp.company_name",
          "cp.description", 
          "cp.profile_image",
          "cp.cover_image",
          "cp.website",
          "cp.instagram", 
          "cp.youtube",
          "cp.established_date",
          "cp.employee_count",
          "cp.address",
          "cp.created_at"
        ],
        orderBy: "cp.created_at DESC",
        limit: limit,
        offset: offset
      }
    );

    // 데이터 변환 (카드에 적합한 형태로)
    const formattedAgencies = agencies.map(agency => ({
      id: agency.id,
      companyName: agency.company_name,
      description: agency.description,
      profileImage: agency.profile_image,
      coverImage: agency.cover_image,
      website: agency.website,
      instagram: agency.instagram,
      youtube: agency.youtube,
      establishedDate: agency.established_date,
      employeeCount: agency.employee_count,
      address: agency.address,
      // 추가 계산된 필드
      yearsExperience: agency.established_date 
        ? new Date().getFullYear() - new Date(agency.established_date).getFullYear()
        : null,
      isVerified: true, // 모든 등록된 기획사는 검증된 것으로 간주
      tags: [
        agency.employee_count && agency.employee_count > 10 ? "대형" : "소규모",
        agency.established_date && (new Date().getFullYear() - new Date(agency.established_date).getFullYear()) > 5 ? "경력" : "신규"
      ].filter(Boolean)
    }));

    return NextResponse.json({
      agencies: formattedAgencies,
      total: formattedAgencies.length,
      hasMore: formattedAgencies.length === limit, // 간단한 hasMore 로직
      success: true,
    });

  } catch (error) {
    logger.error("Error fetching featured agencies:", error as Error);
    return NextResponse.json(
      {
        error: "Failed to fetch agencies",
        success: false,
      },
      { status: 500 }
    );
  }
}