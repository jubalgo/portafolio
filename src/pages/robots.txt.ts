import type { APIRoute } from 'astro';
import { indexableBuild } from '../data/seo';

export const GET: APIRoute = ({ site }) => {
  // Permitir rastreo para que los buscadores puedan leer noindex y detectar los 404 históricos.
  const body = 'User-agent: *\nAllow: /\n' +
    (indexableBuild && site ? 'Sitemap: ' + new URL('/sitemap.xml', site).href + '\n' : '');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
