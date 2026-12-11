import { useMemo } from 'react';
import { PLAT, POSTS, TYPE, byId, evRows, fmt, fmtDate, inScope, plural } from '../lib/core.js';
import { Icon, Seg, ScrollTable, SearchBox, SortHead, Thumb, previewRowClick, previewRowWarm } from './ui.jsx';

const E_COLS = [{ k: null, label: 'Post' }, { k: 'date', label: 'Date' }, { k: 'creator', label: 'Creator' }, { k: 'p', label: 'Platform' }, { k: 'brand', label: 'Brand' },
  { k: 'type', label: 'Type' }, { k: 'review', label: 'Status' }, { k: null, label: 'Evidence note' }];

function downloadCsv(S) {
  const cell = v => { v = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const head = ['Date', 'Creator', 'Handle', 'Platform', 'Channel', 'Brand', 'Brand group', 'Sector', 'Type', 'Status', 'Evidence note', 'Post URL'];
  const lines = [head.join(',')].concat(evRows(S).map(r => [r.date, byId.get(r.cid).name, r.handle, PLAT[r.p], r.channel, r.brand, r.group, r.type === 'A' ? (r.gsector || 'Unclassified') : '', TYPE[r.type], r.review ? 'Needs review' : r.rowStatus, r.note, r.url].map(cell).join(',')));
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `opraah-sponsor-evidence-${S.platform}.csv`;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export default function Evidence({ S, set, act }) {
  // recomputed only when an evidence filter changes, not on every keystroke elsewhere
  const rows = useMemo(() => evRows(S), [S.platform, S.et, S.er, S.eb, S.ec, S.eq, S.es]); // eslint-disable-line react-hooks/exhaustive-deps
  const total = useMemo(() => POSTS.filter(p => inScope(p, S.platform)).length, [S.platform]);
  return (
    <section id="evidence">
      <div className="sec-head">
        <div><h2><span className="step">4</span>Evidence</h2><p>One row per brand per post, newest first. Click any row to preview the original post without leaving the page. Use it to check a claim or export a list.</p></div>
      </div>
      <div className="card">
        <div className="toolbar">
          <Seg id="ev-type" label="Type" current={S.et} onPick={v => set({ et: v })}
            options={[{ value: 'all', label: 'All types' }, { value: 'A', label: 'Brand deals' }, { value: 'B', label: 'Own brand' }]} />
          <button className="toggle" id="ev-review" type="button" aria-pressed={String(S.er)} onClick={() => set(prev => ({ er: !prev.er }))}><span className="track" />Needs review only</button>
          <span id="ev-chips" style={{ display: 'contents' }}>
            {S.eb ? <span className="filter-chip">{`Brand: ${S.eb}`}<button type="button" aria-label="Remove brand filter" onClick={() => set({ eb: null })}><Icon name="x" /></button></span> : null}
            {S.ec ? <span className="filter-chip">{`Creator: ${byId.get(S.ec).name}`}<button type="button" aria-label="Remove creator filter" onClick={() => set({ ec: null })}><Icon name="x" /></button></span> : null}
          </span>
          <span className="grow" />
          <SearchBox id="ev-search" srLabel="Search evidence" placeholder="Search brand, creator, note" value={S.eq} onChange={v => set({ eq: v })} />
          <button className="btn primary" id="ev-csv" type="button" onClick={() => downloadCsv(S)}><Icon name="download" />Download CSV</button>
        </div>
        <ScrollTable scrollId="ev-scroll" maxHeight="min(70vh,680px)" tableId="ev-table" label="Sponsored post evidence" deps={[rows.length, S.platform, S.es, S.et, S.er, S.eb, S.ec, S.eq]}>
          <SortHead cols={E_COLS} st={S.es} onSort={key => set({ es: { k: key, d: S.es.k === key ? -S.es.d : (key === 'date' || key === 'review' ? -1 : 1) } })} />
          <tbody>
            {rows.length ? rows.map((r, i) => {
              const c = byId.get(r.cid);
              return (
                <tr key={r.id} className="clickable pv-row" onPointerEnter={previewRowWarm(rows, i)} onClick={previewRowClick(act.openPreview, rows, i)}>
                  <td style={{ paddingTop: 8, paddingBottom: 8 }}><Thumb p={r} list={rows} i={i} cls="sm" onOpen={act.openPreview} /></td>
                  <td style={{ whiteSpace: 'nowrap' }} className={r.date ? '' : 'muted'}>{fmtDate(r.date)}</td>
                  <td><button className="link-btn" type="button" style={{ fontSize: 14, color: 'var(--text)', textDecorationColor: 'transparent', textAlign: 'left', whiteSpace: 'nowrap' }}
                    onClick={e => act.openDrawer('creator', c.id, e.currentTarget)}>{c.name}</button></td>
                  <td><span className="plat" title={r.p === 'yt' ? `${r.channel} (${r.role})` : r.handle}><Icon name={r.p} /><span>{r.p === 'yt' ? r.channel : 'Instagram'}</span></span></td>
                  <td className="strong" style={{ maxWidth: 240 }}>{r.brand}</td>
                  <td><span className="type"><span className={'dot ' + r.type.toLowerCase()} />{TYPE[r.type] || r.type}</span></td>
                  <td>{r.review ? <span className="pill warn"><Icon name="warn" />Needs review</span> : <span className="pill ok"><Icon name="check" />{r.rowStatus === 'VERIFIED_LINK_REAUDIT' ? 'Re-audited' : 'Verified link'}</span>}</td>
                  <td className="note-cell">{r.note ? <div title={r.note}>{r.note}</div> : <span className="muted">—</span>}</td>
                </tr>
              );
            }) : <tr><td colSpan={E_COLS.length} className="empty">No rows match these filters.</td></tr>}
          </tbody>
        </ScrollTable>
        <div className="count-line"><span id="ev-count">{`Showing ${fmt(rows.length)} of ${plural(total, 'row')}`}</span><span>Scroll inside the table for more</span></div>
      </div>
    </section>
  );
}
