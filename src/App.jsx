import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { D, POSTS, byId, brandIndex, fmtDate, mediaOf } from './lib/core.js';
import { Icon, Logo, Seg, useTip } from './components/ui.jsx';
import Summary from './components/Summary.jsx';
import Creators from './components/Creators.jsx';
import Brands from './components/Brands.jsx';
import Sectors from './components/Sectors.jsx';
import Evidence from './components/Evidence.jsx';
import About from './components/About.jsx';
import DrawerContent from './components/Drawer.jsx';
import PreviewContent from './components/Preview.jsx';

const NAV = [['summary', 'Summary'], ['creators', 'Creators'], ['brands', 'Brand leads'], ['sectors', 'Sectors'], ['evidence', 'Evidence'], ['about', 'About the data']];
const goTo = id => document.getElementById(id).scrollIntoView();
const TEXT_FIELD = /^(INPUT|TEXTAREA|SELECT)$/;
let sharedLinkOpened = false; // a shared link opens its panel/preview once per page load (not again on remount)

/* ---------- shareable links: #p=ig&brand=Samsung or #creator=7 */
function readHash() { return new URLSearchParams(location.hash.slice(1)); }
const HASH0 = readHash();

export default function App() {
  const tip = useTip();
  const [S, setS] = useState(() => ({
    platform: HASH0.get('p') === 'ig' || HASH0.get('p') === 'yt' ? HASH0.get('p') : 'all',
    bseg: 'multi', bsector: null, bq: '', bs: { k: 'nC', d: -1 },
    cf: 'all', cq: '', cs: { k: 'a', d: -1 }, et: 'all', er: false, eb: null, ec: null, eq: '', es: { k: 'date', d: -1 },
    tables: { sector: false, month: false },
  }));
  // set({..}) or set(prev => ({..})): always merges into the latest state
  const set = useCallback(patch => setS(prev => ({ ...prev, ...(typeof patch === 'function' ? patch(prev) : patch) })), []);
  const B = useMemo(() => brandIndex(S.platform), [S.platform]);

  /* ---------- theme */
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme !== 'light');
  const toggleTheme = () => {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next; try { localStorage.setItem('opraah-theme', next); } catch (e) { /* storage blocked */ }
    setDark(d => !d);
  };

  /* ---------- drawer (brand or creator panel). Panels opened from inside a panel stack up, so Back returns to the previous one. */
  const drawerEl = useRef(null);
  const [dView, setDView] = useState(null);          // what the panel shows (kept while it slides out)
  const [dOpen, setDOpen] = useState(false);         // panel wanted open (drives hash and scroll lock)
  const [dVisible, setDVisible] = useState(false);   // not hidden
  const [dAnim, setDAnim] = useState(false);         // "open" class (slide-in)
  const [dStack, setDStack] = useState([]);
  const dRef = useRef({ open: false, view: null, stack: [], lastFocus: null, seq: 0, pendingTop: null });

  /* ---------- preview */
  const pvEl = useRef(null);
  const [pv, setPv] = useState(null);                // {list, i}
  const [pvAnim, setPvAnim] = useState(false);
  const pRef = useRef({ state: null, focus: null, pendingStep: 0 });

  const act = useMemo(() => {
    const a = {};
    a.goTo = goTo;
    a.goToAfter = (id, patch) => { flushSync(() => set(patch)); goTo(id); };
    a.openDrawer = (kind, id, opener, viaBack) => {
      tip.hide();
      const r = dRef.current;
      if (!r.open) { r.lastFocus = opener || document.activeElement; r.stack = []; }
      else if (!viaBack && r.view && !(r.view.kind === kind && r.view.id === id)) {
        const b = drawerEl.current && drawerEl.current.querySelector('.drawer-body');
        r.stack = [...r.stack, { ...r.view, top: b ? b.scrollTop : 0 }];
      }
      r.open = true; r.view = { kind, id, seq: ++r.seq };
      setDView(r.view); setDStack(r.stack); setDOpen(true); setDVisible(true);
      setTimeout(() => { const c = drawerEl.current && drawerEl.current.querySelector('.close'); if (c) c.focus(); }, 60);
    };
    a.closeDrawer = silent => {
      const r = dRef.current; if (!r.open) return;
      r.open = false; r.stack = [];
      setDOpen(false); setDAnim(false); setDStack([]);
      setTimeout(() => { if (!dRef.current.open) setDVisible(false); }, 260);
      if (!silent && r.lastFocus && document.contains(r.lastFocus)) r.lastFocus.focus({ preventScroll: true });
    };
    a.drawerBack = () => {
      const r = dRef.current, prev = r.stack[r.stack.length - 1]; if (!prev) return;
      r.stack = r.stack.slice(0, -1); r.pendingTop = prev.top || 0;
      a.openDrawer(prev.kind, prev.id, null, true);
      setTimeout(() => { const el = drawerEl.current, k = el && (el.querySelector('.drawer-head .back') || el.querySelector('.close')); if (k) k.focus(); }, 60);
    };
    a.openPreview = (list, i, opener) => {
      tip.hide();
      const r = pRef.current;
      if (!r.state) r.focus = opener || document.activeElement;
      r.state = { list, i }; setPv(r.state);
      setTimeout(() => { const c = pvEl.current && pvEl.current.querySelector('.close'); if (c) c.focus(); }, 60);
    };
    a.closePreview = silent => {
      const r = pRef.current; if (!r.state) return;
      r.state = null; setPv(null); setPvAnim(false); // unmounting the embed also stops any playing video
      if (!silent && r.focus && document.contains(r.focus)) r.focus.focus({ preventScroll: true });
    };
    a.stepPreview = d => {
      const r = pRef.current; if (!r.state) return; const j = r.state.i + d;
      if (j < 0 || j >= r.state.list.length) return;
      r.state = { list: r.state.list, i: j }; r.pendingStep = d; setPv(r.state);
    };
    a.previewToDrawer = (kind, id) => { const o = pRef.current.focus; a.closePreview(true); a.openDrawer(kind, id, o); };
    a.showEvidence = patch => {
      flushSync(() => set({ er: false, eb: null, ec: null, et: 'all', eq: '', ...patch }));
      a.closeDrawer(true); goTo('evidence');
    };
    return a;
  }, [set, tip]);

  // slide-in starts one frame after the element is shown, so the transition runs
  useEffect(() => { if (dVisible && dOpen && !dAnim) { const f = requestAnimationFrame(() => setDAnim(true)); return () => cancelAnimationFrame(f); } }, [dVisible, dOpen, dAnim]);
  useEffect(() => { if (pv && !pvAnim) { const f = requestAnimationFrame(() => setPvAnim(true)); return () => cancelAnimationFrame(f); } }, [pv, pvAnim]);
  // Back restores the earlier panel's scroll position
  useLayoutEffect(() => {
    const r = dRef.current; if (r.pendingTop == null) return;
    const b = drawerEl.current && drawerEl.current.querySelector('.drawer-body'); if (b) b.scrollTop = r.pendingTop; r.pendingTop = null;
  }, [dView]);
  // after Previous/Next, keep focus on the button that was pressed (or Close at the ends)
  useEffect(() => {
    const r = pRef.current; if (!r.pendingStep || !pvEl.current) return;
    const btn = pvEl.current.querySelector(r.pendingStep < 0 ? '[data-step="-1"]' : '[data-step="1"]'); r.pendingStep = 0;
    (btn && !btn.disabled ? btn : pvEl.current.querySelector('.close')).focus();
  }, [pv]);
  // page behind a panel or preview does not scroll
  useEffect(() => { document.body.style.overflow = dOpen || pv ? 'hidden' : ''; }, [dOpen, pv]);
  // keep the address bar in step: #p=yt&brand=Samsung&post=12
  useEffect(() => {
    const q = new URLSearchParams(); if (S.platform !== 'all') q.set('p', S.platform);
    if (dOpen && dView) q.set(dView.kind, String(dView.id));
    if (pv) q.set('post', String(pv.list[pv.i].id));
    const s = q.toString();
    try { history.replaceState(null, '', s ? '#' + s : location.pathname + location.search); } catch (e) { /* sandboxed */ }
  }, [S.platform, dOpen, dView, pv]);

  /* ---------- keyboard: Esc closes, arrows move between posts, Backspace goes back a panel, Tab stays inside dialogs */
  useEffect(() => {
    const trapTab = (box, e) => {
      const f = [...box.querySelectorAll('a[href],button:not([disabled]),iframe')]; if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    const onKey = e => {
      if (pRef.current.state) {
        if (e.key === 'Escape') { e.preventDefault(); act.closePreview(); }
        else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); act.stepPreview(e.key === 'ArrowLeft' ? -1 : 1); }
        else if (e.key === 'Tab') trapTab(pvEl.current, e);
        return;
      }
      const r = dRef.current;
      if (e.key === 'Escape' && r.open) act.closeDrawer();
      if (e.key === 'Backspace' && r.open && r.stack.length && !TEXT_FIELD.test((e.target || {}).tagName || '')) { e.preventDefault(); act.drawerBack(); }
      if (e.key === 'Tab' && r.open) trapTab(drawerEl.current, e);
    };
    addEventListener('keydown', onKey); return () => removeEventListener('keydown', onKey);
  }, [act]);

  // Instagram's embed page reports its height; size the frame to it so the post shows without a second scrollbar.
  useEffect(() => {
    const onMsg = e => {
      if (e.origin !== 'https://www.instagram.com' || !pRef.current.state || !pvEl.current) return;
      const fr = pvEl.current.querySelector('.pv-media.ig iframe'); if (!fr || e.source !== fr.contentWindow) return;
      let d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (_) { return; } }
      const ht = d && d.type === 'MEASURE' && d.details && Number(d.details.height);
      if (ht > 200 && ht < 4000) fr.style.height = Math.ceil(ht) + 'px';
    };
    addEventListener('message', onMsg); return () => removeEventListener('message', onMsg);
  }, []);

  /* ---------- nav scroll-spy */
  const [active, setActive] = useState(null);
  useEffect(() => {
    const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setActive(e.target.id); }), { rootMargin: '-35% 0px -60% 0px' });
    document.querySelectorAll('main section').forEach(s => spy.observe(s));
    return () => spy.disconnect();
  }, []);

  /* ---------- open what a shared link points at */
  useEffect(() => {
    if (sharedLinkOpened) return; sharedLinkOpened = true;
    if (HASH0.get('brand')) act.openDrawer('brand', HASH0.get('brand'));
    else if (HASH0.get('creator') && byId.has(Number(HASH0.get('creator')))) act.openDrawer('creator', Number(HASH0.get('creator')));
    const pp = POSTS.find(p => String(p.id) === HASH0.get('post')); if (pp) act.openPreview([pp], 0);
  }, [act]);

  const navClick = id => e => { e.preventDefault(); goTo(id); };
  const ctx = { S, set, B, act };
  const pvPost = pv && pv.list[pv.i];
  const pvMedia = pvPost && mediaOf(pvPost), pvIsYt = !!pvMedia && pvMedia.k === 'yt';
  return (<>
    <a className="skip" href="#main">Skip to content</a>
    <header className="topbar">
      <div className="wrap">
        <a className="brand" href="#summary" data-nav aria-label="Opraah sponsor research, back to top" onClick={navClick('summary')}>
          <Logo /><span className="brand-sep" /><span className="brand-name">50-creator archive · {fmtDate(D.meta.latestPost)}</span>
        </a>
        <nav className="nav" aria-label="Sections">
          {NAV.map(([id, label]) => <a key={id} href={'#' + id} data-nav data-sec={id} className={active === id ? 'on' : undefined} onClick={navClick(id)}>{label}</a>)}
        </nav>
        <div className="top-right">
          <Seg id="platform" label="Platform" current={S.platform} onPick={v => set({ platform: v })}
            options={[{ value: 'all', label: 'All platforms', icon: 'layers' }, { value: 'ig', label: 'Instagram', icon: 'ig' }, { value: 'yt', label: 'YouTube', icon: 'yt' }]} />
          <button className="icon-btn" id="theme" type="button" aria-label="Switch colour theme" title={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={toggleTheme}>
            <Icon name={dark ? 'sun' : 'moon'} />
          </button>
        </div>
      </div>
    </header>

    <main id="main">
      <div className="wrap">
        <Summary {...ctx} />
        <Creators {...ctx} />
        <Brands {...ctx} />
        <Sectors {...ctx} />
        <Evidence {...ctx} />
        <About {...ctx} />
      </div>
    </main>

    <footer>
      <div className="wrap">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><Logo decorative /><span>{`Sponsor research · data up to ${fmtDate(D.meta.latestPost)} · built ${D.meta.generated}`}</span></div>
        <span>Internal. Counts come from the audit sheet as supplied.</span>
      </div>
    </footer>

    <div className={'backdrop' + (dAnim ? ' open' : '')} id="backdrop" onClick={() => act.closeDrawer()} />
    <aside className={'drawer' + (dAnim ? ' open' : '')} id="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title" hidden={!dVisible} ref={drawerEl}>
      {dView ? <DrawerContent key={dView.seq} view={dView} platform={S.platform} B={B} prev={dOpen ? dStack[dStack.length - 1] : null} act={act} /> : null}
    </aside>
    <div className={'pv-back' + (pv ? ' open' : '')} id="pv-back" onClick={() => act.closePreview()} />
    <div className={'pv' + (pvIsYt ? ' is-yt' : '') + (pv && pvAnim ? ' open' : '')} id="pv" role="dialog" aria-modal="true" aria-labelledby="pv-title" hidden={!pv} ref={pvEl}>
      {pv ? <PreviewContent list={pv.list} i={pv.i} act={act} /> : null}
    </div>
  </>);
}
