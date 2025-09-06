import { NextRequest, NextResponse } from 'next/server';
import { AdminStatsService } from '@/lib/services/admin-stats.service';

// GET /api/admin/rankings - 랭킹 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'all';
    const limit = parseInt(searchParams.get('limit') || '10');

    let data;
    
    switch (type) {
      case 'agency':
        // 기획사 랭킹
        data = {
          agencies: await AdminStatsService.getAgencyRanking(limit)
        };
        break;
        
      case 'entertainer':
        // 아티스트 랭킹
        data = {
          entertainers: await AdminStatsService.getEntertainerRanking(limit)
        };
        break;
        
      case 'all':
        // 전체 랭킹
        const [agencies, entertainers] = await Promise.all([
          AdminStatsService.getAgencyRanking(limit),
          AdminStatsService.getEntertainerRanking(limit)
        ]);
        
        data = {
          agencies,
          entertainers
        };
        break;
        
      default:
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid ranking type'
          },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      type,
      data
    });
  } catch (error) {
    console.error('Error fetching rankings:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch rankings' 
      },
      { status: 500 }
    );
  }
}