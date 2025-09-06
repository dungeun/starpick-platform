import { NextRequest, NextResponse } from "next/server";
import { DatabaseClient } from "@/lib/db/postgres";
import * as bcrypt from "bcryptjs";
import { logger } from '../../../lib/logger/production-logger';

export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  logger.info("=== 기획사 로그인 디버깅 API ===");

  try {
    const body = await request.json();
    const { email } = body;
    
    // 1. 기본 테스트 이메일로 사용자 조회
    const testEmail = email || "event1@client.com";
    logger.info("테스트 이메일:", testEmail);

    // 2. 데이터베이스에서 사용자 조회
    const user = await DatabaseClient.findOne("users", { email: testEmail });
    logger.info("조회된 사용자:", user ? {
      id: user.id,
      email: user.email,
      name: user.name,
      type: user.type
    } : "사용자 없음");

    // 3. 비밀번호 확인
    let passwordCheck = null;
    if (user) {
      const isValidPassword = await bcrypt.compare("client2024", user.password);
      passwordCheck = isValidPassword;
      logger.info("비밀번호 확인:", isValidPassword);
    }

    // 4. 모든 BUSINESS/CLIENT 타입 사용자 조회
    const businessUsers = await DatabaseClient.query(`
      SELECT email, name, type FROM users 
      WHERE type IN ('BUSINESS', 'CLIENT')
      LIMIT 5
    `);
    logger.info("BUSINESS/CLIENT 사용자들:", businessUsers.rows);

    return NextResponse.json({
      success: true,
      testEmail,
      userFound: !!user,
      userType: user?.type,
      passwordValid: passwordCheck,
      businessUsers: businessUsers.rows
    });
  } catch (error) {
    logger.error("디버깅 중 에러:", error);
    return NextResponse.json(
      {
        error: "디버깅 실패",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 },
    );
  }
}
