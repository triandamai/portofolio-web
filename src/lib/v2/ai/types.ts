import type { Post } from '$lib/content/blog';
import type { SkillLevel } from '$lib/content/skills';
import type { NomiCatalogBlock } from './nomi-blocks';

/**
 * Structured Generative UI blocks emitted either by Nomi Support (catalog types)
 * or by the built-in local portfolio simulator.
 */
export type GenerativeBlock =
  | NomiCatalogBlock
  | {
      type: 'profile';
      highlight?: 'bio' | 'now' | 'origin';
    }
  | {
      type: 'stats';
    }
  | {
      type: 'projects';
      title?: string;
      slugs?: string[];
      filter?: 'all' | 'featured' | 'mobile' | 'web';
    }
  | {
      type: 'project-detail';
      slug: string;
    }
  | {
      type: 'experience';
      company?: string;
      limit?: number;
    }
  | {
      type: 'skills';
      category?: string;
      level?: 'all' | SkillLevel;
    }
  | {
      type: 'blog';
      query?: string;
      limit?: number;
    }
  | {
      type: 'outdoors';
      trailId?: string;
    }
  | {
      type: 'contact';
      includeResume?: boolean;
    };

export interface AiResponsePayload {
  thinkingLabel: string;
  text: string;
  blocks: GenerativeBlock[];
  suggestions: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  blocks?: GenerativeBlock[];
  suggestions?: string[];
  status?: 'thinking' | 'done' | 'error';
  thinkingLabel?: string;
  source?: 'nomi' | 'simulated';
  answered?: boolean;
  timestamp: number;
}

export interface AiContextData {
  posts: Post[];
  pathname?: string;
  contactEmail?: string;
}

export const STARTER_PROMPTS: { label: string; prompt: string; icon: string }[] = [
  { label: 'Featured projects', prompt: 'Show me your featured projects', icon: 'deployed_code' },
  { label: 'Career timeline', prompt: 'Walk me through your work experience', icon: 'work_history' },
  { label: 'Tech stack', prompt: 'What technologies do you use daily?', icon: 'code' },
  { label: 'Latest writing', prompt: 'Show your latest blog posts', icon: 'edit_note' },
  { label: 'About me', prompt: 'Tell me about yourself', icon: 'person' },
  { label: 'Contact & résumé', prompt: 'How can I contact or hire you?', icon: 'mail' }
];
