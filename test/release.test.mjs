// The build stamp of tools/release.mjs always goes up, and verify.mjs refuses
// a published build that does not.
//   node test/release.test.mjs      (needs Playwright, like verify.mjs)
import { mkdtempSync, mkdirSync, copyFileSync, writeFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) failed++; };
const run = (cwd, cmd, args) => spawnSync(cmd, args, { cwd, encoding: 'utf8' });

const app = mkdtempSync(join(tmpdir(), 'release-'));
mkdirSync(join(app, 'tools'));
copyFileSync(join(here, 'tools/release.mjs'), join(app, 'tools/release.mjs'));
const page = v => `<!doctype html><title>t</title><p>Une page de test assez longue pour verify.</p>
<script>const APP_RELEASE="1.0.0";const APP_DATE="2026-01-01";const APP_VERSION="${v}";</script>`;
writeFileSync(join(app, 'index.html'), page('202601010000'));
writeFileSync(join(app, 'version.json'), JSON.stringify({ v: '202601010000', version: '1.0.0', date: '2026-01-01', notes: ['a'] }));
const g = (...a) => run(app, 'git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...a]);
g('init', '-q'); g('add', '.'); g('commit', '-qm', 'init');

const release = () => { const r = run(app, process.execPath, ['tools/release.mjs', 'patch', 'test']); if (r.status) console.error(r.stderr); return JSON.parse(readFileSync(join(app, 'version.json'), 'utf8')).v; };
const verify = () => run(here, process.execPath, [join(here, 'ci/verify.mjs'), app]);
const inPage = () => /APP_VERSION="(\d+)"/.exec(readFileSync(join(app, 'index.html'), 'utf8'))[1];

// Two releases in the same minute.
const v1 = release(); g('commit', '-qam', 'r1');
const v2 = release(); g('commit', '-qam', 'r2');
ok(BigInt(v2) > BigInt(v1), `same minute: ${v1} then ${v2}`);
ok(inPage() === v2, 'page carries the same build as version.json');

// The previous build is ahead of the clock.
const ahead = '209912312359';
writeFileSync(join(app, 'index.html'), page(ahead));
writeFileSync(join(app, 'version.json'), JSON.stringify({ v: ahead, version: '1.0.9', date: '2099-12-31', notes: ['a'] }));
g('commit', '-qam', 'ahead');
const v3 = release();
ok(v3 === '209912312360', `clock behind the last build: ${ahead} then ${v3}`);

let r = verify();
ok(r.status === 0 && /en hausse/.test(r.stdout), 'verify accepts a release not yet committed whose build goes up');
g('commit', '-qam', 'r3');
r = verify();
ok(r.status === 0 && /en hausse/.test(r.stdout), 'verify accepts the committed release');

// A release whose build stays the same, then one that goes down.
for (const [v, what] of [[v3, 'the same build'], ['202601010000', 'a lower build']]) {
  writeFileSync(join(app, 'index.html'), page(v));
  writeFileSync(join(app, 'version.json'), JSON.stringify({ v, version: '9.' + what.length + '.0', date: '2026-01-01', notes: ['b'] }));
  g('commit', '-qam', 'bad');
  r = verify();
  ok(r.status === 1 && /doit être plus grand/.test(r.stderr), `verify refuses ${what}`);
  g('reset', '-q', '--hard', 'HEAD~1');
}

// A commit after the release that does not touch version.json: the release is still checked.
writeFileSync(join(app, 'index.html'), page(v3));
writeFileSync(join(app, 'version.json'), JSON.stringify({ v: v3, version: '9.9.9', date: '2026-01-01', notes: ['c'] }));
g('commit', '-qam', 'bad again');
writeFileSync(join(app, 'other.txt'), 'x'); g('add', '.'); g('commit', '-qm', 'later');
r = verify();
ok(r.status === 1, 'verify still refuses it after a later commit');

if (failed) { console.error(`\n${failed} check(s) failed`); process.exit(1); }
console.log('\nBuild stamps always go up.');
