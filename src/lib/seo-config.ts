import { serviceConfig } from "@/config/service.config";
export interface SeoConfig {
  title: string;
  description: string;
  keywords: string;
  author: string;
  robots: string;
  canonical: string;
}

export interface MetadataConfig {
  favicon: string;
  appleTouchIcon: string;
  ogImage: string;
  ogTitle: string;
  ogDescription: string;
  ogUrl: string;
  ogSiteName: string;
  ogType: string;
  ogLocale: string;
  twitterCard: string;
  twitterSite: string;
  twitterCreator: string;
  twitterImage: string;
  themeColor: string;
  msapplicationTileColor: string;
}

const defaultSeo: SeoConfig = {
  title: serviceConfig.text.title,
  description: serviceConfig.text.description,
  keywords: serviceConfig.text.keywords,
  author: serviceConfig.text.shortTitle,
  robots: "index, follow",
  canonical: `https://${serviceConfig.service.domain}`,
};

const defaultMetadata: MetadataConfig = {
  favicon: "/favicon.svg",
  appleTouchIcon: "/apple-touch-icon.png",
  ogImage: "/og-image.png",
  ogTitle: serviceConfig.text.title,
  ogDescription: serviceConfig.text.description,
  ogUrl: `https://${serviceConfig.service.domain}`,
  ogSiteName: serviceConfig.text.shortTitle,
  ogType: "website",
  ogLocale: "ko_KR",
  twitterCard: "summary_large_image",
  twitterSite: "@starpick_kr",
  twitterCreator: "@starpick_kr",
  twitterImage: "/og-image.png",
  themeColor: "#3B82F6",
  msapplicationTileColor: "#3B82F6",
};

export async function getSeoConfig(): Promise<SeoConfig> {
  // StarPick은 serviceConfig에서 SEO 정보를 가져옵니다
  return defaultSeo;
}

export async function getMetadataConfig(): Promise<MetadataConfig> {
  // StarPick은 serviceConfig에서 메타데이터 정보를 가져옵니다
  return defaultMetadata;
}

export async function getFullSeoConfig() {
  const [seo, metadata] = await Promise.all([
    getSeoConfig(),
    getMetadataConfig(),
  ]);

  return { seo, metadata };
}
