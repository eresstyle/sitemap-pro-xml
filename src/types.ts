export interface SitemapEntry {
  url: string;
  lastmod?: string;
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority?: number;
}

export interface SitemapConfig {
  baseUrl: string;
  entries: SitemapEntry[];
  defaultPriority: number;
  defaultChangefreq: 'daily' | 'weekly' | 'monthly';
  includeLastMod: boolean;
}
