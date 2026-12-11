import { useMemo } from 'react';
import { ACTIVE_DAYS, fmt, fmtDate, initials, plural } from '../lib/core.js';
import { AvStack, Icon, Seg, ScrollTable, SearchBox, SortHead } from './ui.jsx';

const B_COLS = [{ k: 'name', label: 'Brand' }, { k: 'sector', label: 'Sector' }, { k: 'nC', label: 'Creators', num: true }, { k: null, label: 'Who they worked with' },
  { k: 'nP', label: 'Posts', num: true }, { k: null, label: 'Platforms' }, { k: 'latest', label: 'Latest post' }];
const SEGS = { multi: g => g.nC >= 2, active: g => g.active, all: () => true };

export default function Brands({ S, set, B, act }) {
  const rows = useMemo(() => {
    let rows = B.filter(SEGS[S.bseg]);
    if (S.bsector) rows = rows.filter(g => (g.sector || 'Unclassified') === S.bsector);
    const q = S.bq.trim().toLowerCase();
    if (q) rows = rows.filter(g => (g.name + ' ' + [...g.raw].join(' ') + ' ' + (g.sector || 'unclassified')).toLowerCase().includes(q));
    const { k, d } = S.bs;
    const val = g => k === 'name' ? g.name.toLowerCase() : k === 'sector' ? (g.sector || '~').toLowerCase() : g[k];
    return rows.sort((x, y) => { const A = val(x), Bv = val(y); return (A < Bv ? -1 : A > Bv ? 1 : 0) * d || y.nC - x.nC || y.nP - x.nP || y.latest.localeCompare(x.latest) || x.name.localeCompare(y.name); });
  }, [B, S.bseg, S.bsector, S.bq, S.bs]);
  const segCounts = useMemo(() => ({ multi: B.filter(SEGS.multi).length, active: B.filter(SEGS.active).length }), [B]);
  return (
    <section id="brands">
      <div className="sec-head">
        <div><h2><span className="step">2</span>Brand leads</h2>
          <p>Brands that sponsored these creators, with who they worked with and when. Click a brand to see its creators and every post.</p></div>
      </div>
      <div className="card">
        <div className="toolbar">
          <Seg id="brand-seg" label="Which brands" current={S.bseg} onPick={v => set({ bseg: v })}
            options={[{ value: 'multi', label: '2+ creators', count: segCounts.multi },
              { value: 'active', label: `Active last ${ACTIVE_DAYS} days`, count: segCounts.active }, { value: 'all', label: 'All brands', count: B.length }]} />
          <span id="brand-chips" style={{ display: 'contents' }}>
            {S.bsector ? <span className="filter-chip">{`Sector: ${S.bsector}`}
              <button type="button" aria-label="Remove sector filter" onClick={() => set({ bsector: null })}><Icon name="x" /></button></span> : null}
          </span>
          <span className="grow" />
          <SearchBox id="brand-search" srLabel="Search brands" placeholder="Search brand or sector" value={S.bq} onChange={v => set({ bq: v })} />
        </div>
        <ScrollTable scrollId="brand-scroll" maxHeight="min(64vh,600px)" tableId="brand-table" label="Brand leads" deps={[rows.length, S.platform, S.bs, S.bseg, S.bsector, S.bq]}>
          <SortHead cols={B_COLS} st={S.bs} onSort={key => set({ bs: { k: key, d: S.bs.k === key ? -S.bs.d : (key === 'name' || key === 'sector' ? 1 : -1) } })} />
          <tbody>
            {rows.length ? rows.map(g => {
              const names = g.creators.slice(0, 2).map(x => x.c.name), more = g.creators.length - names.length;
              const open = e => act.openDrawer('brand', g.name, e.currentTarget);
              return (
                <tr key={g.name} className="clickable" tabIndex={0} aria-label={`${g.name}: open details`} onClick={open}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } }}>
                  <td><div className="who"><span className="avatar sq">{initials(g.name) || '?'}</span>
                    <div style={{ minWidth: 0 }}><div className="who-name">{g.name}</div>
                      {g.reviewOnly ? <span className="pill warn" title={'Every row for this brand is marked "needs review" in the source'}><Icon name="warn" />Needs review</span> : null}</div></div></td>
                  <td><span className={'sector' + (g.sector ? '' : ' muted')}>{g.sector || 'Unclassified'}</span></td>
                  <td className="num strong">{fmt(g.nC)}</td>
                  <td><div className="who" style={{ gap: 10 }}><AvStack cs={g.creators} />
                    <span className="who-handle" style={{ color: 'var(--text-2)', fontSize: 13.5 }}>{names.join(', ') + (more > 0 ? ` +${more}` : '')}</span></div></td>
                  <td className="num">{fmt(g.nP)}</td>
                  <td><div className="plats">
                    {g.ig.size ? <span title="Instagram posts"><Icon name="ig" />{fmt(g.ig.size)}</span> : null}
                    {g.yt.size ? <span title="YouTube videos"><Icon name="yt" />{fmt(g.yt.size)}</span> : null}
                  </div></td>
                  <td>{g.active ? <span className="recent" title={`Within the last ${ACTIVE_DAYS} days of the data`}><i />{fmtDate(g.latest)}</span> : <span className="muted">{fmtDate(g.latest)}</span>}</td>
                </tr>
              );
            }) : <tr><td colSpan={B_COLS.length} className="empty">No brands match. Clear the search or pick another filter.</td></tr>}
          </tbody>
        </ScrollTable>
        <div className="count-line"><span id="brand-count">{`Showing ${plural(rows.length, 'brand')} of ${fmt(B.length)}`}</span><span>Scroll inside the table for more</span></div>
      </div>
    </section>
  );
}
