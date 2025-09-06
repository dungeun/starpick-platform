import { NextRequest, NextResponse } from "next/server";
import { DatabaseClient } from "@/lib/db/postgres";
import { logger } from '../../../../lib/logger/production-logger';

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    // StarPick 데이터베이스에서 실제 데모 계정들 가져오기
    const entertainers = await DatabaseClient.query(`
      SELECT u.email, u.name, u.type, ep.category
      FROM users u
      JOIN entertainer_profiles ep ON u.id = ep.user_id
      WHERE u.type = 'ENTERTAINER'
      ORDER BY RANDOM()
      LIMIT 1
    `);

    const clients = await DatabaseClient.query(`
      SELECT u.email, u.name, u.type, cp.company_name
      FROM users u
      LEFT JOIN client_profiles cp ON u.id = cp.user_id
      WHERE u.type IN ('BUSINESS', 'CLIENT')
      ORDER BY RANDOM()
      LIMIT 1
    `);

    const admins = await DatabaseClient.query(`
      SELECT email, name, type
      FROM users
      WHERE type = 'ADMIN'
      LIMIT 1
    `);

    // 랜덤하게 선택된 실제 계정들 반환
    const demoAccounts = {
      influencer: entertainers.rows[0] ? {
        email: entertainers.rows[0].email,
        name: entertainers.rows[0].name,
        password: "entertainer2024", // 업데이트된 비밀번호
        type: "entertainer",
        category: entertainers.rows[0].category?.toLowerCase()
      } : {
        email: "kimstar@starpick.co.kr",
        name: "김스타",
        password: "entertainer2024",
        type: "entertainer",
        category: "singer"
      },
      business: clients.rows[0] ? {
        email: clients.rows[0].email,
        name: clients.rows[0].name,
        password: "client2024", // 업데이트된 비밀번호
        type: "business",
        company: clients.rows[0].company_name
      } : {
        email: "event1@client.com",
        name: "이벤트기획사",
        password: "client2024",
        type: "business",
        company: "스타이벤트"
      },
      admin: admins.rows[0] ? {
        email: admins.rows[0].email,
        name: admins.rows[0].name,
        password: "admin2024", // 업데이트된 비밀번호
        type: "admin"
      } : {
        email: "admin@starpick.co.kr",
        name: "StarPick Admin",
        password: "admin2024",
        type: "admin"
      }
    };

    return NextResponse.json(demoAccounts);
  } catch (error) {
    logger.error("Failed to fetch StarPick demo accounts:", error);
    // 에러 발생 시 기본값 반환
    return NextResponse.json({
      influencer: {
        email: "kimstar@starpick.co.kr",
        name: "김스타",
        password: "entertainer2024",
        type: "entertainer",
        category: "singer"
      },
      business: {
        email: "event1@client.com",
        name: "이벤트기획사",
        password: "client2024",
        type: "business",
        company: "스타이벤트"
      },
      admin: {
        email: "admin@starpick.co.kr",
        name: "StarPick Admin",
        password: "admin2024",
        type: "admin"
      }
    });
  }
}
