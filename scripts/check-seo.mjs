import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

const dist = resolve('dist');
const production = process.argv.includes('--release');
const origin = 'https://juniorbalcazarbc.com';
const routes = ['/', '/about/', '/projects/'];
const read = file => readFileSync(join(dist, file), 'utf8');
const pages = routes.map(route => read(route.slice(1) + 'index.html'));

for (const [i, html] of pages.entries()) {
  const canonical = origin + routes[i];
  assert.ok(html.includes('<link rel="canonical" href="' + canonical + '">'));
  assert.ok(html.includes('<meta property="og:url" content="' + canonical + '">'));
  assert.ok(html.includes('<meta name="robots" content="' + (production ? 'index, follow' : 'noindex, nofollow') + '">'));
  assert.match(html, /<meta name="description" content="[^"]+"/);
  const image = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(image && image.startsWith(origin + '/'));
  assert.ok(existsSync(join(dist, new URL(image).pathname)));
  assert.doesNotMatch(html, /mailto:|\.pdf["']|serviceWorker\.register\(|rel="manifest"/i);
}
const data = JSON.parse(pages[0].match(/<script type="application\/ld\+json"[^>]*>(.*?)<\/script>/s)[1]);
assert.deepEqual(data['@graph'].map(node => node['@type']), ['Person', 'WebSite']);
assert.equal(data['@graph'][0].name, 'Junior Balcázar Gonzales');
assert.equal(data['@graph'][0].url, origin + '/');
assert.ok(!('worksFor' in data['@graph'][0]));
for (const id of ['home', 'about-me', 'background', 'services', 'contact-me']) {
  assert.equal(pages[0].split('id="' + id + '"').length, 2);
}
const error = read('404.html');
assert.ok(error.includes('<meta name="robots" content="noindex, nofollow">'));
assert.ok(!error.includes('rel="canonical"'));
const sitemap = read('sitemap.xml');
const locations = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]);
assert.deepEqual(locations, production ? routes.map(route => origin + route) : []);
const robots = read('robots.txt');
assert.ok(robots.includes('Allow: /'));
assert.ok(!robots.includes('Disallow:'));
assert.equal(robots.includes('Sitemap: ' + origin + '/sitemap.xml'), production);
assert.equal(read('CNAME').trim(), new URL(origin).hostname);
const worker = read('sw.js');
assert.ok(worker.includes('self.registration.unregister()'));
assert.ok(!worker.includes("addEventListener('fetch'"));
assert.ok(!readdirSync(dist, { recursive: true }).some(file => /\.pdf$|(^|\/)manifest\.json$/i.test(file)));
console.log('SEO, rutas históricas y artefacto: OK (' + (production ? 'release indexable' : 'preview noindex') + ')');
