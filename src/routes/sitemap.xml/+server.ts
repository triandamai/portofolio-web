import { listPosts } from '$lib/server/blog';
import { listProjects, listTrails } from '$lib/server/portfolio';

function normalizeLastmod(raw: string | undefined, fallback: string): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const ym = trimmed.match(/^(\d{4})-(\d{2})$/);
  if (ym) return `${ym[1]}-${ym[2]}-01`;
  const y = trimmed.match(/\d{4}/);
  return y ? `${y[0]}-01-01` : fallback;
}

export async function GET() {
  const domain = 'https://trian.space';
  const [published, projects, trails] = await Promise.all([
    listPosts({ fallbackToDefaults: true }),
    listProjects({ fallbackToDefaults: true }),
    listTrails({ fallbackToDefaults: true })
  ]);

  const latestPostDate = normalizeLastmod(published[0]?.date, '2026-01-01');

  const entries: { path: string; lastmod: string; priority: string; changefreq: string }[] = [
    { path: '/', lastmod: latestPostDate, priority: '1.0', changefreq: 'daily' },
    ...['/projects', '/blog', '/about', '/outdoors', '/contact', '/system'].map((path) => ({
      path,
      lastmod: latestPostDate,
      priority: '0.9',
      changefreq: 'weekly'
    })),
    ...projects.map((p) => ({
      path: `/projects/${p.slug}`,
      lastmod: `${p.year}-01-01`,
      priority: '0.8',
      changefreq: 'weekly'
    })),
    ...published.map((p) => ({
      path: `/blog/${p.slug}`,
      lastmod: normalizeLastmod(p.date, latestPostDate),
      priority: '0.8',
      changefreq: 'weekly'
    })),
    ...trails.map((t) => ({
      path: `/outdoors/${t.id}`,
      lastmod: normalizeLastmod(t.date, '2025-01-01'),
      priority: '0.7',
      changefreq: 'monthly'
    }))
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries
  .map(
    ({ path, lastmod, priority, changefreq }) => `  <url>
    <loc>${domain}${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400'
    }
  });
}
