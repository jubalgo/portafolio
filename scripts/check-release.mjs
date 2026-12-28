import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, lstatSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';

// Local-only rehearsal. No deployment, no artifact upload, no external requests.
const legacySha = '66fa4f2ed120d5d17f24d3ca28c23ca4d080014c';
const legacyTree = 'cbab7cfcd3059ab08b2d1e53a4aeb4dfab98f2b9';
const domain = 'juniorbalcazarbc.com';
const candidateOnly = process.argv.includes('--candidate-only');
const dir = mkdtempSync(join(tmpdir(), 'jubalgo-release-'));
const next = join(dir, 'candidate');
const old = join(dir, 'legacy');
const archive = join(dir, 'candidate.tar.gz');
const run = (bin, args) => execFileSync(bin, args, { encoding: 'utf8' }).trim();
const sha = data => createHash('sha256').update(data).digest('hex');
const files = (base, relative = '') => {
  const result = [];
  for (const name of readdirSync(join(base, relative)).sort()) {
    const path = join(relative, name);
    const stat = lstatSync(join(base, path));
    assert.ok(!stat.isSymbolicLink(), 'Unexpected symlink: ' + path);
    if (stat.isDirectory()) result.push(...files(base, path));
    else {
      assert.ok(stat.isFile() && stat.nlink === 1, 'Unexpected file type/hard link: ' + path);
      result.push([path, sha(readFileSync(join(base, path)))]);
    }
  }
  return result;
};
let active = next;
const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  let path = resolve(active, '.' + decodeURIComponent(url.pathname));
  if (path === active || url.pathname.endsWith('/')) path = join(path, 'index.html');
  if (!path.startsWith(active + sep)) { res.writeHead(404); return res.end(); }
  try {
    if (!lstatSync(path).isFile()) throw new Error('not file');
    res.writeHead(200, { 'Cache-Control': 'no-store' });
    res.end(readFileSync(path));
  } catch {
    res.writeHead(404, { 'Cache-Control': 'no-store' });
    if (active === next) return res.end(readFileSync(join(next, '404.html')));
    res.end('Not found');
  }
});
try {
  run(process.execPath, ['scripts/check-seo.mjs', '--release']);
  const manifest = files(resolve('dist'));
  assert.deepEqual(readdirSync('dist').sort(), ['404.html','CNAME','_astro','about','favicon.ico','index.html','licenses','projects','robots.txt','sitemap.xml','sw.js'].sort());
  assert.ok(!manifest.some(([path]) => /(?:^|\/)(?:\.git|\.github|node_modules|src|docs)(?:\/|$)|\.pdf$/i.test(path)));
  mkdirSync(next);
  run('tar', ['-czf', archive, '-C', 'dist', '.']);
  run('tar', ['-xzf', archive, '-C', next]);
  assert.deepEqual(files(next), manifest, 'Archive/extraction altered candidate bytes');
  console.log('Candidate:', manifest.length, 'files; archive SHA256', sha(readFileSync(archive)));
  if (!candidateOnly) {
    const checkout = resolve(process.argv[2] || '.rollback-source');
    assert.equal(run('git', ['-C', checkout, 'rev-parse', 'HEAD']), legacySha);
    assert.equal(run('git', ['-C', checkout, 'rev-parse', 'HEAD^{tree}']), legacyTree);
    run('git', ['-C', checkout, 'archive', '--format=tar', '-o', join(dir,'legacy.tar'), 'HEAD']);
    mkdirSync(old);
    run('tar', ['-xf', join(dir, 'legacy.tar'), '-C', old]);
    assert.equal(readFileSync(join(old,'CNAME'),'utf8').trim(), domain);
    assert.ok(lstatSync(join(old,'assets/doc/cv.pdf')).size > 0);
  }
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const get = async (path, status, digest) => {
    const response = await fetch(origin + path);
    assert.equal(response.status, status, path);
    if (digest) assert.equal(sha(Buffer.from(await response.arrayBuffer())), digest, path);
    else await response.arrayBuffer();
  };
  const candidate = async () => {
    active = next;
    for (const path of ['index.html','about/index.html','projects/index.html','robots.txt','sitemap.xml','sw.js','CNAME']) {
      const url = '/' + path.replace(/index\.html$/, '');
      await get(url, 200, sha(readFileSync(join(next,path))));
    }
    for (const path of ['/assets/doc/cv.pdf','/assets/doc/CV_JuniorBalcazar_txt.pdf','/manifest.json','/missing/test/']) await get(path,404,sha(readFileSync(join(next,'404.html'))));
    console.log('Candidate routes / worker / PDF absence / 404 OK');
  };
  const legacy = async () => {
    active = old;
    for (const path of ['index.html','robots.txt','sitemap.xml','sw.js','CNAME','assets/doc/cv.pdf','manifest.json']) {
      await get('/' + path.replace(/^index\.html$/, ''),200,sha(readFileSync(join(old,path))));
    }
    await get('/about/',404);
    await get('/projects/',404);
    console.log('Legacy exact source restored; WARNING: historical public CV and PWA return');
  };
  if (!candidateOnly) await legacy();
  await candidate();
  if (!candidateOnly) {
    await legacy();
    await candidate();
    console.log('Local source rehearsal: legacy -> candidate -> rollback -> candidate OK');
  } else console.log('Candidate-only rehearsal OK; legacy checkout required for rollback test');
} finally {
  server.close();
  rmSync(dir, { recursive:true, force:true });
}
