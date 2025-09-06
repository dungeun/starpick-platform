import { NextRequest, NextResponse } from "next/server";

import { logger } from '../../../lib/logger/production-logger';

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET /api/ui-config - StarPick UI 설정 조회 (간소화된 목업)
export async function GET(request: NextRequest) {
  try {
    // 언어 파라미터 추출
    const { searchParams } = new URL(request.url);
    const language = searchParams.get("language") || "ko";

    // StarPick 기본 UI 설정
    const defaultConfig = {
      header: {
        logo: {
          text: "StarPick",
          imageUrl: null,
        },
        menus: [
          {
            id: "menu-1",
            label: "연예인 찾기",
            href: "/entertainers",
            order: 1,
            visible: true,
          },
          {
            id: "menu-2",
            label: "이벤트 요청",
            href: "/events",
            order: 2,
            visible: true,
          },
          {
            id: "menu-3",
            label: "커뮤니티",
            href: "/community",
            order: 3,
            visible: true,
          },
        ],
        ctaButton: {
          text: "시작하기",
          href: "/register",
          visible: true,
        },
      },
      footer: {
        columns: [
          {
            id: "column-1",
            title: "서비스",
            order: 1,
            links: [
              {
                id: "link-1",
                label: "연예인 찾기",
                href: "/entertainers",
                order: 1,
                visible: true,
              },
              {
                id: "link-2",
                label: "이벤트 요청",
                href: "/events",
                order: 2,
                visible: true,
              },
            ],
          },
          {
            id: "column-2",
            title: "회사",
            order: 2,
            links: [
              {
                id: "link-3",
                label: "회사소개",
                href: "/about",
                order: 1,
                visible: true,
              },
              {
                id: "link-4",
                label: "연락처",
                href: "/contact",
                order: 2,
                visible: true,
              },
            ],
          },
        ],
        social: [
          {
            platform: "instagram",
            url: "https://instagram.com/starpick",
            visible: true,
          },
          {
            platform: "youtube",
            url: "https://youtube.com/starpick",
            visible: true,
          },
        ],
        copyright: "© 2024 StarPick. All rights reserved.",
      },
      mainPage: {
        heroSlides: [
          {
            id: "slide-1",
            type: "blue",
            title: "연예인과 행사를 연결하는 플랫폼",
            subtitle: "StarPick에서 완벽한 매칭을 경험하세요",
            bgColor: "bg-gradient-to-br from-blue-400 to-blue-600",
            order: 1,
            visible: true,
          },
        ],
        categoryMenus: [
          {
            id: "cat-all",
            name: "전체",
            categoryId: "all",
            icon: "⭐",
            href: "/entertainers",
            order: 0,
            visible: true,
          },
          {
            id: "cat-singer",
            name: "가수",
            categoryId: "singer",
            icon: "🎤",
            href: "/entertainers/singer",
            order: 1,
            visible: true,
          },
          {
            id: "cat-mc",
            name: "MC/사회자",
            categoryId: "mc",
            icon: "🎙️",
            href: "/entertainers/mc",
            order: 2,
            visible: true,
          },
          {
            id: "cat-comedian",
            name: "개그맨",
            categoryId: "comedian",
            icon: "😄",
            href: "/entertainers/comedian",
            order: 3,
            visible: true,
          },
          {
            id: "cat-actor",
            name: "배우",
            categoryId: "actor",
            icon: "🎭",
            href: "/entertainers/actor",
            order: 4,
            visible: true,
          },
          {
            id: "cat-model",
            name: "모델",
            categoryId: "model",
            icon: "👔",
            href: "/entertainers/model",
            order: 5,
            visible: true,
          },
          {
            id: "cat-dancer",
            name: "댄서",
            categoryId: "dancer",
            icon: "💃",
            href: "/entertainers/dancer",
            order: 6,
            visible: true,
          },
          {
            id: "cat-magician",
            name: "마술사",
            categoryId: "magician",
            icon: "🎩",
            href: "/entertainers/magician",
            order: 7,
            visible: true,
          },
          {
            id: "cat-band",
            name: "밴드",
            categoryId: "band",
            icon: "🎸",
            href: "/entertainers/band",
            order: 8,
            visible: true,
          },
          {
            id: "cat-dj",
            name: "DJ",
            categoryId: "dj",
            icon: "🎧",
            href: "/entertainers/dj",
            order: 9,
            visible: true,
          },
          {
            id: "cat-trot",
            name: "트로트가수",
            categoryId: "trot",
            icon: "🎵",
            href: "/entertainers/trot",
            order: 10,
            visible: true,
          },
          {
            id: "cat-influencer",
            name: "인플루언서",
            categoryId: "influencer",
            icon: "📱",
            href: "/entertainers/influencer",
            order: 11,
            visible: true,
          },
        ],
        quickLinks: [
          {
            id: "quick-1",
            title: "🎪 이벤트",
            icon: "🎪",
            link: "/events",
            order: 1,
            visible: true,
          },
          {
            id: "quick-2",
            title: "🏆 랭킹",
            icon: "🏆",
            link: "/ranking",
            order: 2,
            visible: true,
          },
          {
            id: "quick-3",
            title: "💎 프리미엄",
            icon: "💎",
            link: "/premium",
            order: 3,
            visible: true,
          },
        ],
        promoBanner: {
          title: "StarPick 프리미엄 서비스",
          subtitle: "전문 연예인 매칭으로 더 완벽한 이벤트를",
          icon: "⭐",
          visible: true,
        },
        sectionOrder: [
          { id: "hero", type: "hero", order: 1, visible: true },
          { id: "category", type: "category", order: 2, visible: true },
          { id: "quicklinks", type: "quicklinks", order: 3, visible: true },
          { id: "promo", type: "promo", order: 4, visible: true },
          { id: "ranking", type: "ranking", order: 5, visible: true },
          { id: "recommended", type: "recommended", order: 6, visible: true },
        ],
      },
    };

    logger.info("StarPick UI config returned successfully");
    return NextResponse.json({ config: defaultConfig });
  } catch (error) {
    logger.error("StarPick UI config error:", error as Error);
    
    // 기본 폴백 설정
    const fallbackConfig = {
      header: {
        logo: { text: "StarPick", imageUrl: null },
        menus: [],
        ctaButton: { text: "시작하기", href: "/register", visible: true },
      },
      footer: {
        columns: [],
        social: [],
        copyright: "© 2024 StarPick. All rights reserved.",
      },
      mainPage: {
        heroSlides: [],
        categoryMenus: [],
        quickLinks: [],
        promoBanner: { title: "", subtitle: "", icon: "", visible: false },
        sectionOrder: [],
      },
    };
    
    return NextResponse.json({ config: fallbackConfig });
  }
}

// POST /api/ui-config - UI 설정 업데이트 (관리자 전용) - 목업
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    logger.info("StarPick UI config update request received (mock)");
    
    // 목업: 항상 성공 응답
    return NextResponse.json({
      success: true,
      message: "StarPick UI configuration updated successfully (mock)",
    });
  } catch (error) {
    logger.error("StarPick UI config update error:", error as Error);
    return NextResponse.json(
      { error: "Failed to update UI configuration" },
      { status: 500 },
    );
  }
}