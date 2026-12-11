import { useMemo } from 'react';
import { CREATORS, C_FILTERS, creatorBrands, fmt, fmtPct, platsOf, plural, scopeText, scoped } from '../lib/core.js';
import { CovCell, Seg, ScrollTable, SearchBox, SortHead, ThinBar, TipRow, useTip } from './ui.jsx';

const C_COLS = [{ k: 'name', label: 'Creator' }, { k: 'a', label: 'Brand deals', num: true },
  { k: 'b', label: 'Own brand', num: true }, { k: 'share', label: 'Sponsored share', num: true },
  { k: null, label: 'Top brands' }, { k: null, label: 'Coverage' }];

export default function Creators({ S, set, act }) {
  const tip = useTip();
  const { rows, counts } = useMemo(() => {
    const q = S.cq.trim().toLowerCase();
    const base = CREATORS.map(c => ({ c, m: scoped(c, S.platform), brands: creatorBrands(c.id, S.platform) })).filter(x => !q || x.c.search.includes(q));
    const f = C_FILTERS.find(x => x.value === S.cf);
    const { k, d } = S.cs;
    const val = x => k === 'id' ? x.c.id : k === 'name' ? x.c.name.toLowerCase() : k === 'share' ? x.m.share : x.m[k];
    const rows = base.filter(x => f.test(x.c, x.m, S.platform))
      .sort((x, y) => { const A = val(x), B = val(y); return (A < B ? -1 : A > B ? 1 : 0) * d || (y.m.a - x.m.a) || x.c.id - y.c.id; });
    const counts = C_FILTERS.map(f => base.filter(x => f.test(x.c, x.m, S.platform)).length);
    return { base, rows, counts };
  }, [S.platform, S.cq, S.cf, S.cs]);
  const plats = platsOf(S.platform);
  return (
    <section id="creators">
      <div className="sec-head">
        <div><h2><span className="step">1</span>Creators brands want most</h2>
          <p>All 50 creators, sorted by brand deals. Click a column to sort, or a creator to see every sponsored post.</p></div>
      </div>
      <div className="card">
        <div className="toolbar">
          <Seg id="creator-filter" label="Filter creators" current={S.cf} onPick={v => set({ cf: v })}
            options={C_FILTERS.map((f, n) => ({ value: f.value, label: f.label, count: counts[n] }))} />
          <span className="grow" />
          <SearchBox id="creator-search" srLabel="Search creators" placeholder="Search creator or handle" value={S.cq} onChange={v => set({ cq: v })} />
        </div>
        <ScrollTable scrollId="creator-scroll" maxHeight="min(66vh,640px)" tableId="creator-table" label="Creators" deps={[rows.length, S.platform, S.cs, S.cf, S.cq]}>
          <SortHead cols={C_COLS} st={S.cs} onSort={key => set({ cs: { k: key, d: S.cs.k === key ? -S.cs.d : (key === 'name' || key === 'id' ? 1 : -1) } })} />
          <tbody>
            {rows.length ? rows.map(({ c, m, brands }) => {
              const shown = brands.slice(0, 2);
              const handle = plats.includes('ig') && c.ig ? c.ig.handle : (c.yt ? c.yt.channels[0].handle : '');
              const open = e => act.openDrawer('creator', c.id, e.currentTarget);
              return (
                <tr key={c.id} className="clickable" tabIndex={0} aria-label={`${c.name}: open details`} onClick={open}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } }}>
                  <td><div className="who"><span className="avatar">{c.initials}</span>
                    <div style={{ minWidth: 0 }}><div className="who-name">{c.name}</div><div className="who-handle">{handle || ' '}</div></div></div></td>
                  <td className={'num' + (m.a ? ' strong' : ' zero')}>{fmt(m.a)}</td>
                  <td className={'num' + (m.b ? '' : ' zero')}>{fmt(m.b)}</td>
                  <td {...tip.bind('cshare' + c.id + S.platform, () => [
                    <div key="t" className="tip-title">{`${c.name}${scopeText(S.platform)}`}</div>,
                    <TipRow key="a" cls="a" val={fmt(m.a)} label="Brand deals" />, <TipRow key="b" cls="b" val={fmt(m.b)} label="Own brand" />,
                    <TipRow key="c" cls="c" val={fmt(m.c)} label="Not sponsored" />, <div key="s" className="tip-sub">{`of ${fmt(m.scanned)} posts scanned`}</div>])}>
                    <div className="share"><ThinBar m={m} /><b className={m.scanned ? '' : 'zero'}>{m.scanned ? fmtPct(m.sp, m.scanned) : 'No data'}</b></div>
                  </td>
                  <td><div className="chips one">
                    {shown.length ? shown.map(([g, e]) => <span key={g} className="chip" title={g}><span className={'dot ' + (e.a ? 'a' : 'b')} />{g}</span>) : <span className="muted">—</span>}
                    {brands.length > 2 ? <span className="chip" title={brands.slice(2).map(b => b[0]).join(', ')}>{`+${brands.length - 2}`}</span> : null}
                  </div></td>
                  <td><CovCell c={c} platform={S.platform} /></td>
                </tr>
              );
            }) : <tr><td colSpan={C_COLS.length} className="empty">No creators match. Clear the search or pick another filter.</td></tr>}
          </tbody>
        </ScrollTable>
        <div className="count-line"><span id="creator-count">{rows.length === CREATORS.length ? `Showing all ${CREATORS.length} creators` : `Showing ${plural(rows.length, 'creator')} of ${CREATORS.length}`}</span><span>Scroll inside the table for more</span></div>
      </div>
    </section>
  );
}

