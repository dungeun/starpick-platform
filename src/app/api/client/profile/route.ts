import { NextRequest, NextResponse } from "next/server";
import { DatabaseClient } from "@/lib/db/postgres";
import { authService } from "@/lib/auth/services";
import { logger } from "@/lib/logger/production-logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET /api/client/profile - 기획사 프로필 조회
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("Authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json({ error: "인증이 필요합니다" }, { status: 401 });
    }

    const decoded = await authService.validateToken(token);
    if (!decoded || decoded.type !== "CLIENT") {
      return NextResponse.json({ error: "권한이 없습니다" }, { status: 403 });
    }

    // 프로필 정보 조회
    const profileQuery = `
      SELECT 
        u.id, u.name, u.email, u.phone,
        cp.company_name, cp.business_number, cp.address, cp.description,
        cp.profile_image, cp.cover_image, cp.website, cp.instagram, cp.youtube,
        cp.established_date, cp.employee_count
      FROM users u
      LEFT JOIN client_profiles cp ON u.id = cp.user_id
      WHERE u.id = $1
    `;
    
    const profileResult = await DatabaseClient.query(profileQuery, [decoded.userId]);
    const profile = profileResult.rows[0];

    // 프로젝트 통계 조회
    const statsQuery = `
      SELECT 
        COUNT(*) as total_projects,
        COUNT(CASE WHEN status = 'in_progress' THEN 1 END) as active_projects,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_projects
      FROM projects
      WHERE client_id = $1
    `;
    
    const statsResult = await DatabaseClient.query(statsQuery, [decoded.userId]);
    const stats = statsResult.rows[0];

    // 조회수 통계
    const viewsQuery = `
      SELECT COALESCE(SUM(view_count), 0) as total_views
      FROM client_media
      WHERE client_id = $1
    `;
    
    const viewsResult = await DatabaseClient.query(viewsQuery, [decoded.userId]);
    const views = viewsResult.rows[0];

    return NextResponse.json({
      id: profile.id,
      companyName: profile.company_name,
      businessNumber: profile.business_number,
      description: profile.description,
      profileImage: profile.profile_image,
      coverImage: profile.cover_image,
      website: profile.website,
      instagram: profile.instagram,
      youtube: profile.youtube,
      address: profile.address,
      phone: profile.phone,
      email: profile.email,
      establishedDate: profile.established_date,
      employeeCount: profile.employee_count,
      stats: {
        totalProjects: parseInt(stats.total_projects),
        activeProjects: parseInt(stats.active_projects),
        completedProjects: parseInt(stats.completed_projects),
        totalViews: parseInt(views.total_views)
      }
    });
  } catch (error) {
    logger.error("프로필 조회 오류:", error);
    return NextResponse.json(
      { error: "프로필을 불러오는데 실패했습니다" },
      { status: 500 }
    );
  }
}

// PUT /api/client/profile - 기획사 프로필 수정
export async function PUT(request: NextRequest) {
  try {
    const token = request.headers.get("Authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json({ error: "인증이 필요합니다" }, { status: 401 });
    }

    const decoded = await authService.validateToken(token);
    if (!decoded || decoded.type !== "CLIENT") {
      return NextResponse.json({ error: "권한이 없습니다" }, { status: 403 });
    }

    const body = await request.json();
    const {
      companyName, description, profileImage, coverImage,
      website, instagram, youtube, address, employeeCount
    } = body;

    const updateQuery = `
      UPDATE client_profiles
      SET 
        company_name = COALESCE($2, company_name),
        description = COALESCE($3, description),
        profile_image = COALESCE($4, profile_image),
        cover_image = COALESCE($5, cover_image),
        website = COALESCE($6, website),
        instagram = COALESCE($7, instagram),
        youtube = COALESCE($8, youtube),
        address = COALESCE($9, address),
        employee_count = COALESCE($10, employee_count),
        updated_at = CURRENT_TIMESTAMP
      WHERE user_id = $1
      RETURNING *
    `;

    const result = await DatabaseClient.query(updateQuery, [
      decoded.userId,
      companyName, description, profileImage, coverImage,
      website, instagram, youtube, address, employeeCount
    ]);

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "프로필을 찾을 수 없습니다" }, { status: 404 });
    }

    return NextResponse.json({ 
      message: "프로필이 업데이트되었습니다",
      profile: result.rows[0] 
    });
  } catch (error) {
    logger.error("프로필 수정 오류:", error);
    return NextResponse.json(
      { error: "프로필 수정에 실패했습니다" },
      { status: 500 }
    );
  }
}