// Data preparation and helpers. Logic is carried over unchanged from the original dashboard script;
// functions that depended on the global platform now take it as an argument.
import RAW from '../data/dashboard.json';
import { classifyBrand } from './brand-categories.js';

export const D = RAW;
export const ACTIVE_DAYS = 30;
export const SENSITIVE = ['Alcohol', 'Real-money gaming & trading'];

/* ---------- static icons (constants only; data never goes through innerHTML) */
const SV = (p, extra = '') => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ${extra}>${p}</svg>`;
export const ICONS = {
  check: SV('<path d="M3.5 8.5l3 3 6-7"/>'),
  refresh: SV('<path d="M13 8a5 5 0 1 1-1.5-3.6"/><path d="M12.5 2.5v2.8H9.7"/>'),
  warn: SV('<path d="M8 2.3 14.6 13.6H1.4z"/><path d="M8 6.6v3.1M8 11.7v.1"/>'),
  ig: SV('<rect x="2" y="2" width="12" height="12" rx="3.6"/><circle cx="8" cy="8" r="2.8"/><circle cx="11.6" cy="4.4" r=".5" fill="currentColor"/>', 'stroke-width="1.5"'),
  yt: SV('<rect x="1.5" y="3.3" width="13" height="9.4" rx="2.8"/><path d="M6.7 6v4l3.4-2z" fill="currentColor" stroke="none"/>', 'stroke-width="1.5"'),
  ext: SV('<path d="M6 3.5h6.5V10M12.5 3.5 4 12"/>'),
  chev: SV('<path d="M6 3.5 10.5 8 6 12.5"/>'),
  chevL: SV('<path d="M10 3.5 5.5 8 10 12.5"/>'),
  play: SV('<path d="M5 3.2v9.6L12.8 8z" fill="currentColor" stroke="none"/>'),
  arrow: SV('<path d="M3 8h10M9 4l4 4-4 4"/>'),
  search: SV('<circle cx="7" cy="7" r="4.6"/><path d="m10.5 10.5 3 3"/>'),
  x: SV('<path d="M4 4l8 8M12 4l-8 8"/>'),
  sun: SV('<circle cx="8" cy="8" r="3"/><path d="M8 1.5v1.3M8 13.2v1.3M1.5 8h1.3M13.2 8h1.3M3.4 3.4l.9.9M11.7 11.7l.9.9M3.4 12.6l.9-.9M11.7 4.3l.9-.9"/>'),
  moon: SV('<path d="M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8a5.6 5.6 0 1 0 6.8 6.8z"/>'),
  download: SV('<path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/>'),
  layers: SV('<path d="M8 2 14 5.2 8 8.4 2 5.2z"/><path d="M2 8.2l6 3.2 6-3.2"/>'),
};

/* ---------- helpers */
const nf = new Intl.NumberFormat('en-IN');
export const fmt = n => nf.format(n);
export const fmtPct = (n, d) => d ? (Math.round(n / d * 1000) / 10).toFixed(1).replace(/\.0$/, '') + '%' : '–';
export const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const fmtDate = s => { if (!s) return 'No date'; const [y, m, d] = s.split('-').map(Number); return `${d} ${MON[m - 1]} ${y}`; };
export const fmtShort = s => { if (!s) return '—'; const [, m, d] = s.split('-').map(Number); return `${d} ${MON[m - 1]}`; };
export const plural = (n, one, many) => `${fmt(n)} ${n === 1 ? one : (many || one + 's')}`;
export const listText = arr => arr.length <= 1 ? (arr[0] || '') : `${arr.slice(0, -1).join(', ')} and ${arr[arr.length - 1]}`;
export const initials = name => name.split(/[\s/]+/).filter(w => /[A-Za-z0-9]/.test(w[0] || '')).slice(0, 2).map(w => w[0].toUpperCase()).join('');
export const PLAT = { ig: 'Instagram', yt: 'YouTube' };
export const TYPE = { A: 'Brand deal', B: 'Own brand' };
export const igUrl = hd => 'https://www.instagram.com/' + encodeURIComponent(String(hd).replace(/^@/, '')) + '/';
export const ytUrl = hd => 'https://www.youtube.com/@' + encodeURIComponent(String(hd).replace(/^@/, ''));
export const safeUrl = u => (typeof u === 'string' && /^https:\/\//i.test(u)) ? u : null;
export const CUTOFF = (() => { const d = new Date(D.meta.latestPost + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - ACTIVE_DAYS); return d.toISOString().slice(0, 10); })();

/* ---------- data prep */
export const CREATORS = D.creators.map(c => ({ ...c, initials: initials(c.name),
  search: [c.name, c.ig && c.ig.handle, ...((c.yt && c.yt.channels) || []).map(x => x.handle + ' ' + x.name)].join(' ').toLowerCase() }));
export const byId = new Map(CREATORS.map(c => [c.id, c]));
// Keep the most frequent recorded sector for each group and apply the shared brand review.
export const SECTOR_OF = (() => {
  const counts = new Map();
  for (const post of D.posts) {
    if (post.type !== 'A' || !post.group) continue;
    if (!counts.has(post.group)) counts.set(post.group, new Map());
    const sectors = counts.get(post.group);
    if (post.sector) sectors.set(post.sector, (sectors.get(post.sector) || 0) + 1);
  }
  return new Map([...counts].map(([name, sectors]) => {
    const sector = [...sectors].sort((a, b) => b[1] - a[1])[0]?.[0];
    return [name, classifyBrand({ name, sector }).sector];
  }));
})();
export const POSTS = D.posts.map(p => ({ ...p, gsector: SECTOR_OF.get(p.group) || null,
  search: [p.brand, p.group, SECTOR_OF.get(p.group), byId.get(p.cid).name, p.handle, p.channel, p.note].join(' ').toLowerCase() }));
export const postsBy = new Map();
POSTS.forEach(p => { if (!postsBy.has(p.cid)) postsBy.set(p.cid, []); postsBy.get(p.cid).push(p); });
export const GAP = new Set(['missing', 'mismatch', 'unavailable', 'partial']);

/* ---------- platform scope */
export const inScope = (p, plat) => plat === 'all' || p.p === plat;
export const platsOf = plat => plat === 'all' ? ['ig', 'yt'] : [plat];
export const scopeText = plat => plat === 'all' ? '' : ` on ${PLAT[plat]}`;
export function scoped(c, plat) {
  const r = { scanned: 0, a: 0, b: 0, c: 0 };
  for (const k of platsOf(plat)) { const m = c[k]; if (!m) continue; r.scanned += m.scanned; r.a += m.a; r.b += m.b; r.c += m.c; }
  r.sp = r.a + r.b; r.share = r.scanned ? r.sp / r.scanned : -1;
  return r;
}
export const hasGap = (c, plat) => platsOf(plat).includes('ig') && c.ig && GAP.has(c.ig.cov);

/* ---------- brand index (brand-deal rows only, in scope) */
export function brandIndex(plat) {
  const m = new Map();
  for (const p of POSTS) {
    if (!inScope(p, plat) || !p.group || p.type !== 'A') continue;
    let g = m.get(p.group);
    if (!g) m.set(p.group, g = { name: p.group, sector: p.gsector, rows: [], posts: new Set(), byC: new Map(), ig: new Set(), yt: new Set(), latest: '', raw: new Set(), ok: 0 });
    const id = p.p + '|' + p.url;
    g.rows.push(p); g.posts.add(id); g.raw.add(p.brand); (p.p === 'ig' ? g.ig : g.yt).add(id);
    if (!g.byC.has(p.cid)) g.byC.set(p.cid, new Set()); g.byC.get(p.cid).add(id);
    if (p.date && p.date > g.latest) g.latest = p.date;
    if (!p.review) g.ok++;
  }
  const out = [...m.values()];
  out.forEach(g => { g.nC = g.byC.size; g.nP = g.posts.size; g.active = !!g.latest && g.latest >= CUTOFF; g.reviewOnly = g.ok === 0;
    g.creators = [...g.byC].sort((x, y) => y[1].size - x[1].size || byId.get(x[0]).name.localeCompare(byId.get(y[0]).name)).map(([cid, s]) => ({ c: byId.get(cid), n: s.size })); });
  return out;
}
export const rankBrands = list => list.slice().sort((x, y) => y.nC - x.nC || y.nP - x.nP || y.latest.localeCompare(x.latest) || x.name.localeCompare(y.name));

export function sectorStats(B) {
  const m = new Map();
  B.forEach(g => { const s = g.sector || 'Unclassified'; const e = m.get(s) || { name: s, brands: 0, posts: 0, creators: new Set() };
    e.brands++; e.posts += g.nP; g.byC.forEach((_, c) => e.creators.add(c)); m.set(s, e); });
  return [...m.values()].sort((x, y) => (x.name === 'Unclassified') - (y.name === 'Unclassified') || y.brands - x.brands || y.posts - x.posts || x.name.localeCompare(y.name));
}

export function creatorBrands(cid, plat) {
  const m = new Map();
  (postsBy.get(cid) || []).forEach(p => { if (!inScope(p, plat) || !p.group) return; const e = m.get(p.group) || { n: 0, ok: 0, a: false };
    e.n++; if (!p.review) e.ok++; if (p.type === 'A') e.a = true; m.set(p.group, e); });
  // confirmed brand deals first; rows marked "needs review" never lead the list
  return [...m].sort((x, y) => (y[1].a - x[1].a) || ((y[1].ok > 0) - (x[1].ok > 0)) || (y[1].ok - x[1].ok) || (y[1].n - x[1].n) || x[0].localeCompare(y[0]));
}

export const C_FILTERS = [{ value: 'all', label: 'All', test: () => true }, { value: 'deals', label: 'With brand deals', test: (c, m) => m.a > 0 },
  { value: 'own', label: 'Mostly own brand', test: (c, m) => m.b > m.a }, { value: 'none', label: 'No sponsored posts', test: (c, m) => m.scanned > 0 && m.sp === 0 },
  { value: 'gaps', label: 'Data gaps', test: (c, m, plat) => hasGap(c, plat) }];

export function evRows(S) {
  let rows = POSTS.filter(p => inScope(p, S.platform));
  if (S.et !== 'all') rows = rows.filter(r => r.type === S.et);
  if (S.er) rows = rows.filter(r => r.review);
  if (S.eb) rows = rows.filter(r => r.group === S.eb);
  if (S.ec) rows = rows.filter(r => r.cid === S.ec);
  const q = S.eq.trim().toLowerCase(); if (q) rows = rows.filter(r => r.search.includes(q));
  const { k, d } = S.es;
  const val = r => k === 'creator' ? byId.get(r.cid).name.toLowerCase() : k === 'brand' ? r.brand.toLowerCase() : k === 'review' ? (r.review ? 1 : 0) : k === 'date' ? (r.date || '') : r[k];
  return rows.sort((x, y) => { const A = val(x), B = val(y); return (A < B ? -1 : A > B ? 1 : 0) * d || (y.date || '').localeCompare(x.date || '') || x.id - y.id; });
}

export function monthKeys(n) {
  let [y, m] = D.meta.latestPost.slice(0, 7).split('-').map(Number); const out = [];
  for (let i = 0; i < n; i++) { out.unshift(`${y}-${String(m).padStart(2, '0')}`); if (--m === 0) { m = 12; y--; } }
  return out;
}

/* ---------- post previews: ids come from the build (validated again here); URLs are rebuilt from ids */
const ID_OK = /^[A-Za-z0-9_-]+$/;
export function mediaOf(p) {
  const m = p.media; if (!m) return null;
  if (m.k === 'ig' && m.code && ID_OK.test(m.code)) return m;
  if (m.k === 'yt' && /^[A-Za-z0-9_-]{11}$/.test(m.v || '')) return m;
  return null;
}
export const thumbUrl = (m, big) => m.k === 'ig' ? `https://www.instagram.com/p/${m.code}/media/?size=${big ? 'l' : 'm'}`
  : `https://i.ytimg.com/vi/${m.v}/${big ? 'hqdefault' : 'mqdefault'}.jpg`;
// Instagram's embed page is not cacheable, but its scripts are, and they are the slow part of the first preview.
// The first time someone points at an Instagram post, load one embed out of sight so the real preview opens fast.
let igWarm = false;
export function warmInstagram(p) {
  const m = p && mediaOf(p);
  if (igWarm || !m || m.k !== 'ig' || typeof document === 'undefined') return;
  igWarm = true;
  const f = document.createElement('iframe');
  f.src = `https://www.instagram.com/${m.kind === 'reel' ? 'reel' : 'p'}/${m.code}/embed/captioned/`;
  f.title = 'Instagram preload'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;left:-10000px;top:0;width:400px;height:700px;border:0;visibility:hidden;pointer-events:none';
  f.addEventListener('load', () => setTimeout(() => f.remove(), 4000), { once: true });
  setTimeout(() => f.remove(), 30000);
  document.body.append(f);
}
export const kindLabel = (p, m) => !m ? (p.p === 'ig' && /\/stories\//.test(p.url || '') ? 'Instagram story' : PLAT[p.p] + ' post')
  : m.k === 'yt' ? (m.short ? 'YouTube Short' : 'YouTube video') : m.kind === 'reel' ? 'Instagram reel' : 'Instagram post';
