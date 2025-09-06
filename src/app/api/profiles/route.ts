import { NextRequest, NextResponse } from 'next/server';
import { ProfileService } from '@/lib/services/profile.service';

// GET /api/profiles - 프로필 피드 조회 (인스타그램 스타일)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const params = {
      type: searchParams.get('type') as 'AGENCY' | 'ENTERTAINER' | 'ALL' || 'ALL',
      category: searchParams.get('category') || undefined,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 20,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0,
    };
    
    const result = await ProfileService.getProfileFeed(params);
    
    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error fetching profile feed:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch profile feed' 
      },
      { status: 500 }
    );
  }
}