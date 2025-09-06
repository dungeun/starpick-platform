import { logger } from '../../lib/logger/production-logger';
/**
 * Campaign Service with Event-Driven Pattern
 * 이벤트 기반 캠페인 서비스 구현
 */

import { database } from "@/lib/db/index-new";
import { eventBus, EventTypes } from "@/lib/events/EventBus";
import { Campaign, CampaignStatus } from "@/types/database.types";
export interface CreateCampaignDTO {
  title: string;
  description: string;
  type: string;
  budget: number;
  startDate: Date;
  endDate: Date;
  userId: string;
  requirements?: unknown;
}

export interface UpdateCampaignDTO {
  title?: string;
  description?: string;
  budget?: number;
  startDate?: Date;
  endDate?: Date;
  requirements?: unknown;
}

export class CampaignService {
  private static instance: CampaignService;

  private constructor() {
    this.setupEventHandlers();
  }

  public static getInstance(): CampaignService {
    if (!CampaignService.instance) {
      CampaignService.instance = new CampaignService();
    }
    return CampaignService.instance;
  }

  // 이벤트 핸들러 설정
  private setupEventHandlers() {
    // 캠페인 활성화 시 처리
    eventBus.subscribe(EventTypes.CAMPAIGN_ACTIVATED, async (event) => {
      logger.info('Campaign activation event received', {
        action: 'campaign_activation',
        metadata: { campaignId: event.payload.campaignId }
      });

      // 병렬 처리
      await Promise.all([
        this.notifyInfluencers(event.payload.campaignId),
        this.updateSearchIndex(event.payload.campaignId),
        this.invalidateCache(event.payload.campaignId),
        this.trackAnalytics(event.payload),
      ]);
    });

    // 캠페인 완료 시 처리
    eventBus.subscribe(EventTypes.CAMPAIGN_COMPLETED, async (event) => {
      logger.info('Campaign completion event received', {
        action: 'campaign_completion',
        metadata: { campaignId: event.payload.campaignId }
      });

      await Promise.all([
        this.generateReport(event.payload.campaignId),
        this.processSettlements(event.payload.campaignId),
        this.sendCompletionNotifications(event.payload.campaignId),
      ]);
    });
  }

  // 캠페인 생성 (Command)
  async createCampaign(data: CreateCampaignDTO): Promise<Campaign> {
    // 트랜잭션으로 캠페인 생성
    const campaign = await database.$transaction(async (tx) => {
      const newCampaign = await tx.create('campaigns', {
        title: data.title,
        description: data.description,
        budget: data.budget,
        startDate: data.startDate,
        endDate: data.endDate,
        status: CampaignStatus.DRAFT,
        businessId: data.userId, // businessId로 수정
        requirements: data.requirements,
      });

      return newCampaign;
    });

    // 이벤트 발행
    await eventBus.publish(
      EventTypes.CAMPAIGN_CREATED,
      {
        campaignId: campaign.id,
        userId: data.userId,
        title: campaign.title,
        type: campaign.type,
        budget: campaign.budget,
      },
      {
        userId: data.userId,
      },
    );

    return campaign;
  }

  // 캠페인 업데이트 (Command)
  async updateCampaign(
    id: string,
    data: UpdateCampaignDTO,
    userId: string,
  ): Promise<Campaign> {
    const oldCampaign = await database.campaign.findUnique({ where: { id } });

    if (!oldCampaign) {
      throw new Error("Campaign not found");
    }

    const updatedCampaign = await database.campaign.update({
      where: { id },
      data: {
        ...data,
        updatedAt: new Date(),
      },
    });

    // 변경사항 추적
    const changes = this.detectChanges(oldCampaign, updatedCampaign);

    // 이벤트 발행
    await eventBus.publish(
      EventTypes.CAMPAIGN_UPDATED,
      {
        campaignId: id,
        changes,
        oldValues: oldCampaign,
        newValues: updatedCampaign,
      },
      {
        userId,
      },
    );

    return updatedCampaign;
  }

  // 캠페인 활성화 (Command)
  async activateCampaign(id: string, userId: string): Promise<void> {
    const timer = logger.measure('campaign_activation', { userId, metadata: { campaignId: id } });
    
    try {
      const campaign = await database.campaign.findUnique({ where: { id } });

      if (!campaign) {
        throw new Error("Campaign not found");
      }

      if (campaign.status !== CampaignStatus.PENDING_REVIEW) {
        throw new Error("Campaign must be in PENDING_REVIEW status to activate");
      }

      // 상태 업데이트
      await database.campaign.update({
        where: { id },
        data: {
          status: CampaignStatus.ACTIVE,
          updatedAt: new Date(),
        },
      });

      // 이벤트 발행 (여러 시스템이 반응할 수 있음)
      await eventBus.publish(
        EventTypes.CAMPAIGN_ACTIVATED,
        {
          campaignId: id,
          userId: campaign.userId,
          title: campaign.title,
          budget: campaign.budget,
          startDate: campaign.startDate,
          endDate: campaign.endDate,
        },
        {
          userId,
        },
      );
      
      timer.end();
      logger.info('Campaign activated successfully', {
        userId,
        metadata: { campaignId: id }
      });
    } catch (error) {
      timer.end();
      logger.error('Campaign activation failed', error as Error, {
        userId,
        metadata: { campaignId: id },
        action: 'activate_campaign'
      });
      throw error;
    }
  }

  // 캠페인 완료 (Command)
  async completeCampaign(id: string, userId: string): Promise<void> {
    const timer = logger.measure('campaign_completion', { userId, metadata: { campaignId: id } });
    
    try {
      const campaign = await database.campaign.findUnique({
        where: { id }
      });

      if (!campaign) {
        throw new Error("Campaign not found");
      }

      // 신청 목록 조회
      const applications = await database.campaignApplication.findMany({
        where: { campaignId: id }
      });

      // 트랜잭션으로 완료 처리
      await database.$transaction(async (tx) => {
        await tx.update('campaigns', { id }, {
          status: CampaignStatus.COMPLETED,
          updatedAt: new Date(),
        });

        // 관련 신청 상태 업데이트
        for (const app of applications) {
          if (app.status === "APPROVED") {
            await tx.update('campaign_applications', { id: app.id }, {
              updatedAt: new Date()
            });
          }
        }
      });

      // 이벤트 발행
      await eventBus.publish(
        EventTypes.CAMPAIGN_COMPLETED,
        {
          campaignId: id,
          completedApplications: applications.filter(
            (a: unknown) => a.status === "APPROVED",
          ).length,
          totalBudget: campaign.budget,
        },
        {
          userId,
        },
      );
      
      timer.end();
      logger.info('Campaign completed successfully', {
        userId,
        metadata: { campaignId: id, completedApplications: applications.filter(a => a.status === "APPROVED").length }
      });
    } catch (error) {
      timer.end();
      logger.error('Campaign completion failed', error as Error, {
        userId,
        metadata: { campaignId: id },
        action: 'complete_campaign'
      });
      throw new Error(`Failed to complete campaign: ${(error as Error).message}`);
    }
  }

  // 캠페인 취소 (Command)
  async cancelCampaign(
    id: string,
    reason: string,
    userId: string,
  ): Promise<void> {
    await database.campaign.update({
      where: { id },
      data: {
        status: CampaignStatus.CANCELLED,
        updatedAt: new Date(),
      },
    });

    await eventBus.publish(
      EventTypes.CAMPAIGN_CANCELLED,
      {
        campaignId: id,
        reason,
      },
      {
        userId,
      },
    );
  }

  // === Query Methods (읽기 전용) ===

  // 캠페인 조회 (Query)
  async getCampaign(id: string): Promise<Campaign | null> {
    return database.campaign.findUnique({
      where: { id },
      select: [
        'id', 'title', 'description', 'status', 'budget',
        'startDate', 'endDate', 'businessId', 'requirements',
        'createdAt', 'updatedAt'
      ]
    });
  }

  // 캠페인 목록 조회 (Query)
  async listCampaigns(filters: unknown = {}, pagination: unknown = {}) {
    const { page = 1, limit = 20 } = pagination;
    const skip = (page - 1) * limit;

    const [campaigns, total] = await Promise.all([
      database.campaign.findMany({
        where: filters,
        offset: skip,
        limit: limit,
        orderBy: { createdAt: "desc" },
        select: [
          'id', 'title', 'description', 'status', 'budget',
          'businessId', 'createdAt', 'updatedAt'
        ]
      }),
      database.campaign.count({ where: filters }),
    ]);

    return {
      campaigns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // === Private Helper Methods ===

  private detectChanges(oldObj: unknown, newObj: unknown): Record<string, unknown> {
    const changes: Record<string, unknown> = {};

    for (const key in newObj) {
      if (oldObj[key] !== newObj[key]) {
        changes[key] = {
          from: oldObj[key],
          to: newObj[key],
        };
      }
    }

    return changes;
  }

  private async notifyInfluencers(campaignId: string): Promise<void> {
    logger.debug('Notifying influencers', {
      action: 'notify_influencers',
      metadata: { campaignId }
    });
    // TODO: Implement actual notification logic
  }

  private async updateSearchIndex(campaignId: string): Promise<void> {
    logger.debug('Updating search index', {
      action: 'update_search_index',
      metadata: { campaignId }
    });
    // TODO: Implement search index update logic
  }

  private async invalidateCache(campaignId: string): Promise<void> {
    logger.debug('Invalidating cache', {
      action: 'cache_invalidation',
      metadata: { campaignId }
    });
    // TODO: Implement cache invalidation logic
  }

  private async trackAnalytics(data: unknown): Promise<void> {
    logger.debug('Tracking analytics', {
      action: 'track_analytics',
      metadata: data
    });
    // TODO: Implement analytics tracking logic
  }

  private async generateReport(campaignId: string): Promise<void> {
    logger.debug('Generating campaign report', {
      action: 'generate_report',
      metadata: { campaignId }
    });
    // TODO: Implement report generation logic
  }

  private async processSettlements(campaignId: string): Promise<void> {
    logger.debug('Processing settlements', {
      action: 'process_settlements',
      metadata: { campaignId }
    });
    // TODO: Implement settlement processing logic
  }

  private async sendCompletionNotifications(campaignId: string): Promise<void> {
    logger.debug('Sending completion notifications', {
      action: 'send_notifications',
      metadata: { campaignId }
    });
    // TODO: Implement completion notification logic
  }

  // 이벤트 소싱을 통한 상태 복구
  async rebuildFromEvents(campaignId: string): Promise<unknown> {
    // 이벤트 히스토리를 데이터베이스에서 조회
    const events = await eventBus.getEventHistory ? 
      await eventBus.getEventHistory(campaignId) : [];

    let state: unknown = {};

    for (const event of events) {
      switch (event.eventType) {
        case EventTypes.CAMPAIGN_CREATED:
          state = event.payload;
          break;
        case EventTypes.CAMPAIGN_UPDATED:
          state = { ...state, ...event.payload.newValues };
          break;
        case EventTypes.CAMPAIGN_ACTIVATED:
          state.status = "ACTIVE";
          state.activatedAt = event.metadata.timestamp;
          break;
        case EventTypes.CAMPAIGN_COMPLETED:
          state.status = "COMPLETED";
          state.completedAt = event.metadata.timestamp;
          break;
        case EventTypes.CAMPAIGN_CANCELLED:
          state.status = "CANCELLED";
          state.cancelledAt = event.metadata.timestamp;
          state.cancelReason = event.payload.reason;
          break;
      }
    }

    return state;
  }
}

// 싱글톤 인스턴스 export
export const campaignService = CampaignService.getInstance();
