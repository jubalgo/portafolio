import type { APIRoute } from 'astro';
import { canonicalPaths, indexableBuild } from '../data/seo';

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('Configurar el origen canónico en Astro.');
  const entries = indexableBuild
    ? canonicalPaths.map(path => '  <url><loc>' + new URL(path, site).href + '</loc></url>').join('\n')
    : '';
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + entries + '\n</urlset>\n',
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
