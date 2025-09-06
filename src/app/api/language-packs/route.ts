import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET /api/language-packs - StarPick 기본 언어팩 반환
export async function GET(request: NextRequest) {
  // StarPick 기본 언어팩 - 하드코딩으로 제공
  const starPickLanguagePacks = [
    {
      id: "1",
      key: "common.title",
      ko: "StarPick - 연예인 매칭 플랫폼",
      en: "StarPick - Celebrity Matching Platform", 
      jp: "StarPick - 芸能人マッチングプラットフォーム",
      category: "common",
      description: "사이트 제목"
    },
    {
      id: "2", 
      key: "common.description",
      ko: "연예인과 행사 주최자를 연결하는 혁신적인 플랫폼",
      en: "An innovative platform connecting celebrities and event organizers",
      jp: "芸能人とイベント主催者を繋ぐ革新的なプラットフォーム",
      category: "common",
      description: "사이트 설명"
    },
    {
      id: "3",
      key: "entertainer.find",
      ko: "연예인 찾기",
      en: "Find Celebrities",
      jp: "芸能人を探す",
      category: "entertainer", 
      description: "연예인 찾기 버튼"
    },
    {
      id: "4",
      key: "event.request",
      ko: "행사 의뢰하기", 
      en: "Request Event",
      jp: "イベントを依頼する",
      category: "event",
      description: "행사 의뢰 버튼"
    }
  ];

  const category = request.nextUrl.searchParams.get("category");
  
  let filteredPacks = starPickLanguagePacks;
  if (category) {
    filteredPacks = starPickLanguagePacks.filter(pack => pack.category === category);
  }

  return NextResponse.json(filteredPacks);
}
