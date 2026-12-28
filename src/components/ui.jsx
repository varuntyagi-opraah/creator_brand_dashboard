import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import './wordmark.css';
import './fit-score.css';
import { ICONS, fmt, mediaOf, thumbUrl, kindLabel, byId, platsOf, plural, warmInstagram } from '../lib/core.js';

/* Icons are static SVG constants (never data), so rendering them as HTML is safe. */
export function Icon({ name, cls = '' }) {
  return <span className={'ico ' + cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] }} />;
}

export function FitScore({ match }) {
  if (match?.score == null) return null;
  const label = `Fit score ${match.score}%`;
  return <span className="fit-score" role="meter" aria-label="Fit score"
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={match.score} aria-valuetext={`${match.score}%`}
    style={{ '--fit-fill': `${match.score}%` }}
    title={match.reason ? `${label} · ${match.reason}` : label}>{match.score}%</span>;
}

export function Logo({ decorative }) {
  return <span className="logo" role={decorative ? undefined : 'img'}
    aria-label={decorative ? undefined : 'Opraah'} aria-hidden={decorative || undefined} />;
}

/* Segmented control: one row of pill buttons, the picked one filled. */
export function Seg({ id, label, options, current, onPick }) {
  return (
    <div className="seg" id={id} role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={String(o.value === current)} onClick={() => onPick(o.value)}>
          {o.icon ? <Icon name={o.icon} /> : null}{o.label}{o.count != null ? <span className="count">{fmt(o.count)}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function SortHead({ cols, st, onSort }) {
  return (
    <thead><tr>
      {cols.map((c, i) => {
        const on = c.k && st.k === c.k;
        return (
          <th key={i} className={(c.num ? 'num ' : '') + (c.cls || '')} aria-sort={on ? (st.d > 0 ? 'ascending' : 'descending') : undefined} scope="col">
            {c.k ? <button className="th-btn" type="button" onClick={() => onSort(c.k)}>{c.label}<span className="sort-ind">{on ? (st.d > 0 ? '↑' : '↓') : ''}</span></button> : c.label}
          </th>
        );
      })}
    </tr></thead>
  );
}

/* Search box: typing is debounced 120ms; a reset from outside (value changed by someone else) clears the box. */
export function SearchBox({ id, srLabel, placeholder, value, onChange }) {
  const [text, setText] = useState(value);
  const committed = useRef(value), timer = useRef(null), input = useRef(null);
  useEffect(() => { if (value !== committed.current) { committed.current = value; setText(value); } }, [value]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const commit = v => { committed.current = v; onChange(v); };
  return (
    <label className={'search' + (text ? ' has' : '')}>
      <span className="sr">{srLabel}</span><Icon name="search" />
      <input ref={input} id={id} type="search" placeholder={placeholder} autoComplete="off" value={text}
        onChange={e => { const v = e.target.value; setText(v); clearTimeout(timer.current); timer.current = setTimeout(() => commit(v), 120); }} />
      <button className="clear" type="button" aria-label="Clear search" onClick={() => { clearTimeout(timer.current); setText(''); commit(''); input.current.focus(); }}><Icon name="x" /></button>
    </label>
  );
}

/* Table in a scroll box with a fade at the bottom while there is more to scroll. */
export function ScrollTable({ scrollId, maxHeight, tableId, label, deps, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const sc = ref.current, wrap = sc.parentElement;
    const upd = () => wrap.classList.toggle('more', sc.scrollHeight - sc.scrollTop - sc.clientHeight > 4);
    upd(); sc.addEventListener('scroll', upd, { passive: true });
    const ro = new ResizeObserver(upd); ro.observe(sc);
    return () => { sc.removeEventListener('scroll', upd); ro.disconnect(); };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="scroll-wrap"><div className="scroller" id={scrollId} ref={ref} style={{ maxHeight }}>
      <table id={tableId} aria-label={label}>{children}</table>
    </div></div>
  );
}

/* ---------- tooltip (one shared box that follows the pointer) */
const TipCtx = createContext(null);
export const useTip = () => useContext(TipCtx);
export function TipProvider({ children }) {
  const box = useRef(null), owner = useRef(null), pos = useRef(null);
  const [content, setContent] = useState(null);
  const place = () => {
    const el = box.current; if (!el || !pos.current) return;
    const { x, y } = pos.current, r = el.getBoundingClientRect(); let L = x + 14, T = y + 16;
    if (L + r.width > innerWidth - 8) L = x - r.width - 14;
    if (T + r.height > innerHeight - 8) T = y - r.height - 12;
    el.style.transform = `translate(${Math.max(8, L)}px,${Math.max(8, T)}px)`;
  };
  useLayoutEffect(place, [content]);
  const api = useRef(null);
  if (!api.current) api.current = {
    hide: () => { owner.current = null; pos.current = null; setContent(null); },
    bind: (key, build) => ({
      onPointerMove: e => { pos.current = { x: e.clientX, y: e.clientY }; if (owner.current !== key) { owner.current = key; setContent(build()); } else place(); },
      onPointerLeave: () => api.current.hide(),
      onFocus: e => { const r = e.currentTarget.getBoundingClientRect(); pos.current = { x: r.left + r.width / 2, y: r.top - 8 }; owner.current = key; setContent(build()); },
      onBlur: () => api.current.hide(),
    }),
  };
  useEffect(() => { const h = () => api.current.hide(); addEventListener('scroll', h, { passive: true }); return () => removeEventListener('scroll', h); }, []);
  return (
    <TipCtx.Provider value={api.current}>
      {children}
      <div className="tip" id="tip" role="tooltip" hidden={!content} ref={box}>{content}</div>
    </TipCtx.Provider>
  );
}
export const TipRow = ({ cls, val, label }) => <div className="tip-row"><span className={'k ' + cls} /><strong>{val}</strong><span>{label}</span></div>;

/* ---------- small pieces */
export const AvStack = ({ cs, max = 4 }) => <span className="avs" aria-hidden="true">{cs.slice(0, max).map(x => <span key={x.c.id} className="avatar">{x.c.initials}</span>)}</span>;

export function CovCell({ c, platform }) {
  const LBL = { complete: ['check', 'Complete', 'ok'], reaudited: ['refresh', 'Re-audited', 'ok'], missing: ['warn', 'No posts returned', 'warn'],
    mismatch: ['warn', 'Wrong account', 'warn'], unavailable: ['warn', 'Account unavailable', 'warn'], partial: ['warn', `Only ${c.ig ? c.ig.scanned : 0} posts`, 'warn'] };
  const ps = platsOf(platform), out = [];
  if (ps.includes('ig') && c.ig) { const [i, l, cls] = LBL[c.ig.cov];
    out.push(<span key="ig" className={'pill ' + cls} title={'Source status: ' + c.ig.status}>{platform === 'all' ? <span className="pill-plat">IG</span> : null}<Icon name={i} />{l}</span>); }
  if (ps.includes('yt') && c.yt) out.push(<span key="yt" className="pill ok" title={c.yt.channels.map(x => x.name).join(', ')}>{platform === 'all' ? <span className="pill-plat">YT</span> : null}<Icon name="check" />{plural(c.yt.channels.length, 'channel')}</span>);
  return <div className="cov">{out}</div>;
}

export function ThinBar({ m }) {
  if (!m.scanned) return <div className="thinbar"><i className="c" style={{ flex: 1, opacity: 0.5 }} /></div>;
  return <div className="thinbar" aria-hidden="true">{[['a', m.a], ['b', m.b], ['c', m.c]].filter(x => x[1] > 0).map(([k, v]) => <i key={k} className={k} style={{ flex: `${v} 0 0px` }} />)}</div>;
}

/* Post thumbnail button: opens the preview. A missing or failed image shows the platform icon instead. */
export function Thumb({ p, list, i, cls = '', onOpen }) {
  const m = mediaOf(p), c = byId.get(p.cid);
  const [failed, setFailed] = useState(false);
  return (
    <button className={'thumb ' + cls + (m ? '' : ' none') + (failed ? ' failed' : '')} type="button" title="Preview this post"
      aria-label={`Preview ${kindLabel(p, m)}: ${p.group || p.brand}, ${c.name}`} onClick={e => onOpen(list, i, e.currentTarget)}
      onPointerEnter={() => warmInstagram(p)} onFocus={() => warmInstagram(p)}>
      {m && !failed ? <img alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" src={thumbUrl(m)} onError={() => setFailed(true)} /> : null}
      <Icon name={p.p} cls="badge" /><span className="eye">Preview</span>
    </button>
  );
}

/* Clicking anywhere on a post row (not just its thumbnail) opens the preview; buttons/links inside keep their own action. */
export const previewRowWarm = (list, i) => () => warmInstagram(list[i]);
export const previewRowClick = (onOpen, list, i) => e => {
  if (e.target.closest('button, a') || String(getSelection() || '')) return;
  onOpen(list, i, e.currentTarget.querySelector('.thumb'));
};
