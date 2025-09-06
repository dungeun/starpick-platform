import { NextRequest, NextResponse } from 'next/server';
import { CampaignService } from '@/lib/services/campaign.service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse query parameters
    const filters = {
      status: searchParams.get('status') || undefined,
      category: searchParams.get('category') || undefined,
      minBudget: searchParams.get('minBudget') ? parseInt(searchParams.get('minBudget')!) : undefined,
      maxBudget: searchParams.get('maxBudget') ? parseInt(searchParams.get('maxBudget')!) : undefined,
      platforms: searchParams.get('platforms')?.split(',') || undefined,
      search: searchParams.get('search') || undefined,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 10,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0,
      sortBy: searchParams.get('sortBy') || 'created_at',
    };
    
    const result = await CampaignService.getCampaigns(filters);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching campaigns:', error);
    return NextResponse.json(
      { error: 'Failed to fetch campaigns' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    const campaign = await CampaignService.createCampaign(data);
    
    return NextResponse.json(campaign, { status: 201 });
  } catch (error) {
    console.error('Error creating campaign:', error);
    return NextResponse.json(
      { error: 'Failed to create campaign' },
      { status: 500 }
    );
  }
}