import { listPosts } from '$lib/server/blog';
import { listProjects, listTrails } from '$lib/server/portfolio';

export async function GET() {
  const domain = 'https://trian.space';
  const [published, projects, trails] = await Promise.all([
    listPosts(),
    listProjects(),
    listTrails()
  ]);

  const main: [string, string, string][] = [
    ['/', '1.0', 'daily'],
    ...['/projects', '/blog', '/about', '/outdoors', '/contact', '/system'].map(
      (p) => [p, '0.9', 'weekly'] as [string, string, string]
    ),
    ...projects.map((p) => [`/projects/${p.slug}`, '0.8', 'weekly'] as [string, string, string]),
    ...published.map((p) => [`/blog/${p.slug}`, '0.8', 'weekly'] as [string, string, string]),
    ...trails.map((t) => [`/outdoors/${t.id}`, '0.7', 'monthly'] as [string, string, string])
  ];

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${main
  .map(
    ([path, priority, changefreq]) => `  <url>
    <loc>${domain}${path}</loc>
    <changefreq>${changefreq}</changefreq>
    <priority>${priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`;

  return new Response(sitemap, {
    headers: {
      'Content-Type': 'application/xml',
      'Cache-Control': 'max-age=0, s-maxage=3600'
    }
  });
}
