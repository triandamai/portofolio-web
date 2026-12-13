import type { ProjectMeta } from './index';
import type { Trail } from './outdoors';
import type { SkillGroup } from './skills';
import type { SchemeId } from '$lib/v2/stores/appearance.svelte';

export type DefaultThemeMode = 'light' | 'dark' | 'system';
export type ThumbnailType = 'image' | 'live_url' | 'none';

export interface LanguageItem {
  name: string;
  note: string;
}

export interface SiteSettings {
  defaultTheme: DefaultThemeMode;
  defaultScheme: SchemeId;
  contactEmail: string;
  githubUrl: string;
  linkedinUrl: string;
  languages: LanguageItem[];
  skillGroups: SkillGroup[];
  seoTitle: string;
  seoDescription: string;
  seoOgImage: string;
  aiSystemPrompt: string;
}

export interface ManagedProject extends ProjectMeta {
  content: string;
  thumbnailType: ThumbnailType;
  thumbnailUrl: string;
  sortOrder: number;
}

export interface ManagedTrail extends Trail {
  sortOrder: number;
}

export interface ManagedExperience {
  id: string;
  company: string;
  role: string;
  period: string;
  location: string;
  highlights: string[];
  sortOrder: number;
}
