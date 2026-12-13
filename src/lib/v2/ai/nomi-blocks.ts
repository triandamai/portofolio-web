/**
 * Strict allowlist normalizer & URL sanitizer for Nomi Support GenUI blocks.
 * Unknown block types are silently ignored and malformed props are safely coerced.
 */

export interface HeroIntroAction {
  label: string;
  url: string;
  icon?: string;
}

export interface HeroIntroHighlight {
  label: string;
  value: string;
  icon?: string;
  url?: string;
}

export interface FollowUpPromptItem {
  label: string;
  prompt: string;
}

export type NomiCatalogBlock =
  | {
      type: 'HeroIntro';
      props: {
        headline: string;
        eyebrow?: string;
        subtitle: string;
        bio?: string;
        monogram?: string;
        badges: string[];
        actions: HeroIntroAction[];
        highlights: HeroIntroHighlight[];
      };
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
    }
  | {
      type: 'FollowUpPrompts';
      props: { title?: string; items: FollowUpPromptItem[] };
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

const ICON_NAME_RE = /^[a-z0-9_]{1,40}$/;

function sanitizeIcon(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim().toLowerCase();
  return ICON_NAME_RE.test(trimmed) ? trimmed : undefined;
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

/**
 * Extracts a raw array of candidate GenUI block objects from any shape Nomi may return:
 * - `[...]`
 * - `{ blocks: [...] }`
 * - `{ ui: [...] }` / `{ components: [...] }`
 * - `{ type: 'HeroIntro', props: {...} }` (single block)
 * - JSON string encoding any of the above
 */
export function extractRawUiArray(rawUi: unknown): unknown[] {
  if (!rawUi) return [];

  if (typeof rawUi === 'string') {
    const trimmed = rawUi.trim();
    if (!trimmed) return [];
    try {
      return extractRawUiArray(JSON.parse(trimmed));
    } catch {
      return [];
    }
  }

  if (Array.isArray(rawUi)) {
    return rawUi;
  }

  if (typeof rawUi === 'object') {
    const obj = rawUi as Record<string, unknown>;
    if (Array.isArray(obj.blocks)) return obj.blocks;
    if (Array.isArray(obj.ui)) return obj.ui;
    if (Array.isArray(obj.components)) return obj.components;
    if (typeof obj.type === 'string') return [obj];
  }

  return [];
}

/**
 * Scans a JSON string literal starting at `startIdx` (the opening `"`).
 * Returns the parsed string value and the index immediately after the closing `"`,
 * or null if the string is unterminated.
 */
function readJsonString(src: string, startIdx: number): { value: string; end: number } | null {
  if (src[startIdx] !== '"') return null;
  let i = startIdx + 1;
  while (i < src.length) {
    const ch = src[i];
    if (ch === '\\') {
      i += 2;
      continue;
    }
    if (ch === '"') {
      try {
        return { value: JSON.parse(src.slice(startIdx, i + 1)) as string, end: i + 1 };
      } catch {
        return null;
      }
    }
    i++;
  }
  return null;
}

/**
 * Scans a balanced JSON object `{...}` or array `[...]` starting at `startIdx`,
 * respecting string literals. Returns parsed value or null if truncated/invalid.
 */
function readBalancedJsonValue(src: string, startIdx: number): unknown | null {
  const open = src[startIdx];
  if (open !== '{' && open !== '[') return null;
  const close = open === '{' ? '}' : ']';

  let depth = 0;
  let inString = false;
  let i = startIdx;

  while (i < src.length) {
    const ch = src[i];
    if (inString) {
      if (ch === '\\') {
        i += 2;
        continue;
      }
      if (ch === '"') inString = false;
      i++;
      continue;
    }
    if (ch === '"') {
      inString = true;
    } else if (ch === open) {
      depth++;
    } else if (ch === close) {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(src.slice(startIdx, i + 1));
        } catch {
          return null;
        }
      }
    }
    i++;
  }
  return null;
}

/**
 * Recovers complete `"answer"`, `"answered"`, and `"ui"` fields from a truncated JSON
 * object (e.g., when an upstream LLM hits max_tokens while writing `draft_body`).
 */
function extractPartialNomiJson(src: string): {
  answer?: string;
  ui?: unknown;
  answered?: boolean;
} | null {
  if (!src.startsWith('{')) return null;

  const result: { answer?: string; ui?: unknown; answered?: boolean } = {};
  let foundAny = false;

  const answeredMatch = src.match(/"answered"\s*:\s*(true|false)/);
  if (answeredMatch) {
    result.answered = answeredMatch[1] === 'true';
    foundAny = true;
  }

  const answerKey = src.match(/"answer"\s*:\s*"/);
  if (answerKey && answerKey.index !== undefined) {
    const quoteIdx = answerKey.index + answerKey[0].length - 1;
    const parsedStr = readJsonString(src, quoteIdx);
    if (parsedStr) {
      result.answer = parsedStr.value.trim();
      foundAny = true;
    }
  }

  const uiKey = src.match(/"ui"\s*:\s*([{\[])/);
  if (uiKey && uiKey.index !== undefined) {
    const valueIdx = uiKey.index + uiKey[0].length - 1;
    const parsedUi = readBalancedJsonValue(src, valueIdx);
    if (parsedUi !== null) {
      result.ui = parsedUi;
      foundAny = true;
    }
  }

  return foundAny ? result : null;
}

/**
 * Unwraps a Nomi response even if `answer` itself is a JSON string like
 * `{"answered": true, "answer": "...", "ui": {"blocks": [...]}}`
 * (including fenced ```json ... ``` or truncated JSON where `draft_body` was cut off).
 */
export function unwrapNomiPayload(input: {
  answer: unknown;
  ui: unknown;
  answered?: unknown;
}): { answer: string; ui: unknown; answered: boolean } {
  let answer = typeof input.answer === 'string' ? input.answer.trim() : '';
  let ui: unknown = input.ui;
  let answered = Boolean(input.answered);

  if (answer) {
    let candidate = answer;
    const fenceMatch = candidate.match(/^```(?:json)?\s*([\s\S]*?)(?:\s*```)?$/i);
    if (fenceMatch && candidate.startsWith('```')) {
      candidate = fenceMatch[1].trim();
    }

    if (candidate.startsWith('{')) {
      let parsed: Record<string, unknown> | null = null;
      try {
        const obj = JSON.parse(candidate) as unknown;
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
          parsed = obj as Record<string, unknown>;
        }
      } catch {
        // Handle truncated JSON (e.g. cut off mid-draft_body)
        parsed = extractPartialNomiJson(candidate);
      }

      if (parsed && ('answer' in parsed || 'ui' in parsed)) {
        if (typeof parsed.answer === 'string') {
          answer = parsed.answer.trim();
        }
        if (parsed.ui !== undefined && parsed.ui !== null) {
          ui = parsed.ui;
        }
        if (typeof parsed.answered === 'boolean') {
          answered = parsed.answered;
        }
      }
    }
  }

  return { answer, ui, answered };
}

export function normalizeNomiBlocks(rawUi: unknown): NomiCatalogBlock[] {
  const candidates = extractRawUiArray(rawUi);
  if (candidates.length === 0) return [];

  const blocks: NomiCatalogBlock[] = [];

  for (const item of candidates) {
    const obj = asRecord(item);
    const type = asString(obj.type);
    const props = asRecord(obj.props);

    switch (type) {
      case 'HeroIntro': {
        const headline = asString(props.headline);
        const eyebrow = asString(props.eyebrow) || undefined;
        const subtitle = asString(props.subtitle);
        const bio = asString(props.bio) || undefined;
        const rawMonogram = asString(props.monogram);
        const monogram = rawMonogram ? rawMonogram.slice(0, 4).toUpperCase() : undefined;
        const badges = asStringArray(props.badges);

        const rawActions = Array.isArray(props.actions) ? props.actions : [];
        const actions: HeroIntroAction[] = rawActions
          .map((entry) => {
            const a = asRecord(entry);
            const label = asString(a.label);
            const url = sanitizeUrl(a.url ?? a.href);
            if (!label || !url) return null;
            return {
              label,
              url,
              icon: sanitizeIcon(a.icon)
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
          .slice(0, 4);

        const rawHighlights = Array.isArray(props.highlights) ? props.highlights : [];
        const highlights: HeroIntroHighlight[] = rawHighlights
          .map((entry) => {
            const h = asRecord(entry);
            const label = asString(h.label ?? h.key ?? h.k);
            const value = asString(h.value ?? h.text ?? h.v);
            if (!label && !value) return null;
            return {
              label,
              value,
              icon: sanitizeIcon(h.icon),
              url: sanitizeUrl(h.url ?? h.href)
            };
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
          .slice(0, 6);

        if (headline || subtitle || bio) {
          blocks.push({
            type: 'HeroIntro',
            props: { headline, eyebrow, subtitle, bio, monogram, badges, actions, highlights }
          });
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

      case 'FollowUpPrompts':
      case 'FollowUpButtons':
      case 'FollowUp': {
        const rawItems = Array.isArray(props.items)
          ? props.items
          : Array.isArray(props.prompts)
            ? props.prompts
            : Array.isArray(props.suggestions)
              ? props.suggestions
              : [];

        const seen = new Set<string>();
        const items: FollowUpPromptItem[] = [];

        for (const entry of rawItems) {
          let label = '';
          let prompt = '';
          if (typeof entry === 'string') {
            label = entry.trim();
            prompt = label;
          } else {
            const f = asRecord(entry);
            label = asString(f.label ?? f.text ?? f.title ?? f.prompt ?? f.question);
            prompt = asString(f.prompt ?? f.question ?? f.query ?? f.label ?? f.text);
          }

          if (!label || !prompt) continue;
          const dedupeKey = prompt.toLowerCase();
          if (seen.has(dedupeKey)) continue;
          seen.add(dedupeKey);
          items.push({ label: label.slice(0, 120), prompt: prompt.slice(0, 300) });
          if (items.length >= 5) break;
        }

        if (items.length > 0) {
          const title = asString(props.title) || undefined;
          blocks.push({ type: 'FollowUpPrompts', props: { title, items } });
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
    block.type === 'LinkList' ||
    block.type === 'FollowUpPrompts'
  );
}
