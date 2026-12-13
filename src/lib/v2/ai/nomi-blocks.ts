/**
 * Strict allowlist normalizer & URL sanitizer for Nomi Support GenUI blocks.
 * Unknown block types are silently ignored and malformed props are safely coerced.
 */

export type NomiCatalogBlock =
  | {
      type: 'HeroIntro';
      props: { headline: string; subtitle: string; badges: string[] };
    }
  | {
      type: 'ProjectCard';
      props: {
        title: string;
        summary: string;
        tags: string[];
        liveUrl?: string;
        repoUrl?: string;
      };
    }
  | {
      type: 'ProjectGrid';
      props: {
        items: Array<{
          title: string;
          summary: string;
          tags: string[];
          liveUrl?: string;
          repoUrl?: string;
        }>;
      };
    }
  | {
      type: 'Timeline';
      props: {
        items: Array<{
          period: string;
          role: string;
          company: string;
          highlights: string[];
        }>;
      };
    }
  | {
      type: 'SkillGroup';
      props: { category: string; skills: string[] };
    }
  | {
      type: 'ContactCTA';
      props: { title: string; description: string; email?: string; bookingUrl?: string };
    }
  | {
      type: 'LinkList';
      props: { items: Array<{ label: string; url: string; description?: string }> };
    };

/**
 * Only allows https://, http://, mailto:, or single-slash relative URLs.
 * Rejects javascript:, data:, vbscript:, and protocol-relative // URLs.
 */
export function sanitizeUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:' || parsed.protocol === 'mailto:') {
      return trimmed;
    }
  } catch {
    return undefined;
  }

  return undefined;
}

export function isExternalUrl(url: string): boolean {
  return url.startsWith('http://') || url.startsWith('https://');
}

function asString(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v.trim() : fallback;
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.filter((x): x is string => typeof x === 'string' && x.trim().length > 0).map((x) => x.trim());
}

function asRecord(v: unknown): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export function normalizeNomiBlocks(rawUi: unknown): NomiCatalogBlock[] {
  if (!Array.isArray(rawUi)) return [];

  const blocks: NomiCatalogBlock[] = [];

  for (const item of rawUi) {
    const obj = asRecord(item);
    const type = asString(obj.type);
    const props = asRecord(obj.props);

    switch (type) {
      case 'HeroIntro': {
        const headline = asString(props.headline);
        const subtitle = asString(props.subtitle);
        const badges = asStringArray(props.badges);
        if (headline || subtitle) {
          blocks.push({ type: 'HeroIntro', props: { headline, subtitle, badges } });
        }
        break;
      }

      case 'ProjectCard': {
        const title = asString(props.title);
        const summary = asString(props.summary);
        const tags = asStringArray(props.tags);
        const liveUrl = sanitizeUrl(props.liveUrl ?? props.url);
        const repoUrl = sanitizeUrl(props.repoUrl);
        if (title) {
          blocks.push({ type: 'ProjectCard', props: { title, summary, tags, liveUrl, repoUrl } });
        }
        break;
      }

      case 'ProjectGrid': {
        const rawItems = Array.isArray(props.items) ? props.items : [];
        const items = rawItems
          .map((entry) => {
            const p = asRecord(entry);
            const title = asString(p.title);
            if (!title) return null;
            return {
              title,
              summary: asString(p.summary),
              tags: asStringArray(p.tags),
              liveUrl: sanitizeUrl(p.liveUrl ?? p.url),
              repoUrl: sanitizeUrl(p.repoUrl)
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        if (items.length > 0) {
          blocks.push({ type: 'ProjectGrid', props: { items } });
        }
        break;
      }

      case 'Timeline': {
        const rawItems = Array.isArray(props.items) ? props.items : [];
        const items = rawItems
          .map((entry) => {
            const t = asRecord(entry);
            const role = asString(t.role);
            const company = asString(t.company);
            if (!role && !company) return null;
            return {
              period: asString(t.period),
              role,
              company,
              highlights: asStringArray(t.highlights)
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        if (items.length > 0) {
          blocks.push({ type: 'Timeline', props: { items } });
        }
        break;
      }

      case 'SkillGroup': {
        const category = asString(props.category);
        const skills = asStringArray(props.skills);
        if (category && skills.length > 0) {
          blocks.push({ type: 'SkillGroup', props: { category, skills } });
        }
        break;
      }

      case 'ContactCTA': {
        const title = asString(props.title, 'Get in touch');
        const description = asString(props.description);
        const email = asString(props.email) || undefined;
        const bookingUrl = sanitizeUrl(props.bookingUrl);
        blocks.push({ type: 'ContactCTA', props: { title, description, email, bookingUrl } });
        break;
      }

      case 'LinkList': {
        const rawItems = Array.isArray(props.items) ? props.items : [];
        const items = rawItems
          .map((entry) => {
            const l = asRecord(entry);
            const label = asString(l.label);
            const url = sanitizeUrl(l.url);
            if (!label || !url) return null;
            return {
              label,
              url,
              description: asString(l.description) || undefined
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null);

        if (items.length > 0) {
          blocks.push({ type: 'LinkList', props: { items } });
        }
        break;
      }

      default:
        // Strict allowlist: silently ignore unknown types
        break;
    }
  }

  return blocks;
}

export function isNomiCatalogBlock(block: { type: string }): block is NomiCatalogBlock {
  return (
    block.type === 'HeroIntro' ||
    block.type === 'ProjectCard' ||
    block.type === 'ProjectGrid' ||
    block.type === 'Timeline' ||
    block.type === 'SkillGroup' ||
    block.type === 'ContactCTA' ||
    block.type === 'LinkList'
  );
}
