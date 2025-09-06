import { useState, useEffect } from "react";

import { logger } from '../lib/logger/production-logger';
interface CachedCampaign {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  reward: number;
  budget: number;
  platforms: string[];
  hashtags: string[];
  deadline: string;
  maxApplicants: number;
  createdAt: string;
  business: {
    id: string;
    name: string;
    companyName?: string;
  };
  category: string;
  stats: {
    applications: number;
  };
}

interface CampaignCache {
  featured: CachedCampaign[];
  all: CachedCampaign[];
  byCategory: Record<string, CachedCampaign[]>;
  total: number;
  generatedAt: string;
}

export function useCampaignFromCache(campaignId: string) {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const fetchCampaignFromCache = async () => {
      try {
        logger.info("[Cache Hook] Fetching campaign from cache:", campaignId);
        setIsLoading(true);
        setError(null);

        // Fetch from JSON cache
        const response = await fetch("/cache/campaigns.json");
        if (!response.ok) {
          throw new Error(`Failed to fetch cache: ${response.status}`);
        }

        const cache: CampaignCache = await response.json();
        logger.info("[Cache Hook] Cache loaded, total campaigns:", cache.total);

        // Find the campaign in the cache
        const cachedCampaign = cache.all.find((c) => c.id === campaignId);

        if (!cachedCampaign) {
          // Fallback to API if not found in cache
          logger.warn(
            `[Cache Hook] Campaign ${campaignId} not found in cache, falling back to API`,
          );
          const apiResponse = await fetch(`/api/campaigns/${campaignId}`);
          if (!apiResponse.ok) {
            throw new Error(`Campaign not found: ${campaignId}`);
          }
          const apiData = await apiResponse.json();
          setData(apiData);
        } else {
          logger.info(
            "[Cache Hook] Found campaign in cache:",
            cachedCampaign.title,
          );
          // Transform cached data to match API structure
          const transformedData = {
            id: cachedCampaign.id,
            title: cachedCampaign.title,
            description: cachedCampaign.description,
            thumbnailImageUrl: cachedCampaign.thumbnailUrl,
            rewardAmount: cachedCampaign.reward,
            budget: cachedCampaign.budget,
            platform: cachedCampaign.platforms,
            hashtags: cachedCampaign.hashtags,
            endDate: cachedCampaign.deadline,
            maxApplicants: cachedCampaign.maxApplicants,
            createdAt: cachedCampaign.createdAt,
            business: {
              id: cachedCampaign.business.id,
              name: cachedCampaign.business.name,
              businessProfile: {
                companyName: cachedCampaign.business.companyName,
              },
            },
            categories: cachedCampaign.category
              ? [
                  {
                    isPrimary: true,
                    category: {
                      name: cachedCampaign.category,
                    },
                  },
                ]
              : [],
            _count: {
              applications: cachedCampaign.stats.applications,
            },
            // Additional fields that might be needed
            status: "ACTIVE",
            startDate: new Date().toISOString(),
            applicationCount: cachedCampaign.stats.applications,
            // Add default values for fields not in cache
            content: {},
            media: {
              images: [],
            },
            requirements: null,
            provisionDetails: null,
            mission: null,
            keywords: [],
            additionalNotes: null,
          };

          setData(transformedData);
        }
      } catch (err) {
        logger.error("Error fetching campaign from cache:", err);
        setError(err instanceof Error ? err : new Error("Unknown error"));
      } finally {
        setIsLoading(false);
      }
    };

    if (campaignId) {
      fetchCampaignFromCache();
    }
  }, [campaignId]);

  const refetch = async () => {
    if (campaignId) {
      setIsLoading(true);
      try {
        // For refetch, we might want to go directly to API for fresh data
        const apiResponse = await fetch(`/api/campaigns/${campaignId}`);
        if (!apiResponse.ok) {
          throw new Error(`Failed to refetch campaign: ${campaignId}`);
        }
        const apiData = await apiResponse.json();
        setData(apiData);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err : new Error("Refetch failed"));
      } finally {
        setIsLoading(false);
      }
    }
  };

  return { data, isLoading, error, refetch };
}
