// Gabarit de backlog : une page fabriquée se relit à l'identique, une ancienne page se met à niveau sans perdre de carte,
// les cartes mal formées sont refusées, et la version est au journal.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fabriquer, lire, maj, verifier, VERSION } from '../backlog/page.mjs';

const cartes = [
  { id: 'TEC-01', c: 'Technique', t: 'Un texte avec </script>, « guillemets », $& et @@TITRE@@', o: 'Ta demande', e: 'S', r: 'P1', k: 0 },
  { id: 'TEC-02', c: 'Technique', t: 'Livrée', e: 'M', r: 'P2', k: 1, d: '1.2.0', w: '2026-12-22T04:28Z' },
];
const page = fabriquer({ titre: 'Backlog « Essai » & Cie', couleurs: '--bg:#fff;--card:#fff;--ink:#000;--mute:#555;--line:#ccc;--plum:#123456;--sun:#fc0' }, cartes);
assert.deepEqual(lire(page).cartes, cartes);
assert.equal(lire(page).version, VERSION);
assert.equal(lire(page).config.titre, 'Backlog « Essai » & Cie');
assert.equal((page.match(/<\/script>/g) || []).length, 3, 'une carte ne peut pas fermer un script');

// refaire la mise à niveau ne change plus rien
assert.equal(maj(page).page, page);

// une page d'avant la référence : pas de bloc config, réglages dans le code
const vieille = `<title>Backlog Vieux</title>\n<meta name="claude:search" content="Une description">\n<link href="https://fonts.googleapis.com/css2?family=Archivo&display=swap" rel="stylesheet">\n<style>\n:root{color-scheme:light dark;--plum:#C23B1E;--sun:#2E6B52}\nbody{margin:0;font:16px/1.5 Archivo,system-ui,sans-serif}\nh1{font:800 clamp(30px,5vw,46px)/1.05 Archivo,system-ui,sans-serif}\n:root[data-theme=dark] .n{color:#E8613F}\n</style>\n<script type="application/json" id="data">${JSON.stringify(cartes).replace(/</g, '\\u003c')}</script>\n<script>const RL={P1:'P1 tout de suite',P2:'P2 bientôt',P3:'P3 plus tard'};</script>`;
const m = maj(vieille), n = lire(m.page);
assert.equal(m.de, null);
assert.deepEqual(n.cartes, cartes);
assert.equal(n.config.titre, 'Backlog Vieux');
assert.equal(n.config.titres, 'Archivo');
assert.equal(n.config.couleurs, '--plum:#C23B1E;--sun:#2E6B52;--nd:#E8613F');
assert.equal(n.config.reco.P1, 'P1 tout de suite');

assert.equal(verifier(cartes).erreurs.length, 0);
for (const faux of [{ ...cartes[0], id: 'x' }, { ...cartes[0], r: 'P0' }, { ...cartes[0], k: 9 }, { ...cartes[0], d: '1.0' }, { ...cartes[1], w: 'hier' }, { ...cartes[0], f: 'javascript:alert(1)' }, { ...cartes[0], n: 'x'.repeat(71) }]) assert.ok(verifier([faux]).erreurs.length, JSON.stringify(faux));
assert.equal(verifier([{ ...cartes[0], s: 'Développement', f: 'https://claude.ai/code/session_01ABC' }]).erreurs.length, 0);
assert.ok(verifier([cartes[0], cartes[0]]).erreurs.length, 'ID en double');

// un seul compte « à trier » (1.0.1) : toute la page passe par toSort(), qui écarte les cartes en cours
assert.equal((page.match(/inbox\(\)\.(filter|length)/g) || []).length, 1, 'compter les cartes à trier avec toSort()');

// Epic (1.4.0) : liste dans la config, ep sur la carte ; une carte ne nomme qu'un Epic connu
const EP = { epics: [{ id: 'ftue', n: 'Premier lancement', t: 'Le but en une phrase' }, { id: 'vente', n: 'Vente' }] };
assert.equal(verifier([{ ...cartes[0], ep: 'ftue' }], EP).erreurs.length, 0);
assert.ok(verifier([{ ...cartes[0], ep: 'autre' }], EP).erreurs.length, 'Epic inconnu');
assert.equal(verifier([{ ...cartes[0], im: ['img/JEU-1-1.webp'] }]).erreurs.length, 0);
for (const im of [[], ['../x.webp'], ['img/a b.webp'], ['https://x.y/a.png'], 'img/a.webp']) assert.ok(verifier([{ ...cartes[0], im }]).erreurs.length, 'images : ' + JSON.stringify(im));

assert.equal(verifier([{ ...cartes[0], q: 'Valides-tu la maquette ?', qn: true }]).erreurs.length, 0);
for (const q of ['', 'a\nb', 'x'.repeat(301), 3]) assert.ok(verifier([{ ...cartes[0], q }]).erreurs.length, 'question : ' + JSON.stringify(q));
assert.ok(verifier([{ ...cartes[0], qn: true }]).erreurs.length);
assert.ok(verifier([{ ...cartes[0], s: 'Attend ta validation', f: 'https://claude.ai/code/session_x' }]).avis.some(a => /sans question/.test(a)));
assert.equal(verifier([{ ...cartes[0], q: 'Lequel ?', qo: ['Achat unique', 'Abonnement'] }]).erreurs.length, 0);
for (const qo of [['Seul'], ['a', 'b', 'c', 'd', 'e'], ['', 'b'], 'ab', ['x'.repeat(41), 'b']]) assert.ok(verifier([{ ...cartes[0], q: 'Lequel ?', qo }]).erreurs.length, 'options : ' + JSON.stringify(qo));
assert.ok(verifier([{ ...cartes[0], qo: ['a', 'b'] }]).erreurs.length);
assert.equal(verifier([{ ...cartes[0], v: '4.156' }]).erreurs.length, 0);
assert.equal(verifier([{ ...cartes[0], v: '4.156.1' }]).erreurs.length, 0);
for (const v of ['v4.156', '4', 4.156, '4.156 ']) assert.ok(verifier([{ ...cartes[0], v }]).erreurs.length, 'version : ' + JSON.stringify(v));
assert.ok(verifier([{ ...cartes[0], s: 'En cours', f: 'https://claude.ai/code/session_x' }]).avis.some(a => /version visée/.test(a)));
assert.ok(verifier([{ ...cartes[0] }], EP).erreurs.length, 'carte ouverte sans Epic');
assert.ok(verifier([{ ...cartes[0], ep: 'ftue' }]).erreurs.length, 'ep sans liste d\'Epic');
assert.ok(verifier(cartes, { epics: [{ id: 'A B', n: 'x' }] }).erreurs.length, 'identifiant d\'Epic');
assert.ok(verifier(cartes, { epics: [{ id: 'a', n: 'x' }, { id: 'a', n: 'y' }] }).erreurs.length, 'Epic en double');
assert.ok(verifier(cartes, EP).erreurs.some(t => /Epic obligatoire/.test(t)), 'carte ouverte sans Epic refusée');
const pe = fabriquer({ titre: 'E', ...EP }, [{ ...cartes[0], ep: 'vente' }, cartes[1]]);
assert.deepEqual(lire(pe).config.epics, EP.epics);
assert.equal(lire(pe).cartes[0].ep, 'vente');
assert.equal(maj(pe).page, pe);

assert.ok(fs.readFileSync(new URL('../backlog/JOURNAL.md', import.meta.url), 'utf8').includes(`| ${VERSION} |`), 'version absente du journal');
console.log('backlog : ok, version ' + VERSION);
