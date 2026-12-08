export type ToolCategory =
  | 'text'
  | 'code'
  | 'calc'
  | 'seo'
  | 'image'
  | 'file'
  | 'color'
  | 'date';

export type ToolQAProfile = 'text' | 'structured-data' | 'calculator' | 'seo-generator' | 'image' | 'file' | 'color' | 'date';

export type CategorySlug = ToolCategory | 'vip';

export interface ToolMeta {
  slug: string;
  category: ToolCategory;
  name: { fa: string; en: string };
  description: { fa: string; en: string };
  seoTitle?: { fa: string; en: string };
  keywords: string[];
  popular?: boolean;
  addedAt: string;
  related?: string[];
  /** Tool sends the user's brief to an AI provider for generation. */
  remoteProcessing?: boolean;
  /** Curated for the advanced VIP Lab collection; does not alter its functional category. */
  vip?: boolean;
}

export interface RegisteredToolMeta extends ToolMeta {
  /** Assigned centrally by the registry; callers always receive a QA profile. */
  qaProfile: ToolQAProfile;
}

export interface CategoryMeta {
  slug: CategorySlug;
  fa: string;
  en: string;
  icon: string;
}
