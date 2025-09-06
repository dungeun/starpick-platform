import { NextRequest, NextResponse } from 'next/server';
import { AdminStatsService } from '@/lib/services/admin-stats.service';

// GET /api/admin/stats - 관리자 대시보드 통계
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'dashboard';

    let data;
    
    switch (type) {
      case 'dashboard':
        // 전체 대시보드 통계
        data = await AdminStatsService.getDashboardStats();
        break;
        
      case 'matching':
        // 매칭 통계
        data = await AdminStatsService.getMatchingStats();
        break;
        
      case 'revenue':
        // 수익 통계
        data = await AdminStatsService.getRevenueStats();
        break;
        
      case 'noshow':
        // 노쇼 통계
        data = await AdminStatsService.getNoShowStats();
        break;
        
      default:
        return NextResponse.json(
          {
            success: false,
            error: 'Invalid stats type'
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
    console.error('Error fetching admin stats:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch admin stats' 
      },
      { status: 500 }
    );
  }
}