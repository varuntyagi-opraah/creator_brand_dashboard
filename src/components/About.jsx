import { useMemo } from 'react';
import { CREATORS, D, GAP, MON, PLAT, POSTS, SECTOR_OF, byId, fmt, fmtDate, fmtPct, inScope, listText, monthKeys, platsOf, plural } from '../lib/core.js';
import { Icon, TipRow, useTip } from './ui.jsx';

function Monthly({ S }) {
  const tip = useTip();
  const { data, older, olderFrom } = useMemo(() => {
    const keys = monthKeys(12), idx = new Map(keys.map((k, i) => [k, i])), uniq = new Map();
    POSTS.forEach(p => { if (!inScope(p, S.platform) || !p.date) return; const id = p.p + '|' + p.url; const u = uniq.get(id);
      if (!u) uniq.set(id, { m: p.date.slice(0, 7), t: p.type }); else if (p.type === 'A') u.t = 'A'; });
    const data = keys.map(k => ({ k, a: 0, b: 0 })); let older = 0, olderFrom = null;
    uniq.forEach(u => { const i = idx.get(u.m); if (i == null) { older++; if (!olderFrom || u.m < olderFrom) olderFrom = u.m; return; } data[i][u.t === 'A' ? 'a' : 'b']++; });
    return { data, older, olderFrom };
  }, [S.platform]);
  const label = k => { const [y, m] = k.split('-').map(Number); return `${MON[m - 1]} ${y}`; };
  const note = <p className="foot-note">{`Most evidence is from the last three months because each account was sampled by its latest 30 posts; older months are under-counted, not quieter.` +
    (older ? ` ${plural(older, 'earlier sponsored post')} (from ${label(olderFrom)}) ${older === 1 ? 'is' : 'are'} not shown.` : '')}</p>;
  if (S.tables.month) {
    return (<>
      <div className="tbl-view scroller" style={{ maxHeight: 260 }}><table>
        <thead><tr>{['Month', 'Brand deals', 'Own brand', 'Total'].map((t, i) => <th key={t} className={i ? 'num' : undefined}>{t}</th>)}</tr></thead>
        <tbody>{data.slice().reverse().map(d => <tr key={d.k}><td>{label(d.k)}</td><td className="num">{fmt(d.a)}</td><td className="num">{fmt(d.b)}</td><td className="num strong">{fmt(d.a + d.b)}</td></tr>)}</tbody>
      </table></div>{note}
    </>);
  }
  const max = Math.max(1, ...data.map(d => d.a + d.b));
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200].find(s => max / s <= 4) || 500;
  const yMax = Math.ceil(max / step) * step, H = 190;
  const grid = []; for (let v = 0; v <= yMax; v += step) grid.push(<div key={v} className={'gridline' + (v === 0 ? ' base' : '')} style={{ bottom: `${v / yMax * 100}%` }}><span>{fmt(v)}</span></div>);
  const peak = data.reduce((m, d, i) => (d.a + d.b) > (data[m].a + data[m].b) ? i : m, 0);
  return (<>
    <div className="colchart">
      <div className="plot" style={{ height: H }}>{grid}
        <div className="cols">{data.map((d, i) => {
          const t = d.a + d.b, gap = d.a && d.b ? 2 : 0;
          return (
            <div key={d.k} className="slot" tabIndex={0} aria-label={`${label(d.k)}: ${d.a} brand deals, ${d.b} own brand`}
              {...tip.bind('month' + d.k + S.platform, () => [<div key="t" className="tip-title">{label(d.k)}</div>, <TipRow key="a" cls="a" val={fmt(d.a)} label="Brand deals" />,
                <TipRow key="b" cls="b" val={fmt(d.b)} label="Own brand" />, <div key="s" className="tip-sub">{`${fmt(t)} sponsored posts`}</div>])}>
              <div className="stack">{d.a ? <i className="a" style={{ height: H * d.a / yMax }} /> : null}{d.b ? <i className="b" style={{ height: Math.max(1, H * d.b / yMax - gap) }} /> : null}</div>
              {t > 0 && (i === peak || i === data.length - 1) ? <span className="cap" style={{ bottom: H * t / yMax + 6 }}>{fmt(t)}</span> : null}
            </div>
          );
        })}</div>
      </div>
      <div className="xaxis">{data.map((d, i) => { const [y, m] = d.k.split('-').map(Number); return <span key={d.k}>{MON[m - 1]}{(i === 0 || m === 1) ? <b>{String(y)}</b> : null}</span>; })}</div>
    </div>
    <div className="legend"><span><span className="sw a" />Brand deals</span><span><span className="sw b" />Own brand</span></div>
    {note}
  </>);
}

export default function About({ S, set, act }) {
  const plats = platsOf(S.platform);
  const t = { ig: { sc: 0, a: 0, b: 0, n: 0 }, yt: { sc: 0, a: 0, b: 0, n: 0 } };
  CREATORS.forEach(c => { if (c.ig) { t.ig.sc += c.ig.scanned; t.ig.a += c.ig.a; t.ig.b += c.ig.b; if (c.ig.scanned) t.ig.n++; }
    if (c.yt) { t.yt.sc += c.yt.scanned; t.yt.a += c.yt.a; t.yt.b += c.yt.b; t.yt.n += c.yt.channels.length; } });
  const ex = D.meta.excludedStories || [];
  const exBy = [...new Set(ex.map(x => `${x.creator.split(' (')[0]} × ${x.brand.split(' - ')[0]}`))];
  const gaps = CREATORS.filter(c => c.ig && GAP.has(c.ig.cov));
  const small = CREATORS.flatMap(c => ((c.yt && c.yt.channels) || []).filter(x => x.scanned < 30).map(x => ({ c, x })));
  const rev = POSTS.filter(p => inScope(p, S.platform) && p.review), byC = new Map();
  rev.forEach(p => byC.set(p.cid, (byC.get(p.cid) || []).concat(p)));
  const nSect = new Set(SECTOR_OF.values()).size;
  return (
    <section id="about">
      <div className="sec-head">
        <div><h2>About the data</h2><p>How the sample was collected, what is missing, and which rows to confirm before quoting them to a brand.</p></div>
      </div>
      <div className="grid">
        <div className="card span-4">
          <div className="card-head"><div><h3>What was scanned</h3><p>Latest 30 posts per Instagram account and latest 30 uploads per YouTube channel.</p></div></div>
          <div className="stat-list" id="scanned">
            {plats.flatMap(k => [
              <div key={k + '1'}><span><Icon name={k} />{`${PLAT[k]} ${k === 'ig' ? 'posts' : 'uploads'} scanned`}</span><b>{`${fmt(t[k].sc)} from ${plural(t[k].n, k === 'ig' ? 'account' : 'channel')}`}</b></div>,
              <div key={k + '2'}><span style={{ paddingLeft: 23 }}>Brand deals / own brand</span><b>{`${fmtPct(t[k].a, t[k].sc)} / ${fmtPct(t[k].b, t[k].sc)}`}</b></div>])}
          </div>
          <p className="foot-note" id="stories-note">{'Instagram stories and Highlights are not included: only feed posts, reels and videos count.'
            + (ex.length ? ` ${plural(ex.length, 'Highlight row')} in the sheet (${listText(exBy)}) ${ex.length === 1 ? 'is' : 'are'} left out of every number here; the sheet itself is unchanged.` : '')}</p>
        </div>
        <div className="card span-8">
          <div className="card-head">
            <div><h3>How recent the evidence is</h3><p>Unique sponsored posts per month, last 12 months of the data.</p></div>
            <div><button className="link-btn" data-table-toggle="month" onClick={() => set(prev => ({ tables: { ...prev.tables, month: !prev.tables.month } }))}>{S.tables.month ? 'View as chart' : 'View as table'}</button></div>
          </div>
          <div id="month"><Monthly S={S} /></div>
        </div>
        <div className="card span-6" id="gaps">
          {plats.includes('ig') ? <>
            <div className="card-head"><div><h3>{`Instagram gaps: ${gaps.length} creators`}</h3><p>Posts could not be read for these accounts, so their numbers are incomplete.</p></div></div>
            {gaps.map(c => <div key={c.id} className="gap-row"><Icon name="warn" /><div><b>{c.name}</b>{' '}<span className="muted">{c.ig.handle}</span><div>{c.ig.status}</div></div></div>)}
          </> : null}
          {plats.includes('yt') ? <>
            <div className="card-head" style={plats.length > 1 ? { marginTop: 22 } : undefined}><div><h3>YouTube</h3>
              <p>{`All ${t.yt.n} channels were read.${small.length ? ' These have fewer than 30 uploads:' : ''}`}</p></div></div>
            {small.map(({ c, x }) => <div key={c.id + x.handle} className="gap-row"><Icon name="yt" cls="muted" /><div><b>{x.name}</b>{' '}<span className="muted">{`(${c.name})`}</span><div>{`${x.scanned} uploads in the sample`}</div></div></div>)}
          </> : null}
        </div>
        <div className="card span-6" id="review">
          <div className="card-head"><div><h3>{`Rows to double-check: ${rev.length}`}</h3><p>Low confidence in the source, or the brand is not named. Do not quote these to a brand as confirmed deals.</p></div></div>
          <div className="mini-list">
            {[...byC].sort((x, y) => y[1].length - x[1].length).map(([cid, ps]) => { const c = byId.get(cid);
              return (
                <button key={cid} className="mini-row" type="button" onClick={() => act.showEvidence({ er: true, ec: cid })}>
                  <span className="avatar">{c.initials}</span><span className="grow">{c.name}<span className="muted">{' · ' + [...new Set(ps.map(p => p.group || 'brand not named'))].slice(0, 2).join(', ')}</span></span>
                  <span className="muted">{plural(ps.length, 'row')}</span><Icon name="chev" cls="muted" />
                </button>
              ); })}
          </div>
          {rev.length ? <button className="btn" type="button" style={{ marginTop: 14 }} onClick={() => act.showEvidence({ er: true })}>Show all in Evidence</button> : null}
        </div>
        <div className="card span-12">
          <div className="card-head"><div><h3>How to read this</h3></div></div>
          <dl className="defs">
            <div><dt><span className="sw a" />Brand deal</dt><dd>The post promotes an outside brand: paid-partnership flag, ad disclosure, sponsor read, code or brand link.</dd></div>
            <div><dt><span className="sw b" />Own brand</dt><dd>The creator's own product, show, course, book, tour or merch. Not counted as a brand lead.</dd></div>
            <div><dt><Icon name="warn" cls="warn-ico" />Needs review</dt><dd>Low-confidence row or brand not named in the source. Check the post before quoting it as a deal.</dd></div>
            <div><dt>Sectors</dt><dd id="sector-def">{`${nSect} sectors from the knowledge base's brand-sector list (${D.meta.sectorFiles.join(' + ')}). Brands not on it show as "Unclassified" rather than guessed.`}</dd></div>
            <div><dt>Counting</dt><dd>A YouTube video naming several brands has one row per brand. Creator totals add each creator's own counts, so a collaboration post counts for each creator; brand totals count it once.</dd></div>
          </dl>
          <p className="foot-note" id="source-note">{`Source: ${D.meta.source} (${fmt(D.meta.rows.ig)} Instagram rows, ${fmt(D.meta.rows.yt)} YouTube rows) · posts from ${fmtDate(D.meta.earliestPost)} to ${fmtDate(D.meta.latestPost)} · built ${D.meta.generated}.`}</p>
        </div>
      </div>
    </section>
  );
}
