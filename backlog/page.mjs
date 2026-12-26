// Tableaux de backlog de Glums : fabrique et met à niveau les pages à partir du gabarit page.html.
//   node backlog/page.mjs nouveau config.json cartes.json sortie.html
//   node backlog/page.mjs maj ancienne.html sortie.html [config.json]   (garde les cartes, les couleurs et les libellés)
//   node backlog/page.mjs verifier page.html
//   node backlog/page.mjs extraire page.html                             (config et cartes, en JSON)
// L'ordre, la limite, les suppressions et « vu » sont dans la base de l'artefact : ce fichier n'y touche jamais.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
export const VERSION = fs.readFileSync(path.join(ICI, 'VERSION'), 'utf8').trim();
const ORIGINES = ['Bug signalé', 'Ta demande', 'Bug connu', 'Idée de Claude', 'Point ouvert'];
const DEFAUT = {
  titre: 'Backlog', description: 'Product backlog shown as a list of cards.',
  polices: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap', titres: 'Inter', texte: 'Inter',
  couleurs: '--bg:light-dark(#f7f8fa,#14171c);--card:light-dark(#fff,#1e232b);--ink:light-dark(#1b2027,#eceff4);--mute:light-dark(#5c6673,#a7b0bd);--line:light-dark(#dde2e9,#333b47);--plum:#23527c;--sun:#ffc93c;--p1:light-dark(#ffd3d3,#5c2330);--p2:light-dark(#ffe6b0,#57431a);--p3:light-dark(#dce8f5,#26394d)',
  reco: { P1: 'P1 maintenant', P2: 'P2 bientôt', P3: 'P3 plus tard' },
};
const html = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dehtml = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const json = v => JSON.stringify(v).replace(/</g, '\\u003c');
const bloc = (page, id) => (page.match(new RegExp(`<script type="application/json" id="${id}">([\\s\\S]*?)</script>`)) || [])[1];

export function fabriquer(config, cartes) {
  const c = { ...DEFAUT, ...config };
  const v = { TITRE: html(c.titre), VERSION, DESCRIPTION: html(c.description), POLICES: html(c.polices), COULEURS: c.couleurs, TITRES: c.titres, TEXTE: c.texte, CONFIG: json(c), CARTES: '[\n' + cartes.map(json).join(',\n') + '\n]' };
  return fs.readFileSync(path.join(ICI, 'page.html'), 'utf8').replace(/@@([A-Z]+)@@/g, (_, k) => { if (!(k in v)) throw new Error('Repère inconnu : ' + k); return v[k]; });
}

export function lire(page) {
  const brut = bloc(page, 'data');
  if (!brut) throw new Error('Pas de cartes (bloc « data ») dans cette page.');
  const cartes = JSON.parse(brut), dit = bloc(page, 'config');
  if (dit) return { version: (page.match(/name="backlog-version" content="([^"]*)/) || [])[1] || null, config: JSON.parse(dit), cartes };
  // Page d'avant la référence commune (décembre 2026) : on retrouve ses réglages dans son code.
  const un = r => (page.match(r) || [])[1];
  const c = {};
  const mettre = (k, x) => { if (x) c[k] = x; };
  mettre('titre', dehtml(un(/<title>([^<]*)/) || ''));
  mettre('description', dehtml(un(/name="claude:search" content="([^"]*)/) || ''));
  mettre('polices', dehtml(un(/href="(https:\/\/fonts\.googleapis\.com\/css2[^"]*)/) || ''));
  mettre('couleurs', un(/:root\{color-scheme:light dark;([^}]*)\}/));
  mettre('titres', un(/\nh1\{font:\d+ clamp\([^)]*\)\/[\d.]+ ([^;]*?),system-ui/));
  mettre('texte', un(/\nbody\{[^}]*?font:16px\/1\.5 ([^;]*?),system-ui/));
  const nd = un(/\[data-theme=dark\] \.n\{color:(#[0-9a-fA-F]+)/);
  if (nd && c.couleurs) c.couleurs += ';--nd:' + nd;
  const rl = un(/const RL=\{([^}]*)\}/);
  if (rl) c.reco = Object.fromEntries([...rl.matchAll(/(P\d):'([^']*)'/g)].map(m => [m[1], m[2]]));
  return { version: null, config: c, cartes };
}

export function verifier(cartes, config = {}) {
  const erreurs = [], avis = [], vus = new Set();
  // Epic (1.4.0) : la liste du projet est dans config.epics, chaque carte nomme la sienne dans ep
  const epics = config.epics == null ? [] : config.epics, eids = new Set();
  if (!Array.isArray(epics)) erreurs.push('config : epics doit être une liste');
  else for (const ep of epics) {
    if (!ep || !/^[a-z0-9-]{1,30}$/.test(ep.id || '')) erreurs.push(`config : Epic sans identifiant valide (minuscules, chiffres, tirets) : ${JSON.stringify(ep)}`);
    else if (eids.has(ep.id)) erreurs.push('config : Epic en double : ' + ep.id);
    else eids.add(ep.id);
    if (ep && ep.col != null && !/^#[0-9a-fA-F]{3,8}$/.test(ep.col)) erreurs.push(`config : couleur (col) de l'Epic ${ep.id} attendue en #rrggbb`);
    if (!ep || typeof ep.n !== 'string' || !ep.n.trim() || ep.n.length > 40) erreurs.push(`config : nom (n) de l'Epic ${ep && ep.id} de 1 à 40 caractères`);
  }
  if (config && config.gardien != null && (typeof config.gardien !== 'string' || !config.gardien.trim() || config.gardien.length > 80)) erreurs.push('config : gardien (nom du fil qui tient le backlog) de 1 à 80 caractères');
  for (const x of cartes) {
    const e = t => erreurs.push(`${x.id || '(sans ID)'} : ${t}`), a = t => avis.push(`${x.id} : ${t}`);
    if (!/^[A-Z]{3}-\d{2,}$/.test(x.id || '')) e('ID attendu sous la forme ABC-01');
    if (vus.has(x.id)) e('ID en double'); vus.add(x.id);
    if (!x.t) e('texte manquant');
    if (x.n != null && (typeof x.n !== 'string' || !x.n.trim() || x.n.length > 70)) e('titre (n) de 1 à 70 caractères');
    if (!x.c) e('catégorie manquante');
    if (!['P1', 'P2', 'P3'].includes(x.r)) e('recommandation P1, P2 ou P3');
    if (!['S', 'M', 'L'].includes(x.e)) e('effort S, M ou L');
    if (x.o != null && !ORIGINES.includes(x.o)) e('origine inconnue : ' + x.o);
    if (x.k != null && x.k !== '' && !(Number.isInteger(+x.k) && +x.k >= 0 && +x.k <= 6)) e('coût de 0 à 6');
    if (x.w && !/^\d{4}-\d\d-\d\dT\d\d:\d\dZ$/.test(x.w)) e('date de livraison en UTC : AAAA-MM-JJTHH:MMZ');
    if (x.f != null && !/^https:\/\/claude\.ai\/[^\s"'<>]+$/.test(x.f)) e('lien du fil (f) attendu sous la forme https://claude.ai/…');
    // 1.6.0 : images du changement, fichiers publiés à côté de la page
    if (x.im != null && !(Array.isArray(x.im) && x.im.length >= 1 && x.im.length <= 8 && x.im.every(s => typeof s === 'string' && /^img\/[A-Za-z0-9._-]+\.(webp|png|jpe?g)$/.test(s)))) e('images (im) : 1 à 8 chemins img/nom.webp (ou .png, .jpg)');
    // 1.7.0 : version visée par une carte en cours
    if (x.v != null && !(typeof x.v === 'string' && /^\d+(\.\d+){1,2}$/.test(x.v))) e('version visée (v) attendue sous la forme 4.156 ou 4.156.1');
    if (x.s && !x.d && x.v == null) a('en cours sans version visée (v) : la page affiche « Version à décider »');
    // 1.8.0 : question qui attend la réponse de Glums (section « À valider »)
    if (x.q != null && !(typeof x.q === 'string' && x.q.trim() && x.q.length <= 300 && !/\n/.test(x.q))) e('question (q) : une ou deux phrases, 300 caractères au plus, sans retour à la ligne');
    if (x.qo != null && !(Array.isArray(x.qo) && x.qo.length >= 2 && x.qo.length <= 4 && x.qo.every(o => typeof o === 'string' && o.trim() && o.length <= 40))) e('options de réponse (qo) : 2 à 4 libellés de 40 caractères au plus');
    if (x.qo != null && !x.q) e('options (qo) sans question (q)');
    if (x.qn != null && x.qn !== true) e('qn vaut true (question pas urgente) ou est absent');
    if (x.qn && !x.q) e('qn sans question (q)');
    if (x.d && x.q) a('livrée mais encore « À valider » : retirer q');
    if (x.s && !x.d && !x.q && /accord|valid|attend/i.test(x.s)) a('attend un avis de Glums sans question (q) : elle n\'apparaît pas dans « À valider »');
    if (x.d && !x.w) e('livrée sans date (w)');
    if (x.w && !x.d) e('date de livraison sans version (d)');
    if (!x.d && x.k == null) a('coût à estimer');
    if (!x.d && !x.n) a('titre court (n) à écrire');
    if (x.s && !x.d && !x.f) a('en cours sans lien vers son fil (f)');
    if (x.d && x.s) a('livrée mais encore marquée « ' + x.s + ' » : retirer s');
    if (x.ep != null && !eids.has(x.ep)) e('Epic inconnu : ' + x.ep);
    // 1.5.2 (Glums 26/12) : une nouvelle carte est rattachée à son Epic dès sa création
    if (eids.size && !x.d && x.ep == null) e('Epic obligatoire (ep) dès la création de la carte');
    if (/\u2014/.test(x.t || '')) a('tiret cadratin dans le texte');
  }
  return { erreurs, avis };
}

export function maj(ancienne, plus = {}) {
  const a = lire(ancienne), page = fabriquer({ ...a.config, ...plus }, a.cartes), b = lire(page);
  if (JSON.stringify(a.cartes) !== JSON.stringify(b.cartes)) throw new Error('Des cartes ont changé pendant la mise à niveau : rien n\'est écrit.');
  return { page, de: a.version, cartes: a.cartes };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  const [cmd, ...p] = process.argv.slice(2), lis = f => fs.readFileSync(f, 'utf8');
  const bilan = (cartes, config) => { const { erreurs, avis } = verifier(cartes, config); avis.slice(0, 20).forEach(t => console.log('avis    ' + t)); if (avis.length > 20) console.log(`avis    … et ${avis.length - 20} autres`); erreurs.forEach(t => console.error('ERREUR  ' + t)); console.log(`${cartes.length} cartes, dont ${cartes.filter(x => x.d).length} livrées ; ${erreurs.length} erreur(s), ${avis.length} avis`); if (erreurs.length) process.exitCode = 1; return !erreurs.length; };
  if (cmd === 'nouveau' && p.length === 3) { const cartes = JSON.parse(lis(p[1])), config = JSON.parse(lis(p[0])); if (bilan(cartes, config)) { fs.writeFileSync(p[2], fabriquer(config, cartes)); console.log(`Page écrite, méthode ${VERSION}`); } }
  else if (cmd === 'maj' && p.length >= 2) { const r = maj(lis(p[0]), p[2] ? JSON.parse(lis(p[2])) : {}); if (bilan(r.cartes, lire(r.page).config)) { fs.writeFileSync(p[1], r.page); console.log(`Page mise à niveau : ${r.de || 'avant la référence commune'} → ${VERSION}`); } }
  else if (cmd === 'verifier' && p.length === 1) { const r = lire(lis(p[0])); console.log(`Méthode de la page : ${r.version || 'avant la référence commune'} ; référence : ${VERSION}`); bilan(r.cartes, r.config); }
  else if (cmd === 'extraire' && p.length === 1) { const r = lire(lis(p[0])); console.log(JSON.stringify(r, null, 1)); }
  else { console.error('Usage : nouveau config.json cartes.json sortie.html | maj ancienne.html sortie.html [config.json] | verifier page.html | extraire page.html'); process.exitCode = 2; }
}
