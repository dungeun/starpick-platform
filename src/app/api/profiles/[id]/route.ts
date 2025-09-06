import { NextRequest, NextResponse } from 'next/server';
import { ProfileService } from '@/lib/services/profile.service';

// GET /api/profiles/[id] - 프로필 상세 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') as 'AGENCY' | 'ENTERTAINER';
    
    if (!type) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Profile type is required' 
        },
        { status: 400 }
      );
    }
    
    const profileId = parseInt(params.id);
    if (isNaN(profileId)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid profile ID' 
        },
        { status: 400 }
      );
    }
    
    const profile = await ProfileService.getProfileDetail(profileId, type);
    
    if (!profile) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Profile not found' 
        },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: profile
    });
  } catch (error) {
    console.error('Error fetching profile detail:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch profile detail' 
      },
      { status: 500 }
    );
  }
}