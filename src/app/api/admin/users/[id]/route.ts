import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";

import { logger } from '../../../../../lib/logger/production-logger';
// API 라우트를 동적으로 설정 (정적 생성 방지)
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// 인증 미들웨어
async function authenticate(request: NextRequest) {
  const JWT_SECRET = process.env.JWT_SECRET;
  if (!JWT_SECRET) {
    logger.error("JWT_SECRET is not configured");
    return null;
  }
  const cookieStore = cookies();
  const token = cookieStore.get("auth-token")?.value;

  if (!token) {
    return null;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET as Error) as {
      id: string;
      email: string;
      type: string;
      name: string;
    };
    return decoded;
  } catch (error) {
    return null;
  }
}

// GET /api/admin/users/[id] - 특정 사용자 상세 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const user = await authenticate(request);
    if (!user) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 },
      );
    }

    // 관리자만 접근 가능
    const userType = user.type?.toLowerCase();
    if (userType !== "admin") {
      return NextResponse.json(
        { error: "관리자만 접근할 수 있습니다." },
        { status: 403 },
      );
    }

    // 사용자 상세 정보 조회
    const userDetail = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        profile: true,
        businessProfile: true,
        campaigns: {
          select: {
            id: true,
          },
        },
        applications: {
          where: {
            status: "APPROVED",
          },
          select: {
            id: true,
          },
        },
      },
    });

    if (!userDetail) {
      return NextResponse.json(
        { error: "사용자를 찾을 수 없습니다." },
        { status: 404 },
      );
    }

    // 응답 데이터 포맷팅
    const formattedUser = {
      id: userDetail.id,
      name: userDetail.name,
      email: userDetail.email,
      type: userDetail.type.toLowerCase(),
      status: userDetail.status?.toLowerCase() || "active",
      createdAt: userDetail.createdAt.toISOString().split("T")[0],
      lastLogin: userDetail.lastLogin
        ? userDetail.lastLogin.toISOString().split("T")[0]
        : "미접속",
      verified: userDetail.verified || false,
      campaigns:
        userDetail.type === "BUSINESS"
          ? userDetail.campaigns?.length || 0
          : userDetail.applications?.length || 0,
      applications:
        userDetail.type === "INFLUENCER"
          ? userDetail.applications?.length || 0
          : undefined,
      phone: userDetail.profile?.phone || "미등록",
      address:
        userDetail.type === "BUSINESS"
          ? userDetail.businessProfile?.businessAddress
          : (userDetail.profile as { address?: string } | null)?.address ||
            "미등록",
      profile: userDetail.profile
        ? {
            bio: userDetail.profile.bio,
            instagram: userDetail.profile.instagram,
            instagramFollowers: userDetail.profile.instagramFollowers,
            youtube: userDetail.profile.youtube,
            youtubeSubscribers: userDetail.profile.youtubeSubscribers,
            tiktok: userDetail.profile.tiktok,
            tiktokFollowers: userDetail.profile.tiktokFollowers,
            followerCount: userDetail.profile.followerCount,
            categories: userDetail.profile.categories,
            phone: userDetail.profile.phone,
            nationality: (userDetail.profile as unknown).nationality,
            realName: (userDetail.profile as unknown).realName,
            birthDate: (userDetail.profile as unknown).birthDate,
          }
        : undefined,
      businessProfile: userDetail.businessProfile
        ? {
            companyName: userDetail.businessProfile.companyName,
            businessNumber: userDetail.businessProfile.businessNumber,
            representativeName: userDetail.businessProfile.representativeName,
            businessAddress: userDetail.businessProfile.businessAddress,
            businessCategory: userDetail.businessProfile.businessCategory,
          }
        : undefined,
    };

    return NextResponse.json(formattedUser);
  } catch (error) {
    logger.error("사용자 상세 조회 오류:", error as Error);
    return NextResponse.json(
      { error: "사용자 정보를 불러오는데 실패했습니다." },
      { status: 500 },
    );
  } finally {
    await prisma.$disconnect();
  }
}

// PUT /api/admin/users/[id] - 사용자 정보 업데이트
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const user = await authenticate(request);
    if (!user) {
      return NextResponse.json(
        { error: "인증이 필요합니다." },
        { status: 401 },
      );
    }

    // 관리자만 접근 가능
    const userType = user.type?.toLowerCase();
    if (userType !== "admin") {
      return NextResponse.json(
        { error: "관리자만 접근할 수 있습니다." },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { name, status, type, phone, verified, statusReason, nationality } =
      body;

    logger.info("User update request:", { metadata: { userId: params.id, body } });

    // 사용자 기본 정보 업데이트
    const updateData: Record<string, unknown> = {};

    if (name !== undefined) {
      updateData.name = name;
    }

    if (status !== undefined) {
      // status를 대문자로 변환하고 유효성 검사
      const normalizedStatus = status.toUpperCase();
      if (["ACTIVE", "INACTIVE", "SUSPENDED"].includes(normalizedStatus)) {
        updateData.status = normalizedStatus;
        updateData.statusUpdatedAt = new Date();
      } else {
        logger.error("Invalid status value:", status as Error);
        return NextResponse.json(
          { error: `잘못된 상태 값입니다: ${status}` },
          { status: 400 },
        );
      }
    }

    if (type !== undefined) {
      const normalizedType = type.toUpperCase();
      if (["ADMIN", "BUSINESS", "INFLUENCER"].includes(normalizedType)) {
        updateData.type = normalizedType;
      } else {
        logger.error("Invalid type value:", type as Error);
        return NextResponse.json(
          { error: `잘못된 사용자 유형입니다: ${type}` },
          { status: 400 },
        );
      }
    }

    if (verified !== undefined) {
      updateData.verified = Boolean(verified);
    }

    if (statusReason !== undefined) {
      updateData.statusReason = statusReason;
    }

    // 트랜잭션으로 사용자와 프로필 업데이트
    const updatedUser = await prisma.$transaction(async (prisma) => {
      // 사용자 기본 정보 업데이트
      const user = await prisma.user.update({
        where: { id: params.id },
        data: updateData,
        include: {
          profile: true,
          businessProfile: true,
        },
      });

      // 프로필 관련 필드 업데이트
      if (phone !== undefined || nationality !== undefined) {
        const profileUpdateData: Record<string, unknown> = {};

        if (phone !== undefined) {
          profileUpdateData.phone = phone;
        }

        if (nationality !== undefined) {
          profileUpdateData.nationality = nationality;
        }

        // 프로필이 없으면 생성
        await prisma.profile.upsert({
          where: { userId: params.id },
          update: profileUpdateData,
          create: {
            userId: params.id,
            ...profileUpdateData,
          },
        });
      }

      // 업데이트된 정보 다시 조회
      return await prisma.user.findUnique({
        where: { id: params.id },
        include: {
          profile: true,
          businessProfile: true,
        },
      });
    });

    return NextResponse.json({
      message: "사용자 정보가 업데이트되었습니다.",
      user: updatedUser,
    });
  } catch (error) {
    logger.error("사용자 업데이트 오류:", error as Error);
    return NextResponse.json(
      { error: "사용자 정보 업데이트에 실패했습니다." },
      { status: 500 },
    );
  } finally {
    await prisma.$disconnect();
  }
}

// DELETE - 사용자 삭제
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    // 관리자 권한 확인
    const session = await getServerSession();
    if (!session || session.user.type !== "ADMIN") {
      return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
    }

    // 자기 자신은 삭제할 수 없음
    if (session.user.id === params.id) {
      return NextResponse.json(
        { error: "자기 자신은 삭제할 수 없습니다." },
        { status: 400 },
      );
    }

    // 사용자 존재 확인
    const user = await prisma.user.findUnique({
      where: { id: params.id },
      include: {
        profile: true,
        businessProfile: true,
        campaigns: true,
        applications: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "사용자를 찾을 수 없습니다." },
        { status: 404 },
      );
    }

    // 연관 데이터가 있는지 확인
    const hasCampaigns = user.campaigns && user.campaigns.length > 0;
    const hasApplications = user.applications && user.applications.length > 0;

    if (hasCampaigns || hasApplications) {
      // Soft delete - 상태를 DELETED로 변경
      await prisma.user.update({
        where: { id: params.id },
        data: {
          status: "DELETED",
          deletedAt: new Date(),
          email: `deleted_${Date.now()}_${user.email}`, // 이메일 중복 방지
        },
      });

      logger.info(`User soft deleted: ${params.id}`);
      return NextResponse.json({
        message: "사용자가 비활성화되었습니다 (연관 데이터 존재).",
        softDeleted: true,
      });
    } else {
      // Hard delete - 실제로 삭제
      await prisma.$transaction(async (prisma) => {
        // 프로필 삭제
        if (user.profile) {
          await prisma.influencerProfile.delete({
            where: { userId: params.id },
          });
        }

        // 비즈니스 프로필 삭제
        if (user.businessProfile) {
          await prisma.businessProfile.delete({
            where: { userId: params.id },
          });
        }

        // 사용자 삭제
        await prisma.user.delete({
          where: { id: params.id },
        });
      });

      logger.info(`User hard deleted: ${params.id}`);
      return NextResponse.json({
        message: "사용자가 완전히 삭제되었습니다.",
        hardDeleted: true,
      });
    }
  } catch (error) {
    logger.error("사용자 삭제 오류:", error);
    return NextResponse.json(
      { error: "사용자 삭제에 실패했습니다." },
      { status: 500 },
    );
  } finally {
    await prisma.$disconnect();
  }
}
