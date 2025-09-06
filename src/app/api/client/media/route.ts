import { NextRequest, NextResponse } from "next/server";
import { DatabaseClient } from "@/lib/db/postgres";
import { authService } from "@/lib/auth/services";
import { logger } from "@/lib/logger/production-logger";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET /api/client/media - 미디어 아이템 조회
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

    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type"); // gallery or videos
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");

    let query = `
      SELECT 
        id, type, url, thumbnail_url, title, description,
        view_count, like_count, is_featured, order_index, created_at
      FROM client_media
      WHERE client_id = $1
    `;
    const params: any[] = [decoded.userId];
    let paramIndex = 2;

    if (type === "gallery") {
      query += ` AND type = 'image'`;
    } else if (type === "videos") {
      query += ` AND type = 'video'`;
    }

    query += ` ORDER BY is_featured DESC, order_index ASC, created_at DESC`;
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await DatabaseClient.query(query, params);

    const items = result.rows.map(row => ({
      id: row.id.toString(),
      type: row.type,
      url: row.url,
      thumbnailUrl: row.thumbnail_url,
      title: row.title,
      description: row.description,
      viewCount: row.view_count,
      likeCount: row.like_count,
      isFeatured: row.is_featured,
      orderIndex: row.order_index,
      createdAt: row.created_at
    }));

    return NextResponse.json({ items });
  } catch (error) {
    logger.error("미디어 조회 오류:", error);
    return NextResponse.json(
      { error: "미디어를 불러오는데 실패했습니다" },
      { status: 500 }
    );
  }
}

// POST /api/client/media - 미디어 아이템 추가
export async function POST(request: NextRequest) {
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
    const { type, url, thumbnailUrl, title, description, isFeatured } = body;

    if (!type || !url) {
      return NextResponse.json(
        { error: "필수 정보가 누락되었습니다" },
        { status: 400 }
      );
    }

    const insertQuery = `
      INSERT INTO client_media (
        client_id, type, url, thumbnail_url, title, description, is_featured
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;

    const result = await DatabaseClient.query(insertQuery, [
      decoded.userId,
      type,
      url,
      thumbnailUrl,
      title,
      description,
      isFeatured || false
    ]);

    return NextResponse.json({
      message: "미디어가 추가되었습니다",
      media: result.rows[0]
    });
  } catch (error) {
    logger.error("미디어 추가 오류:", error);
    return NextResponse.json(
      { error: "미디어 추가에 실패했습니다" },
      { status: 500 }
    );
  }
}

// DELETE /api/client/media/[id] - 미디어 아이템 삭제
export async function DELETE(request: NextRequest) {
  try {
    const token = request.headers.get("Authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json({ error: "인증이 필요합니다" }, { status: 401 });
    }

    const decoded = await authService.validateToken(token);
    if (!decoded || decoded.type !== "CLIENT") {
      return NextResponse.json({ error: "권한이 없습니다" }, { status: 403 });
    }

    const { pathname } = new URL(request.url);
    const mediaId = pathname.split("/").pop();

    if (!mediaId) {
      return NextResponse.json(
        { error: "미디어 ID가 필요합니다" },
        { status: 400 }
      );
    }

    const deleteQuery = `
      DELETE FROM client_media 
      WHERE id = $1 AND client_id = $2
      RETURNING id
    `;

    const result = await DatabaseClient.query(deleteQuery, [mediaId, decoded.userId]);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: "미디어를 찾을 수 없거나 권한이 없습니다" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "미디어가 삭제되었습니다" });
  } catch (error) {
    logger.error("미디어 삭제 오류:", error);
    return NextResponse.json(
      { error: "미디어 삭제에 실패했습니다" },
      { status: 500 }
    );
  }
}