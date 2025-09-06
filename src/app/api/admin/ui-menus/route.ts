import { NextRequest, NextResponse } from "next/server";
import { Pool } from 'pg';

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { logger } from '../../../../lib/logger/production-logger';

// PostgreSQL 연결 설정
const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'starpick_db',
  password: process.env.DB_PASSWORD || 'password',
  port: parseInt(process.env.DB_PORT || '5432'),
});

// GET: 헤더 메뉴 목록 조회 (PostgreSQL 연동)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") || "header";

    if (type === "header") {
      const result = await pool.query(`
        SELECT 
          menu_id as id,
          menu_id as "sectionId",
          label,
          href,
          icon,
          visible,
          order_index as "order"
        FROM header_menus 
        WHERE visible = true 
        ORDER BY order_index ASC
      `);

      const menus = result.rows.map(menu => ({
        id: menu.id,
        sectionId: menu.sectionId,
        label: menu.label,
        href: menu.href,
        icon: menu.icon,
        visible: menu.visible,
        order: menu.order
      }));

      return NextResponse.json({ menus }, { status: 200 });
    } else {
      // Footer 메뉴는 기존 목업 유지
      const footerMenus = [
        {
          id: "footer-about",
          sectionId: "footer.menu.about",
          label: "회사소개",
          href: "/about",
          visible: true,
          order: 1
        },
        {
          id: "footer-contact", 
          sectionId: "footer.menu.contact",
          label: "연락처",
          href: "/contact",
          visible: true,
          order: 2
        }
      ];
      return NextResponse.json({ menus: footerMenus }, { status: 200 });
    }
  } catch (error) {
    logger.error("헤더 메뉴 조회 실패:", error as Error);
    return NextResponse.json(
      { error: "Failed to fetch menus" },
      { status: 500 },
    );
  }
}

// POST: 헤더 메뉴 추가 (PostgreSQL 연동)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    logger.info("헤더 메뉴 생성 요청:", body);
    
    // 다음 order 값 계산
    const maxOrderResult = await pool.query(`
      SELECT COALESCE(MAX(order_index), 0) + 1 as next_order 
      FROM header_menus
    `);
    const nextOrder = maxOrderResult.rows[0].next_order;

    // 메뉴 ID 생성
    const menuId = body.name ? body.name.toLowerCase().replace(/\s+/g, '-') : `menu-${Date.now()}`;
    
    const result = await pool.query(`
      INSERT INTO header_menus (menu_id, label, href, icon, visible, order_index)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `, [
      menuId,
      body.name || "새 메뉴",
      body.href || "/",
      body.icon || null,
      true,
      nextOrder
    ]);

    const newMenu = result.rows[0];
    const responseMenu = {
      id: newMenu.menu_id,
      sectionId: newMenu.menu_id,
      label: newMenu.label,
      href: newMenu.href,
      icon: newMenu.icon,
      visible: newMenu.visible,
      order: newMenu.order_index
    };

    return NextResponse.json({ 
      success: true,
      message: "헤더 메뉴가 생성되었습니다",
      menu: responseMenu 
    }, { status: 201 });
  } catch (error) {
    logger.error("헤더 메뉴 생성 실패:", error as Error);
    return NextResponse.json(
      { error: "Failed to create menu" },
      { status: 500 },
    );
  }
}

// PUT: 헤더 메뉴 수정 (PostgreSQL 연동)  
export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    logger.info("헤더 메뉴 수정 요청:", body);
    
    const result = await pool.query(`
      UPDATE header_menus 
      SET 
        label = COALESCE($2, label),
        href = COALESCE($3, href), 
        icon = COALESCE($4, icon),
        visible = COALESCE($5, visible),
        order_index = COALESCE($6, order_index),
        updated_at = CURRENT_TIMESTAMP
      WHERE menu_id = $1 
      RETURNING *
    `, [
      body.id,
      body.name || body.label,
      body.href,
      body.icon,
      body.visible,
      body.order
    ]);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: "Menu not found" },
        { status: 404 }
      );
    }

    const updatedMenu = result.rows[0];
    const responseMenu = {
      id: updatedMenu.menu_id,
      sectionId: updatedMenu.menu_id,
      label: updatedMenu.label,
      href: updatedMenu.href,
      icon: updatedMenu.icon,
      visible: updatedMenu.visible,
      order: updatedMenu.order_index
    };

    return NextResponse.json({ 
      success: true,
      message: "헤더 메뉴가 수정되었습니다",
      menu: responseMenu 
    }, { status: 200 });
  } catch (error) {
    logger.error("헤더 메뉴 수정 실패:", error as Error);
    return NextResponse.json(
      { error: "Failed to update menu" },
      { status: 500 },
    );
  }
}

// DELETE: 헤더 메뉴 삭제 (PostgreSQL 연동)
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    
    if (!id) {
      return NextResponse.json(
        { error: "Menu ID is required" },
        { status: 400 }
      );
    }

    logger.info("헤더 메뉴 삭제 요청:", { id });

    const result = await pool.query(`
      DELETE FROM header_menus 
      WHERE menu_id = $1 
      RETURNING menu_id, label
    `, [id]);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: "Menu not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ 
      success: true, 
      message: `헤더 메뉴 '${result.rows[0].label}'가 삭제되었습니다` 
    }, { status: 200 });
  } catch (error) {
    logger.error("헤더 메뉴 삭제 실패:", error as Error);
    return NextResponse.json(
      { error: "Failed to delete menu" },
      { status: 500 },
    );
  }
}
