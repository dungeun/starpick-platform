import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { logger } from '../../../../lib/logger/production-logger';

// StarPick: SNS 연동 목업 데이터
const mockSnsAccounts = [
  {
    platform: "instagram",
    username: "@kimstar_official",
    isConnected: true,
    followers: 15400,
    lastUpdated: new Date()
  },
  {
    platform: "youtube",
    username: "kimstar_channel",
    isConnected: true,
    followers: 8200,
    lastUpdated: new Date()
  },
  {
    platform: "tiktok",
    username: null,
    isConnected: false,
    followers: 0,
    lastUpdated: null
  },
  {
    platform: "naverBlog",
    username: null,
    isConnected: false,
    followers: 0,
    todayVisitors: 0,
    lastUpdated: null
  }
];

// GET: StarPick SNS 연동 상태 조회 (목업)
export async function GET(req: NextRequest) {
  try {
    logger.info("StarPick SNS 연동 상태 조회 (목업)");

    const totalFollowers = mockSnsAccounts.reduce((sum, acc) => sum + (acc.followers || 0), 0);

    return NextResponse.json({
      snsAccounts: mockSnsAccounts,
      totalFollowers,
      profile: {
        id: "demo-entertainer-id",
        name: "김스타",
        email: "entertainer@starpick.co.kr"
      }
    }, { status: 200 });
  } catch (error) {
    logger.error("StarPick SNS 연동 상태 조회 실패:", error);
    return NextResponse.json(
      { error: "Failed to fetch SNS accounts" },
      { status: 500 }
    );
  }
}

// POST: StarPick SNS 계정 연동/업데이트 (목업)
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { platform, username, disconnect = false } = body;

    logger.info("StarPick SNS 연동 요청 (목업):", { platform, username, disconnect });

    if (!platform) {
      return NextResponse.json(
        { error: "Platform is required" },
        { status: 400 }
      );
    }

    let followers = 0;
    let todayVisitors = 0;

    if (!disconnect && username) {
      // 목업 팔로워 데이터
      const mockData = {
        instagram: { followers: 15400 },
        youtube: { followers: 8200 },
        tiktok: { followers: 12100 },
        naverBlog: { followers: 3500, todayVisitors: 127 }
      };

      const data = mockData[platform as keyof typeof mockData] || { followers: 1000 };
      followers = data.followers;
      todayVisitors = ('todayVisitors' in data) ? data.todayVisitors : 0;
    }

    return NextResponse.json({
      success: true,
      platform,
      username: disconnect ? null : username,
      isConnected: !disconnect,
      followers,
      todayVisitors: platform === "naverBlog" ? todayVisitors : undefined,
      lastUpdated: new Date()
    }, { status: 200 });
  } catch (error) {
    logger.error("StarPick SNS 연동 실패:", error);
    return NextResponse.json(
      { error: "Failed to update SNS account" },
      { status: 500 }
    );
  }
}

// PUT: StarPick 팔로워 수 새로고침 (목업)
export async function PUT(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const platform = searchParams.get("platform");

    logger.info("StarPick 팔로워 수 새로고침 요청 (목업):", { platform });

    const mockResults = [
      {
        platform: "instagram",
        username: "@kimstar_official", 
        followers: 15420,
        lastUpdated: new Date()
      },
      {
        platform: "youtube",
        username: "kimstar_channel",
        followers: 8215,
        lastUpdated: new Date()
      }
    ];

    const results = platform 
      ? mockResults.filter(r => r.platform === platform)
      : mockResults;

    return NextResponse.json({
      success: true,
      updated: results
    }, { status: 200 });
  } catch (error) {
    logger.error("StarPick 팔로워 수 새로고침 실패:", error);
    return NextResponse.json(
      { error: "Failed to refresh followers" },
      { status: 500 }
    );
  }
}