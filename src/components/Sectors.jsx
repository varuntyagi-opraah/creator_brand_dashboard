import { useMemo } from 'react';
import { POSTS, SENSITIVE, byId, fmt, fmtShort, inScope, plural, rankBrands, scopeText, sectorStats } from '../lib/core.js';
import { Icon, Thumb, TipRow, previewRowClick, previewRowWarm, useTip } from './ui.jsx';

function SectorChart({ S, set, B, act }) {
  const tip = useTip();
  const all = useMemo(() => sectorStats(B), [B]), known = all.filter(s => s.name !== 'Unclassified'), unc = all.find(s => s.name === 'Unclassified');
  const top = known.slice(0, 12), rest = known.slice(12);
  const pick = name => act.goToAfter('brands', { bsector: name, bseg: 'all', bq: '' });
  if (S.tables.sector) {
    return (
      <div className="tbl-view scroller" style={{ maxHeight: 440 }}><table>
        <thead><tr>{['Sector', 'Brands', 'Posts', 'Creators'].map((t, i) => <th key={t} className={i ? 'num' : undefined}>{t}</th>)}</tr></thead>
        <tbody>{all.map(s => <tr key={s.name}><td>{s.name}</td><td className="num">{fmt(s.brands)}</td><td className="num">{fmt(s.posts)}</td><td className="num">{fmt(s.creators.size)}</td></tr>)}</tbody>
      </table></div>
    );
  }
  const max = Math.max(1, ...top.map(s => s.brands), unc ? unc.brands : 0);
  const row = (s, cls, label) => (
    <button key={s.name} className="brow" type="button" onClick={() => pick(s.name)} aria-label={`${label || s.name}: ${s.brands} brands. Show them`}
      {...tip.bind('sector' + s.name + S.platform, () => [<div key="t" className="tip-title">{label || s.name}</div>,
        <TipRow key="b" cls={cls} val={fmt(s.brands)} label="brands" />, <TipRow key="p" cls={cls} val={fmt(s.posts)} label="sponsored posts" />,
        <TipRow key="c" cls={cls} val={fmt(s.creators.size)} label="creators" />])}>
      <div className="bname"><div>{label || s.name}</div><div>{`${plural(s.posts, 'post')} · ${plural(s.creators.size, 'creator')}`}</div></div>
      <div className="btrack"><i className={cls} style={{ width: `${s.brands / max * 100}%` }} /></div>
      <div className="bval">{fmt(s.brands)}</div>
    </button>
  );
  return (
    <>
      <div className="bars">{top.map(s => row(s, 'a'))}{unc ? row(unc, 'u', 'Not yet classified') : null}</div>
      {rest.length ? <button className="link-btn" type="button" style={{ margin: '10px 10px 0' }} onClick={() => set(prev => ({ tables: { ...prev.tables, sector: true } }))}>
        {`+ ${rest.length} smaller sectors with ${plural(rest.reduce((n, s) => n + s.brands, 0), 'brand')}: see all sectors`}</button> : null}
    </>
  );
}

function Deals({ S, act }) {
  const rows = useMemo(() => {
    const seen = new Set(), rows = [];
    POSTS.filter(p => inScope(p, S.platform) && p.type === 'A' && p.group && p.date).sort((x, y) => y.date.localeCompare(x.date) || x.id - y.id)
      .forEach(p => { const k = p.p + p.url + p.group; if (seen.has(k) || rows.length >= 9) return; seen.add(k); rows.push(p); });
    return rows;
  }, [S.platform]);
  return rows.map((p, i) => {
    const c = byId.get(p.cid);
    return (
      <div key={p.id} className="deal pv-row" onPointerEnter={previewRowWarm(rows, i)} onClick={previewRowClick(act.openPreview, rows, i)}>
        <Thumb p={p} list={rows} i={i} onOpen={act.openPreview} />
        <div className="t"><button type="button" onClick={e => act.openDrawer('brand', p.group, e.currentTarget)}>{p.group}</button>{' '}<span className="s">{p.gsector ? '· ' + p.gsector : ''}</span>
          <div className="m"><Icon name={p.p} cls="muted" />{c.name}{p.review ? <span className="pill warn" title="Needs review"><Icon name="warn" /></span> : null}</div></div>
        <div className="d">{fmtShort(p.date)}</div>
      </div>
    );
  });
}

function Watch({ B, act }) {
  const items = SENSITIVE.map(s => ({ s, brands: B.filter(g => g.sector === s) })).filter(x => x.brands.length);
  return (
    <div className="card span-12" id="watch-card" hidden={!items.length}>
      <div className="card-head"><div><h3><Icon name="warn" cls="warn-ico" />Watch-outs for brand safety</h3>
        <p>Sensitive categories found in these creators' sponsored posts. Open the posts before pitching these creators to brands with strict safety rules.</p></div></div>
      <div className="watch" id="watch">
        {items.map(({ s, brands }) => {
          const cs = new Set(); brands.forEach(g => g.byC.forEach((_, c) => cs.add(c)));
          return (
            <div key={s} className="watch-item"><h4><Icon name="warn" cls="warn-ico" />{s}</h4>
              <div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>{`${plural(brands.length, 'brand')} · ${plural(cs.size, 'creator')}`}</div>
              {rankBrands(brands).map(g => (
                <div key={g.name} className="wb"><b><button type="button" className="link-btn" style={{ fontSize: 13.5, color: 'var(--text)', fontWeight: 600 }} onClick={e => act.openDrawer('brand', g.name, e.currentTarget)}>{g.name}</button></b>
                  <span className="chips">{g.creators.map(x => <button key={x.c.id} type="button" className="chip" onClick={e => act.openDrawer('creator', x.c.id, e.currentTarget)}>{x.c.name}</button>)}</span></div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Sectors({ S, set, B, act }) {
  const unc = useMemo(() => sectorStats(B), [B]).find(s => s.name === 'Unclassified');
  return (
    <section id="sectors">
      <div className="sec-head">
        <div><h2><span className="step">3</span>Sectors and latest deals</h2>
          <p>Which categories sponsor these creators, and the newest brand posts. Click a post to preview it.</p></div>
      </div>
      <div className="grid">
        <div className="card span-7">
          <div className="card-head">
            <div><h3>Sponsoring brands by sector</h3><p>Number of brands in each sector. Click a sector to list its brands.</p></div>
            <div><button className="link-btn" data-table-toggle="sector" onClick={() => set(prev => ({ tables: { ...prev.tables, sector: !prev.tables.sector } }))}>{S.tables.sector ? 'View as chart' : 'View as table'}</button></div>
          </div>
          <div id="sector-chart"><SectorChart S={S} set={set} B={B} act={act} /></div>
          <p className="foot-note" id="sector-note">{unc ? `The grey bar is brands not yet given a sector (${plural(unc.brands, 'brand')}); they are left unclassified rather than guessed.` : ''}</p>
        </div>
        <div className="card span-5">
          <div className="card-head"><div><h3>Latest brand deals</h3><p id="deals-sub">{`The newest brand deals${scopeText(S.platform)}. Click a post to preview it, or a brand name for its full history.`}</p></div></div>
          <div className="deals" id="deals"><Deals S={S} act={act} /></div>
        </div>
        <Watch B={B} act={act} />
      </div>
    </section>
  );
}
