// A device whose storage goes back in time (seen on an iPad, 31 December 2026: three days of progress sent away), whose
// storage is full, or that plays offline: nothing good may ever be replaced by an old value. Page: test/site/app6.
//   node test/retour.mjs            (CHROME=/path/to/chrome if needed; SYNC=/path/to/another/sync.js to try it)
import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const site = new URL('./site', import.meta.url).pathname, SY = process.env.SYNC || new URL('../sync.js', import.meta.url).pathname;
const srv = createServer((q, s) => { const p = q.url.split('?')[0]; const js = p.endsWith('/sync.js');
  if (!js && p !== '/app6/') return s.writeHead(200, { 'Content-Type': 'text/html' }).end('<p>blank');
  s.writeHead(200, { 'Content-Type': js ? 'text/javascript' : 'text/html' }).end(readFileSync(js ? SY : site + '/app6/index.html')); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}`;
const S = JSON.stringify, H = { 'access-control-allow-origin': '*', 'access-control-expose-headers': 'ETag' }, off = new Set();
let R;
const gh = async (route, dev) => {
  if (off.has(dev)) return route.abort('internetdisconnected');
  const q = route.request(), json = (status, b, h = {}) => route.fulfill({ status, headers: { 'content-type': 'application/json', ...H, ...h }, body: S(b) });
  if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { ...H, 'access-control-allow-headers': 'Authorization, Content-Type, If-None-Match', 'access-control-allow-methods': 'GET, PUT' } });
  if (q.method() === 'GET') { const etag = `"${R.sha}"`; return q.headers()['if-none-match'] === etag ? route.fulfill({ status: 304, headers: { ...H, etag } }) : json(200, { sha: R.sha, content: Buffer.from(R.file).toString('base64') }, { etag }); }
  const b = JSON.parse(q.postData()); if (b.sha !== R.sha) return json(409, {});
  R.n++; R.sha = 's' + R.n; R.file = Buffer.from(b.content, 'base64').toString(); json(200, { content: { sha: R.sha } });
};
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), errs = [];
const remote = k => { const v = JSON.parse(R.file).data[k]; return v == null ? null : JSON.parse(v); };
async function device(name) {
  const ctx = await browser.newContext(); await ctx.route('https://api.github.com/**', r => gh(r, name));
  const blank = await ctx.newPage(); await blank.goto(base + '/blank'); await blank.evaluate(() => localStorage.setItem('gsync.key', 'K'));
  return { name, ctx, blank,
    async open(day = '') { const p = this.p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.addInitScript(d => { window.name = d; }, day); await p.goto(base + '/app6/'); await p.waitForTimeout(350); return p; },
    close() { return this.p.close(); }, off(v) { v ? off.add(name) : off.delete(name); },
    sync() { return this.p.evaluate(() => window.appSync.sync()); },
    get(k) { return this.p.evaluate(k => JSON.parse(localStorage.getItem(k)), k); },
    save() { return blank.evaluate(() => ({ ...localStorage })); },
    // the storage goes back to an earlier copy, the app closed; keep: keys that do not
    back(old, keep = []) { return blank.evaluate(([o, keep]) => { for (const k of Object.keys(localStorage)) if (!keep.some(x => k.startsWith(x))) localStorage.removeItem(k); for (const k in o) if (!keep.some(x => k.startsWith(x))) localStorage.setItem(k, o[k]); }, [old, keep]); } };
}
const fresh = () => { off.clear(); R = { sha: 's0', n: 0, file: S({ data: { 'g-content': S({ v: 'x'.repeat(5000) }), 'g.lvl': '3', 'g.list': S([{ id: 'a' }]), 'g.day': S({ d: 'd1', done: [0, 1, 2] }), 'g.pref': '10' }, t: {} }) }; };
const good = async (d, lvl, ids, what) => {
  assert.equal(await d.get('g.lvl'), lvl, what + ': level on the device'); assert.equal(remote('g.lvl'), lvl, what + ': level in the repo');
  assert.deepEqual((await d.get('g.list')).map(x => x.id).sort(), ids, what + ': list on the device'); assert.deepEqual(remote('g.list').map(x => x.id).sort(), ids, what + ': list in the repo');
};
const all = {
  async 'closed, everything goes back but the sync state (31 December)'() {
    const A = await device('A'), B = await device('B'); await A.open(); const old = await A.save(); await B.open();
    await B.p.evaluate(() => { win('b'); set('g.pref', 0); }); await B.sync(); await A.sync(); await A.p.evaluate(() => win('c')); await A.sync(); await A.close();
    await A.back(old, ['gsync.']); await A.open();
    assert.deepEqual(await A.p.evaluate(() => boot), { lvl: 5, list: 3 }, 'the app already reads the good values when it opens');
    await A.sync(); await good(A, 5, ['a', 'b', 'c'], 'gone back'); assert.equal(remote('g.pref'), 0, 'a setting changed elsewhere stays');
    await A.ctx.close(); await B.ctx.close();
  },
  async 'closed, everything goes back, the state too'() {
    const A = await device('A'); await A.open(); const old = await A.save(); await A.p.evaluate(() => { win('b'); win('c'); }); await A.sync(); await A.close();
    await A.back(old); await A.open(); await A.sync(); await good(A, 5, ['a', 'b', 'c'], 'all back'); await A.ctx.close();
  },
  async 'open, the storage goes back under the app, which then saves'() {
    const A = await device('A'); await A.open(); await A.p.evaluate(() => { win('b'); win('c'); }); await A.sync();
    await A.p.evaluate(() => { localStorage['g.lvl'] = '3'; localStorage['g.list'] = '[{"id":"a"}]'; win('d'); });
    await A.sync(); assert.ok(await A.get('g.lvl') >= 5 && remote('g.lvl') >= 5, 'the level never goes down');
    assert.deepEqual(remote('g.list').map(x => x.id).sort(), ['a', 'b', 'c', 'd'], 'the new item joins the good list');
    await A.p.evaluate(() => { localStorage['g.lvl'] = '3'; delete localStorage['g.list']; }); await A.sync(); assert.ok(remote('g.lvl') >= 5); assert.equal((await A.get('g.list')).length, 4); await A.ctx.close();
  },
  async 'offline, what was won and not sent goes back with the rest'() {
    const A = await device('A'); await A.open(); const old = await A.save(); A.off(true); await A.p.evaluate(() => { win('b'); localStorage.removeItem('g.pref'); }); await A.p.waitForTimeout(200); await A.close();
    await A.back(old); await A.open(); assert.equal(await A.get('g.lvl'), 4, 'found again offline'); assert.equal((await A.get('g.list')).length, 2);
    await A.p.evaluate(() => win('c')); A.off(false); await A.sync(); await good(A, 5, ['a', 'b', 'c'], 'offline'); assert.equal(remote('g.pref'), null, 'a removal is kept too'); await A.ctx.close();
  },
  async 'offline on both, closed and opened again, no accident'() {
    const A = await device('A'), B = await device('B'); await A.open(); await B.open(); A.off(true); B.off(true);
    await A.p.evaluate(() => win('b')); await B.p.evaluate(() => { win('c'); win('d'); }); await A.close(); await A.open(); assert.equal(await A.get('g.lvl'), 4);
    A.off(false); B.off(false); await A.sync(); await B.sync(); await A.sync(); await good(A, 5, ['a', 'b', 'c', 'd'], 'A'); await good(B, 5, ['a', 'b', 'c', 'd'], 'B'); await A.ctx.close(); await B.ctx.close();
  },
  async 'a challenge done on one device is not to do again on the other'() {
    const A = await device('A'), B = await device('B'); await A.open('d1'); await B.open('d1'); A.off(true); await A.close(); await A.open('d2'); await A.p.evaluate(() => done(2));
    await B.close(); await B.open('d2'); await B.p.evaluate(() => { done(0); done(1); done(2); }); await B.sync();
    A.off(false); await A.sync(); assert.deepEqual(remote('g.day'), { d: 'd2', done: [0, 1, 2] }); assert.deepEqual(await A.get('g.day'), { d: 'd2', done: [0, 1, 2] });
    await A.ctx.close(); await B.ctx.close();
  },
  async 'full storage: what arrives is not undone, what is saved is still sent'() {
    const A = await device('A'), B = await device('B'); await A.open(); await B.open(); await B.p.evaluate(() => { win('b'); set('g.zz', 1); }); await B.sync();
    // a real full storage: other keys of the site take all the room
    await A.p.evaluate(() => { let n = 1 << 20; const s = Storage.prototype; for (let i = 0; n; i++) try { s.setItem.call(localStorage, 'fill' + i, 'x'.repeat(n)); } catch (e) { n >>= 1; } });
    await A.sync(); await A.sync(); assert.equal(remote('g.lvl'), 4); assert.equal(remote('g.list').length, 2, 'the old list was not sent back');
    await A.p.evaluate(() => { try { win('c'); } catch (e) {} try { set('g.list', [...get('g.list', []), { id: 'c' }]); } catch (e) {} }); await A.sync();
    assert.equal(remote('g.lvl'), 5); assert.deepEqual(remote('g.list').map(x => x.id).sort(), ['a', 'b', 'c'], 'saved on a full device, sent all the same');
    await A.ctx.close(); await B.ctx.close();
  },
  async 'two tabs, a reset, a content that changes'() {
    const A = await device('A'); const p1 = await A.open(), p2 = await A.open(); A.off(true); await p1.evaluate(() => win('b')); await p2.waitForTimeout(100); await p2.evaluate(() => win('c')); await p1.waitForTimeout(100); await p1.evaluate(() => win('d'));
    A.off(false); await p1.evaluate(() => appSync.sync()); await p2.evaluate(() => appSync.sync()); await p1.evaluate(() => appSync.sync()); await good(A, 6, ['a', 'b', 'c', 'd'], 'two tabs'); await p2.close(); A.p = p1;
    await p1.evaluate(() => { set('g.lvl', 0); localStorage.removeItem('g.list'); }); await A.sync(); assert.equal(remote('g.lvl'), 0, 'a reset by the app goes through'); assert.equal(remote('g.list'), null);
    const f = JSON.parse(R.file); f.data['g-content'] = S({ v: 'new' }); R.file = S(f); R.n++; R.sha = 's' + R.n;
    await A.sync(); await p1.waitForTimeout(500); assert.equal((await A.get('g-content')).v, 'new'); assert.equal(await A.get('g.lvl'), 0);
    const st = await A.save(); assert.ok(!JSON.parse(st['gsync.state.app6']).remote.data['g-content'], 'the content is not stored twice');
    assert.equal(Object.keys(JSON.parse(st['gsync.mine.app6']).t).length, 0, 'nothing left waiting'); const n = R.n; await A.sync(); await A.sync(); assert.equal(R.n, n, 'quiet once agreed');
    // an old content comes back with the storage
    await A.close(); await A.back({ ...st, 'g-content': S({ v: 'old' }) }); await A.open(); await A.p.waitForTimeout(500); assert.equal((await A.get('g-content')).v, 'new', 'the content is read again'); assert.equal(remote('g-content').v, 'new'); await A.ctx.close();
  },
};
let ko = 0;
for (const [name, f] of Object.entries(all)) { fresh(); try { await f(); console.log('ok   ' + name); } catch (e) { ko++; console.log('FAIL ' + name + '\n     ' + String(e.message).split('\n').slice(0, 12).join('\n     ')); } }
if (errs.length) { ko++; console.log('page errors: ' + [...new Set(errs)].join(' | ')); }
await browser.close(); srv.close(); console.log(ko ? `retour: ${ko} failed` : 'retour: all passed'); process.exit(ko ? 1 : 0);
