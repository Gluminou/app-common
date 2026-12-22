// The folded footer: one line with the sync state and the version; the gear opens the sync section and the update tools.
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const site = new URL('./site', import.meta.url).pathname;
const srv = createServer((q, s) => { let p = q.url.split('?')[0]; if (p.endsWith('/')) p += 'index.html';
  try { const shared = p.match(/\/(sync|updates)\.js$/); const b = shared ? readFileSync(new URL('../' + shared[1] + '.js', import.meta.url))
    : p.endsWith('version.json') ? JSON.stringify({ v: '202612190900', version: '1.2.0', date: '2026-12-19', notes: [] })
    : p.endsWith('changelog.json') ? '[]' : readFileSync(join(site, p));
    s.writeHead(200, { 'Content-Type': p.endsWith('.js') ? 'text/javascript' : p.endsWith('.json') ? 'application/json' : 'text/html' }); s.end(b); } catch { s.writeHead(404).end(); } });
await new Promise(r => srv.listen(0, r)); const base = `http://127.0.0.1:${srv.address().port}`;
let file = null, sha = null, good = new Set(['GOOD']);
const browser = await chromium.launch(); const ctx = await browser.newContext({ viewport: { width: 375, height: 700 } });
await ctx.route('https://api.github.com/**', route => { const req = route.request(), tok = (req.headers()['authorization'] || '').replace('Bearer ', '');
  const json = (st, b) => route.fulfill({ status: st, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag' }, body: b == null ? '' : JSON.stringify(b) });
  if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Authorization, Content-Type, If-None-Match', 'access-control-allow-methods': 'GET, PUT' } });
  if (!good.has(tok)) return json(401, { message: 'Bad credentials' });
  const u = new URL(req.url()); if (!u.pathname.endsWith('/contents/data.json')) return json(200, { full_name: 'Gluminou/app4-data' });
  if (req.method() === 'GET') return file ? json(200, { sha, content: Buffer.from(file).toString('base64'), encoding: 'base64' }) : json(404, { message: 'Not Found' });
  const b = JSON.parse(req.postData()); file = Buffer.from(b.content, 'base64').toString(); sha = 's' + Date.now(); return json(200, { content: { sha } }); });
const errs = []; const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
await p.goto(`${base}/app4/`); await p.waitForTimeout(300);
// not connected: the sync section stays open, with its Connect button
assert.ok(await p.locator('#app-sync [data-as=open]').isVisible(), 'connect visible when not connected');
await p.click('[data-as=open]'); await p.fill('input[name=k]', 'GOOD'); await p.click('#app-sync button[type=submit]'); await p.waitForTimeout(600);
// connected: one line, the sync section folded away
const line = p.locator('.au-line');
assert.match(await line.innerText(), /Synchronisé/); assert.match(await line.innerText(), /1\.2\.0/); assert.doesNotMatch(await line.innerText(), /App4/, 'the line keeps to the version number');
assert.equal(await p.locator('#app-sync').isVisible(), false, 'sync section folded');
assert.equal(await p.locator('.au-box').isVisible(), false, 'update tools folded');
const h = await p.locator('#app-updates').boundingBox(); assert.ok(h.height < 60, 'footer is one short line, got ' + h.height);
assert.equal(await p.evaluate(() => { const r = [...document.querySelectorAll('.au-line > *')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect().top); return new Set(r.map(Math.round)).size <= 1 || Math.max(...r) - Math.min(...r) < 12; }), true, 'sync state, version and gear on one line at 375 px');
// the gear opens both, the sync section inside the footer
await p.click('.au-more'); await p.waitForTimeout(100);
assert.ok(await p.locator('#app-sync [data-as=now]').isVisible(), 'sync now visible when open');
assert.ok(await p.locator('.au-box .au-btn').isVisible(), 'check for update visible when open');
assert.ok(await p.locator('#app-updates #app-sync').count(), 'sync section moved inside the footer');
await p.click('#app-sync [data-as=now]'); await p.waitForTimeout(400);
await p.click('.au-box .au-btn'); await p.waitForTimeout(400); assert.match(await p.locator('.au-msg').innerText(), /dernière version/);
await p.click('.au-more'); await p.waitForTimeout(100);
assert.equal(await p.locator('#app-sync').isVisible(), false, 'folded again');
assert.equal(await p.locator('#app-updates #app-sync').count(), 0, 'sync section back in its place');
// a refused key: the sync section shows by itself, folded footer or not
good.delete('GOOD'); await p.evaluate(() => window.appSync.sync()); await p.waitForTimeout(500);
assert.ok(await p.locator('#app-sync').isVisible(), 'an error stays visible'); assert.match(await line.innerText(), /refusée/);
// an app that puts the sync section in its own settings keeps it there, open
good.add('GOOD'); const q = await ctx.newPage(); q.on('pageerror', e => errs.push(String(e)));
await q.goto(`${base}/app5/`); await q.waitForTimeout(600);
assert.match(await q.locator('.au-line').innerText(), /Synchronisé/);
assert.ok(await q.locator('#settings #app-sync [data-as=now]').isVisible(), 'sync section stays in the settings');
await q.click('.au-more'); await q.waitForTimeout(100);
assert.ok(await q.locator('#settings #app-sync').count(), 'not moved into the footer');
// an app's own links (APP_FOOTER_LINKS) sit behind the gear; none by default
assert.equal(await q.locator('.au-lnk').count(), 0, 'no link by default');
await q.click('.au-more'); await q.evaluate(() => { window.APP_FOOTER_LINKS = () => [{ label: 'Admin', href: '#admin' }]; });
await q.click('.au-more'); await q.waitForTimeout(100);
assert.ok(await q.locator('.au-box .au-lnk').isVisible(), 'the link shows when the footer is open');
await q.click('.au-lnk'); await q.waitForTimeout(100);
assert.equal(new URL(q.url()).hash, '#admin', 'the link goes to its page'); assert.equal(await q.locator('.au-box').isVisible(), false, 'and the footer folds');
// an app's adult check (APP_ADULT_GATE): the gear and Disconnect wait for it; none by default (above)
await q.evaluate(() => { window._gate = []; window.APP_ADULT_GATE = go => window._gate.push(go); });
assert.equal(await q.locator('.au-box').isVisible(), false);
await q.click('.au-more'); await q.waitForTimeout(100);
assert.equal(await q.locator('.au-box').isVisible(), false, 'the gear waits for the adult check');
assert.equal(await q.evaluate(() => window._gate.length), 1, 'the adult check is asked');
await q.evaluate(() => window._gate.shift()()); await q.waitForTimeout(100);
assert.ok(await q.locator('.au-box').isVisible(), 'the footer opens once the check is passed');
await q.click('.au-more'); await q.waitForTimeout(100);
assert.equal(await q.locator('.au-box').isVisible(), false, 'folding needs no check');
assert.equal(await q.evaluate(() => window._gate.length), 0);
await q.click('#settings #app-sync [data-as=disc]'); await q.waitForTimeout(100);
assert.match(await q.locator('.au-line').innerText(), /Synchronisé/, 'Disconnect waits for the adult check');
assert.equal(await q.evaluate(() => window._gate.length), 1);
await q.evaluate(() => { window._gate = []; }); // check abandoned: nothing happens
await q.click('#settings #app-sync [data-as=now]'); await q.waitForTimeout(300);
assert.equal(await q.evaluate(() => window._gate.length), 0, 'Sync now needs no check');
await q.click('#settings #app-sync [data-as=disc]'); await q.evaluate(() => window._gate.shift()()); await q.waitForTimeout(300);
assert.equal(await q.evaluate(() => window.appSync.status().connected), false, 'Disconnect goes through once passed');
// a page in Mandarin (lang zh-…) gets the footer and the sync section in Simplified Chinese
const z = await ctx.newPage(); z.on('pageerror', e => errs.push(String(e)));
await z.route('**/app4/', r => r.fulfill({ contentType: 'text/html', body: readFileSync(join(site, 'app4/index.html'), 'utf8').replace('lang="fr"', 'lang="zh-Hans"') }));
await z.goto(`${base}/app4/`); await z.waitForTimeout(600);
assert.match(await z.locator('.au-line').innerText(), /已同步/, 'sync state in Chinese');
await z.click('.au-more'); await z.waitForTimeout(100);
assert.match(await z.locator('.au-box .au-btn').innerText(), /检查更新/, 'update button in Chinese');
assert.match(await z.locator('#app-sync').innerText(), /立即同步/, 'sync button in Chinese');
assert.deepEqual(errs, []);
await browser.close(); srv.close(); console.log('footer: ok');
