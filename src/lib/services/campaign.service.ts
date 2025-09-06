import { db, campaigns, Campaign, NewCampaign } from '@/db';
import { eq, desc, and, gte, lte, like, inArray, sql } from 'drizzle-orm';

export class CampaignService {
  // Get all campaigns with optional filters
  static async getCampaigns(filters?: {
    status?: string;
    category?: string;
    minBudget?: number;
    maxBudget?: number;
    platforms?: string[];
    search?: string;
    limit?: number;
    offset?: number;
    sortBy?: string;
  }) {
    const conditions = [];
    
    if (filters?.status) {
      conditions.push(eq(campaigns.status, filters.status as any));
    }
    
    if (filters?.category) {
      conditions.push(eq(campaigns.category, filters.category));
    }
    
    if (filters?.minBudget) {
      conditions.push(gte(campaigns.budget, filters.minBudget));
    }
    
    if (filters?.maxBudget) {
      conditions.push(lte(campaigns.budget, filters.maxBudget));
    }
    
    if (filters?.search) {
      conditions.push(
        sql`${campaigns.title} ILIKE ${'%' + filters.search + '%'} OR ${campaigns.brandName} ILIKE ${'%' + filters.search + '%'}`
      );
    }
    
    // Build query
    let query = db.select().from(campaigns);
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    // Apply sorting
    if (filters?.sortBy === 'created_at') {
      query = query.orderBy(desc(campaigns.createdAt)) as any;
    } else if (filters?.sortBy === 'budget') {
      query = query.orderBy(desc(campaigns.budget)) as any;
    } else if (filters?.sortBy === 'deadline') {
      query = query.orderBy(desc(campaigns.deadline)) as any;
    } else {
      query = query.orderBy(desc(campaigns.createdAt)) as any;
    }
    
    // Apply limit and offset
    if (filters?.limit) {
      query = query.limit(filters.limit) as any;
    }
    
    if (filters?.offset) {
      query = query.offset(filters.offset) as any;
    }
    
    const result = await query;
    
    // Get total count
    const totalCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(campaigns)
      .where(conditions.length > 0 ? and(...conditions) : undefined);
    
    const totalCount = Number(totalCountResult[0]?.count || 0);
    
    return {
      campaigns: result,
      totalCount,
      limit: filters?.limit || 10,
      offset: filters?.offset || 0,
    };
  }
  
  // Get campaign by ID
  static async getCampaignById(id: number): Promise<Campaign | null> {
    const result = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, id))
      .limit(1);
    
    return result[0] || null;
  }
  
  // Create new campaign
  static async createCampaign(data: Omit<NewCampaign, 'id' | 'createdAt' | 'updatedAt'>): Promise<Campaign> {
    const result = await db
      .insert(campaigns)
      .values(data)
      .returning();
    
    return result[0];
  }
  
  // Update campaign
  static async updateCampaign(id: number, data: Partial<NewCampaign>): Promise<Campaign | null> {
    const result = await db
      .update(campaigns)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(campaigns.id, id))
      .returning();
    
    return result[0] || null;
  }
  
  // Delete campaign
  static async deleteCampaign(id: number): Promise<boolean> {
    const result = await db
      .delete(campaigns)
      .where(eq(campaigns.id, id));
    
    return true;
  }
  
  // Get featured campaigns
  static async getFeaturedCampaigns(limit: number = 5): Promise<Campaign[]> {
    return await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.status, 'ACTIVE' as any))
      .orderBy(desc(campaigns.viewCount), desc(campaigns.createdAt))
      .limit(limit);
  }
  
  // Increment view count
  static async incrementViewCount(id: number): Promise<void> {
    await db
      .update(campaigns)
      .set({
        viewCount: sql`${campaigns.viewCount} + 1`,
      })
      .where(eq(campaigns.id, id));
  }
  
  // Increment applicant count
  static async incrementApplicantCount(id: number): Promise<void> {
    await db
      .update(campaigns)
      .set({
        applicantCount: sql`${campaigns.applicantCount} + 1`,
      })
      .where(eq(campaigns.id, id));
  }
}