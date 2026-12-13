import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { clearAnalytics, getAnalyticsSummary, type AnalyticsRange } from '$lib/server/analytics';
import { listPosts } from '$lib/server/blog';

const VALID_RANGES = new Set<AnalyticsRange>(['7d', '30d', '90d', 'all']);

export const load: PageServerLoad = async ({ url }) => {
  const rawRange = url.searchParams.get('range') as AnalyticsRange | null;
  const range: AnalyticsRange = rawRange && VALID_RANGES.has(rawRange) ? rawRange : '30d';

  const [summary, posts] = await Promise.all([
    getAnalyticsSummary(range),
    listPosts({ includeDrafts: true })
  ]);
  const postsBySlug = new Map(posts.map((p) => [p.slug, p]));

  const topPosts = summary.topPosts.map((tp) => {
    const meta = postsBySlug.get(tp.slug);
    return {
      slug: tp.slug,
      title: meta?.title ?? tp.slug,
      published: meta?.published ?? false,
      views: tp.views,
      visitors: tp.visitors
    };
  });

  return {
    summary,
    topPosts,
    blogStats: {
      total: posts.length,
      published: posts.filter((p) => p.published).length,
      drafts: posts.filter((p) => !p.published).length
    }
  };
};

export const actions: Actions = {
  clear: async ({ locals }) => {
    if (!locals.isAdmin) return fail(401, { error: 'Unauthorized' });
    await clearAnalytics();
    return { cleared: true };
  }
};
