import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ICONS, fmt, mediaOf, thumbUrl, kindLabel, byId, platsOf, plural, warmInstagram } from '../lib/core.js';

/* Icons are static SVG constants (never data), so rendering them as HTML is safe. */
export function Icon({ name, cls = '' }) {
  return <span className={'ico ' + cls} aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] }} />;
}

export function Logo({ decorative }) {
  const a11y = decorative ? { 'aria-hidden': 'true' } : { role: 'img', 'aria-label': 'Opraah' };
  return (
    <svg className="logo" viewBox="0 0 90.137 25.671" {...a11y}>
      <path d="M 0 12.274 C 0 6.199 4.789 1.273 10.697 1.273 C 16.605 1.273 21.394 6.199 21.394 12.274 C 21.394 18.35 16.605 23.275 10.697 23.275 C 4.789 23.275 0 18.35 0 12.274 Z" fill="#FF5E00" />
      <path d="M 33.575 11.016 C 33.575 14.972 30.902 18.369 27.084 19.835 L 27.084 25.671 L 22.857 25.671 L 22.857 1.42 C 28.778 1.42 33.576 5.716 33.576 11.016 Z" fill="#FF5E00" />
      <path d="M 43.837 8.13 C 43.329 7.915 42.789 7.822 42.22 7.822 C 40.273 7.822 38.416 8.745 38.416 11.918 L 38.416 19.556 L 35.571 19.556 L 35.571 4.896 L 38.416 4.896 L 38.416 7.915 L 38.715 7.915 C 39.194 5.821 40.961 4.896 42.938 4.896 C 43.417 4.896 43.956 4.958 44.466 5.081 Z M 51.144 4.619 C 55.427 4.619 56.175 7.915 56.175 7.915 L 56.445 7.915 L 56.445 4.896 L 59.32 4.896 L 59.32 19.556 L 56.445 19.556 L 56.445 16.445 L 56.175 16.445 C 56.175 16.445 55.427 19.833 51.144 19.833 C 47.19 19.833 44.585 16.784 44.585 12.195 C 44.585 7.605 47.19 4.618 51.144 4.618 Z M 51.952 16.877 C 54.648 16.877 56.445 14.999 56.445 12.196 C 56.445 9.393 54.648 7.484 51.952 7.484 C 49.257 7.484 47.43 9.362 47.43 12.196 C 47.43 15.029 49.228 16.877 51.952 16.877 Z M 67.196 4.619 C 71.479 4.619 72.228 7.915 72.228 7.915 L 72.497 7.915 L 72.497 4.896 L 75.372 4.896 L 75.372 19.556 L 72.497 19.556 L 72.497 16.445 L 72.228 16.445 C 72.228 16.445 71.479 19.833 67.196 19.833 C 63.243 19.833 60.637 16.784 60.637 12.195 C 60.637 7.605 63.243 4.618 67.196 4.618 Z M 68.005 16.877 C 70.7 16.877 72.497 14.999 72.497 12.196 C 72.497 9.393 70.7 7.484 68.005 7.484 C 65.31 7.484 63.483 9.362 63.483 12.196 C 63.483 15.029 65.28 16.877 68.005 16.877 Z M 90.137 19.557 L 87.262 19.557 L 87.262 11.919 C 87.262 8.469 85.345 7.422 83.398 7.422 C 81.451 7.422 79.534 8.746 79.534 11.919 L 79.534 19.557 L 76.69 19.557 L 76.69 0 L 79.534 0 L 79.534 7.916 L 79.833 7.916 C 80.312 5.822 82.35 4.62 84.326 4.62 C 87.201 4.62 90.136 6.498 90.136 11.642 L 90.136 19.558 Z" fill="currentColor" />
    </svg>
  );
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
