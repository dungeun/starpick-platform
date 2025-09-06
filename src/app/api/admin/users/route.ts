import { NextRequest, NextResponse } from "next/server";
import { DatabaseClient } from "@/lib/db/postgres";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { logger } from '../../../../lib/logger/production-logger';

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// 인증 미들웨어
async function authenticate(request: NextRequest) {
  const JWT_SECRET = process.env.JWT_SECRET;
  if (!JWT_SECRET) {
    logger.error("JWT_SECRET is not configured");
    return null;
  }

  // Authorization 헤더 확인
  let token = request.headers.get("Authorization")?.replace("Bearer ", "");

  // 쿠키 확인
  if (!token) {
    const cookieStore = cookies();
    token = cookieStore.get("auth-token")?.value;
  }

  if (!token) {
    return null;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      id: string;
      userId: string;
      email: string;
      type: string;
      name: string;
    };
    return decoded;
  } catch (error) {
    logger.error("Token verification failed:", error as Error);
    return null;
  }
}

// GET /api/admin/users - 모든 사용자 조회
export async function GET(request: NextRequest) {
  try {
    const user = await authenticate(request);
    if (!user) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 },
      );
    }

    // 관리자만 접근 가능
    const userType = user.type?.toUpperCase();
    logger.info("User authentication:", { userId: user.id || user.userId, userType });
    if (userType !== "ADMIN") {
      return NextResponse.json(
        { error: "관리자만 접근할 수 있습니다." },
        { status: 403 },
      );
    }

    // URL 파라미터 가져오기
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const offset = (page - 1) * limit;

    // 쿼리 조건 구성
    let whereConditions: string[] = [];
    let queryParams: any[] = [];
    let paramCount = 1;

    if (type && type !== "all") {
      // StarPick DB는 CLIENT, ENTERTAINER, ADMIN 타입만 있음
      if (type === "client" || type === "business") {
        whereConditions.push(`type = 'CLIENT'`);
      } else if (type === "entertainer" || type === "influencer") {
        whereConditions.push(`type = 'ENTERTAINER'`);
      } else if (type === "admin") {
        whereConditions.push(`type = 'ADMIN'`);
      } else {
        whereConditions.push(`type = $${paramCount}`);
        queryParams.push(type.toUpperCase());
        paramCount++;
      }
    }

    if (search) {
      whereConditions.push(`(LOWER(name) LIKE $${paramCount} OR LOWER(email) LIKE $${paramCount + 1})`);
      queryParams.push(`%${search.toLowerCase()}%`, `%${search.toLowerCase()}%`);
      paramCount += 2;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // 전체 사용자 수 계산 (페이지네이션용)
    const countQuery = `SELECT COUNT(*) FROM users ${whereClause}`;
    const countResult = await DatabaseClient.query(countQuery, queryParams);
    const totalCount = parseInt(countResult.rows[0].count);
    const totalPages = Math.ceil(totalCount / limit);

    // 사용자 조회 (페이지네이션 적용)
    const usersQuery = `
      SELECT 
        u.id, u.email, u.name, u.type, u.phone, u.created_at, u.updated_at,
        ep.category as entertainer_category, ep.instagram, ep.youtube, 
        ep.description, ep.instagram_followers, ep.youtube_subscribers,
        cp.company_name, cp.business_number, cp.address as business_address
      FROM users u
      LEFT JOIN entertainer_profiles ep ON u.id = ep.user_id
      LEFT JOIN client_profiles cp ON u.id = cp.user_id
      ${whereClause}
      ORDER BY u.created_at DESC
      LIMIT $${paramCount} OFFSET $${paramCount + 1}
    `;

    queryParams.push(limit, offset);
    const usersResult = await DatabaseClient.query(usersQuery, queryParams);

    // 사용자 데이터 포맷팅
    const users = usersResult.rows.map((row) => ({
      id: row.id.toString(),
      email: row.email,
      name: row.name,
      type: row.type,
      status: 'ACTIVE', // StarPick DB에는 status 컬럼이 없으므로 기본값
      createdAt: row.created_at,
      lastLogin: row.updated_at,
      profile: row.type === 'ENTERTAINER' ? {
        category: row.entertainer_category,
        instagram: row.instagram,
        instagramFollowers: row.instagram_followers,
        youtube: row.youtube,
        youtubeSubscribers: row.youtube_subscribers,
        bio: row.description
      } : null,
      businessProfile: row.type === 'CLIENT' ? {
        companyName: row.company_name,
        businessNumber: row.business_number,
        businessAddress: row.business_address
      } : null
    }));

    return NextResponse.json({
      users,
      page,
      totalPages,
      totalCount,
    });
  } catch (error) {
    logger.error("Error fetching users:", error as Error);
    return NextResponse.json(
      { 
        error: "사용자 목록을 불러오는데 실패했습니다.",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 },
    );
  }
}