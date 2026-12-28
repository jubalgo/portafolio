import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import { chromium } from 'playwright';
import axe from 'axe-core';

const dist = resolve('dist');
const legacyWorker = readFileSync('sw.js');
const mime = { '.html':'text/html', '.js':'application/javascript', '.css':'text/css', '.png':'image/png', '.webp':'image/webp', '.svg':'image/svg+xml', '.xml':'application/xml', '.txt':'text/plain', '.woff2':'font/woff2', '.ico':'image/x-icon' };
let legacy = false;

// Servidor de ensayo local, no emula cabeceras ni infraestructura de producción.
const server = createServer((req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  if (legacy) {
    const data = path === '/sw.js' ? legacyWorker : path.endsWith('.html') || path === '/' ? '<html lang="es"><h1>Anterior</h1></html>' : 'recurso sintético';
    res.writeHead(200, { 'Content-Type': path === '/sw.js' ? 'application/javascript' : path.endsWith('.html') || path === '/' ? 'text/html' : 'text/plain', 'Cache-Control':'no-store' });
    return res.end(data);
  }
  let file = join(dist, path);
  if (path.endsWith('/')) file = join(file,'index.html');
  const found = file.startsWith(dist + '/') && existsSync(file) && statSync(file).isFile();
  if (!found) file = join(dist,'404.html');
  res.writeHead(found ? 200 : 404, { 'Content-Type': mime[extname(file)] || 'application/octet-stream', 'Cache-Control':'no-store' });
  res.end(readFileSync(file));
});
const routes = ['/', '/about/', '/projects/', '/ruta-inexistente/prueba/'];
const headings = ['Junior Balcázar Gonzales', 'Sobre mí', 'Proyectos', 'Página no encontrada'];
const widths = [320, 360, 768, 1440];
const legacyCaches = ['jubalgo-portfolio-v1.0.0','jubalgo-runtime-v1.0.0'];
const pdfs = ['/assets/doc/cv.pdf','/assets/doc/CV_JuniorBalcazar_txt.pdf'];
let browser;
let count=0, audits=0;
const issues=[];
const wait = ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function poll(fn, description) {
  for (let i=0;i<100;i++) { if (await fn()) return; await wait(200); }
  throw new Error(description);
}
try {
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({
    ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH}:{}),
    headless:true, args:['--no-sandbox','--disable-dev-shm-usage'],
  });
  const errors=[], external=[];
  for(const mode of ['light','dark']){
    const ctx=await browser.newContext({colorScheme:mode,reducedMotion:'reduce'});
    const page=await ctx.newPage();
    page.on('pageerror', e=>errors.push(e.message));
    page.on('request', r=>{if(!r.url().startsWith(origin) && !r.url().startsWith('data:'))external.push(r.url())});
    page.on('response', r=>{if(r.status()>=400 && new URL(r.url()).pathname!==routes[3]) errors.push(r.status()+' '+r.url())});
    for(const width of widths){
      await page.setViewportSize({width,height:900});
      for(let i=0;i<routes.length;i++){
        const res=await page.goto(origin+routes[i]);
        assert.equal(res.status(),i===3?404:200);
        await page.evaluate(()=>document.fonts.ready);
        assert.equal(await page.locator('h1').count(),1);
        assert.equal(await page.locator('h1').innerText(),headings[i]);
        assert.equal(await page.locator('html').getAttribute('lang'),'es');
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
        assert.equal(await page.locator('nav [aria-current=page]').count(),i===3?0:1);
        assert.equal(await page.locator('a[href^="mailto:"], a[href$=".pdf"], form').count(),0);
        const links=await page.locator('a[href]').evaluateAll(els=>els.map(e=>e.getAttribute('href')));
        for(const href of links){
          const url=new URL(href,origin+routes[i]);
          if(url.origin===origin){
            const response=await ctx.request.get(url.href);
            assert.equal(response.status(),url.pathname===routes[3]?404:200,'Enlace interno '+href);
            if(url.hash){const html=await response.text();assert.ok(html.includes('id="'+decodeURIComponent(url.hash.slice(1))+'"'),'Fragmento '+href);}
          }
        }
        const toggle=page.getByRole('button',{name:'Tema oscuro'});
        assert.equal(await toggle.getAttribute('aria-pressed'),String(mode==='dark'));
        assert.ok(await page.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
        assert.equal(await page.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('.button, .icon-button')).transitionDuration)<=.01),true);
        if(width===320||width===1440){
          await page.evaluate(axe.source);
          const audit=await page.evaluate(async()=>await window.axe.run({runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));
          audits++;
          for(const violation of audit.violations)issues.push({mode,width,route:routes[i],id:violation.id,impact:violation.impact,nodes:violation.nodes.map(n=>n.target)});
        }
        await page.keyboard.press('Tab');
        // El enlace de salto permanece accesible por teclado.
        await page.locator('.skip-link').focus();
        assert.equal(await page.locator('.skip-link').evaluate(e=>getComputedStyle(e).outlineStyle),'solid');
        await page.keyboard.press('Enter');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'contenido');
        if(width<768){
          const menu=page.getByRole('button',{name:'Menú de navegación'});
          await menu.focus();await page.keyboard.press('Enter');
          assert.equal(await menu.getAttribute('aria-expanded'),'true');
          await page.keyboard.press('Escape');
          assert.equal(await menu.getAttribute('aria-expanded'),'false');
          assert.equal(await menu.evaluate(e=>document.activeElement===e),true);
          await page.keyboard.press('Enter');
        }
        await page.getByRole('link',{name:'Contacto',exact:true}).focus();
        await page.keyboard.press('Enter');
        assert.equal(new URL(page.url()).hash,'#contacto');
        assert.equal(await page.evaluate(()=>document.activeElement.id),'contacto');
        await page.keyboard.press('Tab');
        assert.equal(await page.getByRole('link',{name:'LinkedIn',exact:true}).evaluate(e=>document.activeElement===e),true);
        assert.equal(await page.getByRole('link',{name:'Solicitar CV por LinkedIn',exact:true}).count(),i===1?2:1);
        if(i===3){await page.getByRole('link',{name:'Volver al inicio',exact:true}).click();await page.waitForURL(origin+'/');}
        count++;
      }
      console.log(mode,width,'4 rutas OK');
    }
    await page.goto(origin+'/');
    // Recorrido secuencial real de Tab en escritorio: entrada, navegación y salida al pie.
    const tabOrder=[];
    for(let i=0;i<60;i++){
      await page.keyboard.press('Tab');
      const focus=await page.evaluate(()=>({tag:document.activeElement.tagName,text:document.activeElement.getAttribute('aria-label')||document.activeElement.textContent.trim(),outline:getComputedStyle(document.activeElement).outlineStyle}));
      if(focus.tag==='BODY')break;
      assert.equal(focus.outline,'solid','Foco visible en '+focus.text);
      tabOrder.push(focus.text);
    }
    assert.equal(tabOrder[0],'Saltar al contenido');
    assert.ok(tabOrder.includes('Tema oscuro'));
    assert.ok(tabOrder.includes('Solicitar CV por LinkedIn'));
    assert.ok(tabOrder.length<60,'Recorrido de teclado no termina');
    const toggle=page.getByRole('button',{name:'Tema oscuro'});
    await toggle.focus();await page.keyboard.press('Enter');
    assert.equal(await toggle.getAttribute('aria-pressed'),String(mode!=='dark'));
    await page.reload();assert.equal(await toggle.getAttribute('aria-pressed'),String(mode!=='dark'));
    await page.setViewportSize({width:1280,height:900});
    for(const route of routes){
      await page.goto(origin+route);
      await page.evaluate(()=>{document.documentElement.style.zoom='2'});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'Zoom CSS 200% '+route);
    }
    await ctx.close();
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  for(const mode of ['light','dark']){
    const ctx=await browser.newContext({javaScriptEnabled:false,colorScheme:mode,viewport:{width:360,height:800}});
    const page=await ctx.newPage();
    for(const route of routes){
      await page.goto(origin+route);
      assert.equal(await page.locator('nav').isVisible(),true);assert.equal(await page.locator('main h1').isVisible(),true);
      assert.equal(await page.getByRole('link',{name:'Contacto',exact:true}).isVisible(),true);
    }
    for(const id of ['home','about-me','background','services','contact-me']){
      await page.goto(origin+'/#'+id);assert.equal(await page.locator('#'+id).isVisible(),true);
    }
    await ctx.close();
  }
  const clean=await browser.newContext();const page=await clean.newPage();await page.goto(origin+'/');
  assert.equal(await page.evaluate(async()=> (await navigator.serviceWorker.getRegistrations()).length),0);
  assert.equal(await page.evaluate(async()=> (await caches.keys()).length),0);
  for(const url of [...pdfs,'/manifest.json'])assert.equal((await page.goto(origin+url)).status(),404);
  await clean.close();

  // Instalación previa simulada con el worker original y recursos ficticios.
  legacy=true;
  const old=await browser.newContext();const oldPage=await old.newPage();await oldPage.goto(origin+'/');
  await oldPage.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;});
  await poll(()=>oldPage.evaluate(()=>!!navigator.serviceWorker.controller),'Worker antiguo no activo');
  await oldPage.evaluate(async()=>{
    await (await caches.open('jubalgo-portfolio-v1.0.0')).put('/assets/doc/cv.pdf',new Response('CV sintético'));
    await (await caches.open('jubalgo-runtime-v1.0.0')).put('/legacy',new Response('legacy'));
    await (await caches.open('otra-aplicacion')).put('/sentinela',new Response('conservar'));
    localStorage.setItem('jubalgo-theme','dark');
  });
  await old.setOffline(true);
  assert.equal(await oldPage.evaluate(async()=>await (await fetch('/assets/doc/cv.pdf')).text()),'CV sintético');
  legacy=false;await old.setOffline(false);
  await oldPage.evaluate(async()=>await (await navigator.serviceWorker.getRegistration()).update());
  await poll(()=>oldPage.evaluate(async(names)=>!(await navigator.serviceWorker.getRegistration())&&!(await caches.keys()).some(k=>names.includes(k)),legacyCaches),'Retirada no completada');
  assert.deepEqual(await oldPage.evaluate(async()=>await caches.keys()),['otra-aplicacion']);
  assert.equal(await oldPage.evaluate(()=>localStorage.getItem('jubalgo-theme')),'dark');
  assert.equal(await oldPage.evaluate(async()=>await (await (await caches.open('otra-aplicacion')).match('/sentinela')).text()),'conservar');
  assert.equal(await oldPage.evaluate(async()=> (await fetch('/assets/doc/cv.pdf')).status),404);
  assert.equal((await oldPage.goto(origin+'/')).status(),200);
  assert.equal(await oldPage.evaluate(()=>!!navigator.serviceWorker.controller),false);
  await old.setOffline(true);
  await assert.rejects(()=>oldPage.goto(origin+'/about/'));
  await old.setOffline(false);
  assert.equal((await oldPage.goto(origin+'/about/')).status(),200);
  await old.close();
  console.log(JSON.stringify({combinations:count,axeAudits:audits,violations:issues,worker:'OK',noJS:'OK',zoomCSS200:'OK'},null,2));
  assert.deepEqual(issues,[],'Incumplimientos detectados por axe');
}finally{
  await browser?.close();
  server.close();
}
