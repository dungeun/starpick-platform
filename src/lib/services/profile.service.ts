import { db } from '@/db';
import { 
  agencyProfiles, 
  entertainerProfiles, 
  profileMedia,
  profilePortfolios,
  agencyEntertainers,
  eventRatings,
  users
} from '@/db/schema';
import { eq, desc, sql, and, or, isNotNull } from 'drizzle-orm';

export interface ProfileFeedItem {
  id: number;
  type: 'AGENCY' | 'ENTERTAINER';
  name: string;
  profileImage?: string;
  description?: string;
  category?: string;
  rating: number;
  totalRatings?: number;
  completedEvents?: number;
  media?: Array<{
    id: number;
    mediaType: string;
    mediaUrl: string;
    thumbnailUrl?: string;
    caption?: string;
    hashtags?: string[];
  }>;
  portfolios?: Array<{
    id: number;
    title: string;
    coverImage?: string;
    eventDate?: string;
  }>;
}

export interface ProfileDetail extends ProfileFeedItem {
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  pricePerEvent?: number;
  instagram?: string;
  instagramFollowers?: number;
  youtube?: string;
  youtubeSubscribers?: number;
  tiktok?: string;
  tiktokFollowers?: number;
  entertainers?: Array<{
    id: number;
    name: string;
    category: string;
    profileImage?: string;
  }>;
}

export class ProfileService {
  // 프로필 피드 가져오기 (인스타그램 스타일)
  static async getProfileFeed(params?: {
    type?: 'AGENCY' | 'ENTERTAINER' | 'ALL';
    category?: string;
    limit?: number;
    offset?: number;
  }) {
    const limit = params?.limit || 20;
    const offset = params?.offset || 0;
    const profileType = params?.type || 'ALL';

    const profiles: ProfileFeedItem[] = [];

    try {
      // 기획사 프로필 조회
      if (profileType === 'AGENCY' || profileType === 'ALL') {
        const agencies = await db
          .select({
            id: agencyProfiles.id,
            userId: agencyProfiles.userId,
            companyName: agencyProfiles.companyName,
            description: agencyProfiles.description,
            logoUrl: agencyProfiles.logoUrl,
            rating: agencyProfiles.rating,
            completedProjects: agencyProfiles.completedProjects,
            totalArtists: agencyProfiles.totalArtists
          })
          .from(agencyProfiles)
          .where(eq(agencyProfiles.isActive, true))
          .orderBy(desc(agencyProfiles.rating))
          .limit(profileType === 'ALL' ? limit / 2 : limit)
          .offset(profileType === 'ALL' ? offset / 2 : offset);

        for (const agency of agencies) {
          // 미디어 조회
          const media = await db
            .select()
            .from(profileMedia)
            .where(eq(profileMedia.agencyId, agency.id))
            .orderBy(desc(profileMedia.displayOrder), desc(profileMedia.createdAt))
            .limit(6);

          // 포트폴리오 조회
          const portfolios = await db
            .select()
            .from(profilePortfolios)
            .where(eq(profilePortfolios.agencyId, agency.id))
            .orderBy(desc(profilePortfolios.createdAt))
            .limit(3);

          // 평점 통계 조회
          const ratingStats = await db
            .select({
              totalRatings: sql<number>`count(*)::integer`,
              avgRating: sql<number>`avg(rating)`
            })
            .from(eventRatings)
            .where(eq(eventRatings.ratedUserId, agency.userId));

          profiles.push({
            id: agency.id,
            type: 'AGENCY',
            name: agency.companyName,
            profileImage: agency.logoUrl || undefined,
            description: agency.description || undefined,
            rating: agency.rating || 0,
            totalRatings: ratingStats[0]?.totalRatings || 0,
            completedEvents: agency.completedProjects || 0,
            media: media.map(m => ({
              id: m.id,
              mediaType: m.mediaType,
              mediaUrl: m.mediaUrl,
              thumbnailUrl: m.thumbnailUrl || undefined,
              caption: m.caption || undefined,
              hashtags: m.hashtags || undefined
            })),
            portfolios: portfolios.map(p => ({
              id: p.id,
              title: p.title,
              coverImage: p.coverImage || undefined,
              eventDate: p.eventDate?.toString()
            }))
          });
        }
      }

      // 아티스트 프로필 조회
      if (profileType === 'ENTERTAINER' || profileType === 'ALL') {
        const entertainers = await db
          .select({
            id: entertainerProfiles.id,
            userId: entertainerProfiles.userId,
            category: entertainerProfiles.category,
            description: entertainerProfiles.description,
            profileImage: entertainerProfiles.profileImage,
            rating: entertainerProfiles.rating,
            completedEvents: entertainerProfiles.completedEvents,
            userName: users.name
          })
          .from(entertainerProfiles)
          .innerJoin(users, eq(entertainerProfiles.userId, users.id))
          .where(
            and(
              eq(entertainerProfiles.isActive, true),
              params?.category ? eq(entertainerProfiles.category, params.category as any) : sql`true`
            )
          )
          .orderBy(desc(entertainerProfiles.rating))
          .limit(profileType === 'ALL' ? limit / 2 : limit)
          .offset(profileType === 'ALL' ? offset / 2 : offset);

        for (const entertainer of entertainers) {
          // 미디어 조회
          const media = await db
            .select()
            .from(profileMedia)
            .where(eq(profileMedia.entertainerId, entertainer.id))
            .orderBy(desc(profileMedia.displayOrder), desc(profileMedia.createdAt))
            .limit(6);

          // 포트폴리오 조회
          const portfolios = await db
            .select()
            .from(profilePortfolios)
            .where(eq(profilePortfolios.entertainerId, entertainer.id))
            .orderBy(desc(profilePortfolios.createdAt))
            .limit(3);

          // 평점 통계 조회
          const ratingStats = await db
            .select({
              totalRatings: sql<number>`count(*)::integer`,
              avgRating: sql<number>`avg(rating)`
            })
            .from(eventRatings)
            .where(eq(eventRatings.ratedUserId, entertainer.userId));

          profiles.push({
            id: entertainer.id,
            type: 'ENTERTAINER',
            name: entertainer.userName || 'Unknown',
            profileImage: entertainer.profileImage || undefined,
            description: entertainer.description || undefined,
            category: entertainer.category,
            rating: entertainer.rating || 0,
            totalRatings: ratingStats[0]?.totalRatings || 0,
            completedEvents: entertainer.completedEvents || 0,
            media: media.map(m => ({
              id: m.id,
              mediaType: m.mediaType,
              mediaUrl: m.mediaUrl,
              thumbnailUrl: m.thumbnailUrl || undefined,
              caption: m.caption || undefined,
              hashtags: m.hashtags || undefined
            })),
            portfolios: portfolios.map(p => ({
              id: p.id,
              title: p.title,
              coverImage: p.coverImage || undefined,
              eventDate: p.eventDate?.toString()
            }))
          });
        }
      }

      // 혼합 정렬 (평점 기준)
      if (profileType === 'ALL') {
        profiles.sort((a, b) => b.rating - a.rating);
      }

      return {
        profiles,
        total: profiles.length,
        limit,
        offset
      };
    } catch (error) {
      console.error('Error fetching profile feed:', error);
      throw error;
    }
  }

  // 프로필 상세 조회
  static async getProfileDetail(profileId: number, type: 'AGENCY' | 'ENTERTAINER'): Promise<ProfileDetail | null> {
    try {
      if (type === 'AGENCY') {
        const agency = await db
          .select()
          .from(agencyProfiles)
          .where(eq(agencyProfiles.id, profileId))
          .limit(1);

        if (!agency[0]) return null;

        // 소속 아티스트 조회
        const artistRelations = await db
          .select({
            entertainerId: agencyEntertainers.entertainerId,
            category: entertainerProfiles.category,
            profileImage: entertainerProfiles.profileImage,
            userName: users.name
          })
          .from(agencyEntertainers)
          .innerJoin(entertainerProfiles, eq(agencyEntertainers.entertainerId, entertainerProfiles.id))
          .innerJoin(users, eq(entertainerProfiles.userId, users.id))
          .where(
            and(
              eq(agencyEntertainers.agencyId, profileId),
              eq(agencyEntertainers.isActive, true)
            )
          );

        // 미디어와 포트폴리오
        const media = await db
          .select()
          .from(profileMedia)
          .where(eq(profileMedia.agencyId, profileId))
          .orderBy(desc(profileMedia.displayOrder));

        const portfolios = await db
          .select()
          .from(profilePortfolios)
          .where(eq(profilePortfolios.agencyId, profileId))
          .orderBy(desc(profilePortfolios.createdAt));

        return {
          id: agency[0].id,
          type: 'AGENCY',
          name: agency[0].companyName,
          profileImage: agency[0].logoUrl || undefined,
          description: agency[0].description || undefined,
          rating: agency[0].rating || 0,
          completedEvents: agency[0].completedProjects || 0,
          contactName: agency[0].contactName || undefined,
          contactEmail: agency[0].contactEmail || undefined,
          contactPhone: agency[0].contactPhone || undefined,
          entertainers: artistRelations.map(a => ({
            id: a.entertainerId,
            name: a.userName || 'Unknown',
            category: a.category,
            profileImage: a.profileImage || undefined
          })),
          media: media.map(m => ({
            id: m.id,
            mediaType: m.mediaType,
            mediaUrl: m.mediaUrl,
            thumbnailUrl: m.thumbnailUrl || undefined,
            caption: m.caption || undefined,
            hashtags: m.hashtags || undefined
          })),
          portfolios: portfolios.map(p => ({
            id: p.id,
            title: p.title,
            coverImage: p.coverImage || undefined,
            eventDate: p.eventDate?.toString()
          }))
        };
      } else {
        const entertainer = await db
          .select({
            id: entertainerProfiles.id,
            userId: entertainerProfiles.userId,
            category: entertainerProfiles.category,
            description: entertainerProfiles.description,
            profileImage: entertainerProfiles.profileImage,
            pricePerEvent: entertainerProfiles.pricePerEvent,
            instagram: entertainerProfiles.instagram,
            instagramFollowers: entertainerProfiles.instagramFollowers,
            youtube: entertainerProfiles.youtube,
            youtubeSubscribers: entertainerProfiles.youtubeSubscribers,
            tiktok: entertainerProfiles.tiktok,
            tiktokFollowers: entertainerProfiles.tiktokFollowers,
            rating: entertainerProfiles.rating,
            completedEvents: entertainerProfiles.completedEvents,
            userName: users.name,
            userEmail: users.email
          })
          .from(entertainerProfiles)
          .innerJoin(users, eq(entertainerProfiles.userId, users.id))
          .where(eq(entertainerProfiles.id, profileId))
          .limit(1);

        if (!entertainer[0]) return null;

        // 미디어와 포트폴리오
        const media = await db
          .select()
          .from(profileMedia)
          .where(eq(profileMedia.entertainerId, profileId))
          .orderBy(desc(profileMedia.displayOrder));

        const portfolios = await db
          .select()
          .from(profilePortfolios)
          .where(eq(profilePortfolios.entertainerId, profileId))
          .orderBy(desc(profilePortfolios.createdAt));

        return {
          id: entertainer[0].id,
          type: 'ENTERTAINER',
          name: entertainer[0].userName || 'Unknown',
          profileImage: entertainer[0].profileImage || undefined,
          description: entertainer[0].description || undefined,
          category: entertainer[0].category,
          rating: entertainer[0].rating || 0,
          completedEvents: entertainer[0].completedEvents || 0,
          contactEmail: entertainer[0].userEmail || undefined,
          pricePerEvent: entertainer[0].pricePerEvent || undefined,
          instagram: entertainer[0].instagram || undefined,
          instagramFollowers: entertainer[0].instagramFollowers || undefined,
          youtube: entertainer[0].youtube || undefined,
          youtubeSubscribers: entertainer[0].youtubeSubscribers || undefined,
          tiktok: entertainer[0].tiktok || undefined,
          tiktokFollowers: entertainer[0].tiktokFollowers || undefined,
          media: media.map(m => ({
            id: m.id,
            mediaType: m.mediaType,
            mediaUrl: m.mediaUrl,
            thumbnailUrl: m.thumbnailUrl || undefined,
            caption: m.caption || undefined,
            hashtags: m.hashtags || undefined
          })),
          portfolios: portfolios.map(p => ({
            id: p.id,
            title: p.title,
            coverImage: p.coverImage || undefined,
            eventDate: p.eventDate?.toString()
          }))
        };
      }
    } catch (error) {
      console.error('Error fetching profile detail:', error);
      throw error;
    }
  }
}