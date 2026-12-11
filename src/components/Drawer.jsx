import { useMemo } from 'react';
import { GAP, PLAT, TYPE, byId, fmt, fmtDate, fmtPct, fmtShort, igUrl, initials, platsOf, plural, postsBy, scopeText, ytUrl } from '../lib/core.js';
import { CovCell, Icon, Thumb, previewRowClick, previewRowWarm } from './ui.jsx';

const ScopeNote = ({ platform }) => platform !== 'all'
  ? <p className="foot-note">{`Showing ${PLAT[platform]} only. Switch to “All platforms” at the top to see both.`}</p> : null;

function EvItem({ p, showCreator, list, i, act }) {
  const c = byId.get(p.cid);
  return (
    <div className="ev-item pv-row" onPointerEnter={previewRowWarm(list, i)} onClick={previewRowClick(act.openPreview, list, i)}>
      <Thumb p={p} list={list} i={i} onOpen={act.openPreview} />
      <div className="t">
        {showCreator ? <button type="button" className="link-btn" style={{ fontSize: 14.5, color: 'var(--text)', fontWeight: 600 }} onClick={() => act.openDrawer('creator', c.id)}>{c.name}</button> : p.brand}
        <span className="type" style={{ fontWeight: 400 }}><span className={'dot ' + p.type.toLowerCase()} />{TYPE[p.type]}</span>
      </div>
      <div className="m"><Icon name={p.p} /><span>{fmtDate(p.date)}</span>{p.p === 'yt' ? <span>{'· ' + p.channel}</span> : null}
        {showCreator && p.brand !== p.group ? <span>{'· ' + p.brand}</span> : null}
        {p.review ? <span className="pill warn"><Icon name="warn" />Needs review</span> : null}</div>
      {p.note ? <div className="n">{p.note}</div> : null}
    </div>
  );
}

const CloseBtn = ({ act }) => <button className="icon-btn close" type="button" aria-label="Close" onClick={() => act.closeDrawer()}><Icon name="x" /></button>;
const BackBtn = ({ prev, act }) => prev
  ? <button type="button" className="icon-btn back" onClick={act.drawerBack} title="Back" aria-label={`Back to ${prev.kind === 'brand' ? prev.id : ((byId.get(prev.id) || {}).name || 'previous')}`}><Icon name="chevL" /></button>
  : null;

function BrandDrawer({ name, platform, B, prev, act }) {
  const g = useMemo(() => B.find(x => x.name === name), [B, name]);
  const head = (
    <div className="drawer-head"><BackBtn prev={prev} act={act} /><span className="avatar lg sq">{initials(name) || '?'}</span>
      <div style={{ minWidth: 0 }}><h3 id="drawer-title">{name}</h3><div className="who-handle">{g ? `${g.sector || 'Unclassified'} · brand sponsor` : 'Brand'}</div></div>
      <CloseBtn act={act} /></div>
  );
  if (!g) return <>{head}<div className="drawer-body"><p className="empty">{`No brand deals for this brand${scopeText(platform)}.`}</p><ScopeNote platform={platform} /></div></>;
  const posts = g.rows.slice().sort((x, y) => (y.date || '').localeCompare(x.date || '') || x.id - y.id);
  const extra = g.creators.reduce((n, x) => n + x.n, 0) - g.nP, rv = g.rows.filter(p => p.review).length;
  return (<>
    {head}
    <div className="drawer-body scroller">
      <div className="dsec">
        <div className="mini-kpis">
          <div><b>{fmt(g.nC)}</b><span>{g.nC === 1 ? 'Creator' : 'Creators'}</span></div>
          <div><b>{fmt(g.nP)}</b><span>Sponsored posts</span></div>
          <div><b>{[g.ig.size ? 'IG' : null, g.yt.size ? 'YT' : null].filter(Boolean).join(' + ')}</b><span>Platforms</span></div>
          <div><b>{fmtShort(g.latest)}</b><span>{`Latest${g.latest ? ', ' + g.latest.slice(0, 4) : ''}`}</span></div>
        </div>
        {rv ? <div className="gap-row" style={{ border: 0 }}><Icon name="warn" /><div><div>{`${rv === g.rows.length ? 'All' : rv + ' of'} ${plural(g.rows.length, 'row')} for this brand ${rv === 1 && rv !== g.rows.length ? 'needs' : 'need'} review (low confidence in the source). Check the posts before quoting them.`}</div></div></div> : null}
        {g.raw.size > 1 || [...g.raw][0] !== g.name ? <div><div className="dlabel">Appears in the sheet as</div>
          <div className="chips">{[...g.raw].map(r => <span key={r} className="chip" title={r} style={{ maxWidth: 260 }}>{r}</span>)}</div></div> : null}
      </div>
      <div className="dlabel">Creators</div>
      {extra > 0 ? <p className="foot-note" style={{ margin: '-2px 0 8px' }}>{`Per-creator posts add up to more than ${fmt(g.nP)} because ${plural(extra, 'post is a collaboration', 'posts are collaborations')} listed under more than one creator.`}</p> : null}
      <div className="mini-list">{g.creators.map(({ c, n }) => (
        <button key={c.id} className="mini-row" type="button" onClick={() => act.openDrawer('creator', c.id)}>
          <span className="avatar">{c.initials}</span><span className="grow">{c.name}</span><span className="muted">{plural(n, 'post')}</span><Icon name="chev" cls="muted" />
        </button>))}</div>
      <div className="dlabel">{`All posts (${g.rows.length})`}</div>
      <div>{posts.map((p, i) => <EvItem key={p.id} p={p} showCreator list={posts} i={i} act={act} />)}</div>
      <div style={{ marginTop: 14 }}><button className="btn" type="button" onClick={() => act.showEvidence({ eb: g.name })}>Open in Evidence table</button></div>
      <ScopeNote platform={platform} />
    </div>
  </>);
}

function CreatorDrawer({ cid, platform, prev, act }) {
  const c = byId.get(cid);
  const posts = (postsBy.get(cid) || []).slice().sort((x, y) => (y.date || '').localeCompare(x.date || ''));
  const block = k => {
    const m = c[k]; if (!m) return null;
    const ps = posts.filter(p => p.p === k);
    return (
      <div key={k} className="dsec">
        <div className="dsec-title"><h5><Icon name={k} />{PLAT[k]}</h5>{k === 'ig' ? <CovCell c={{ ...c, yt: null }} platform={platform} /> : null}</div>
        <div className="mini-kpis">
          <div><b>{fmt(m.a)}</b><span>Brand deals</span></div><div><b>{fmt(m.b)}</b><span>Own brand</span></div>
          <div><b>{fmt(m.scanned)}</b><span>Scanned</span></div><div><b>{m.scanned ? fmtPct(m.a + m.b, m.scanned) : 'No data'}</b><span>Sponsored</span></div>
        </div>
        {k === 'ig' && GAP.has(m.cov) ? <div className="gap-row"><Icon name="warn" /><div><div>{'Source status: ' + m.status}</div></div></div> : null}
        {k === 'yt' ? <div className="scroll-wrap" style={{ margin: '4px 0 6px' }}><table className="chan-table">
          <thead><tr><th>Channel</th><th className="num">Scanned</th><th className="num">3rd-party</th><th className="num">Own</th><th>Last upload</th></tr></thead>
          <tbody>{m.channels.map(x => (
            <tr key={x.handle}>
              <td><a href={ytUrl(x.handle)} target="_blank" rel="noopener noreferrer" style={{ textDecoration: 'none' }}>{x.name}</a><span className="role">{x.role}</span></td>
              <td className="num">{fmt(x.scanned)}</td><td className={'num' + (x.a ? ' strong' : ' zero')}>{fmt(x.a)}</td><td className={'num' + (x.b ? '' : ' zero')}>{fmt(x.b)}</td>
              <td className="muted" style={{ whiteSpace: 'nowrap' }}>{fmtDate(x.lastUpload)}</td>
            </tr>))}</tbody>
        </table></div> : null}
        {ps.length ? <div>{ps.map((p, i) => <EvItem key={p.id} p={p} showCreator={false} list={ps} i={i} act={act} />)}</div>
          : <p className="muted" style={{ fontSize: 13.5 }}>{m.scanned ? 'No sponsored posts in the sample.' : 'No posts were read for this account.'}</p>}
      </div>
    );
  };
  const igH = c.ig ? c.ig.handle : null;
  return (<>
    <div className="drawer-head"><BackBtn prev={prev} act={act} /><span className="avatar lg">{c.initials}</span>
      <div style={{ minWidth: 0 }}><h3 id="drawer-title">{c.name}</h3>
        <div className="who-handle">{igH ? <a href={igUrl(igH)} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-2)' }}>{igH}</a> : null}</div></div>
      <CloseBtn act={act} /></div>
    <div className="drawer-body scroller">{platsOf(platform).map(block)}<ScopeNote platform={platform} /></div>
  </>);
}

export default function DrawerContent({ view, platform, B, prev, act }) {
  if (!view) return null;
  return view.kind === 'brand'
    ? <BrandDrawer name={view.id} platform={platform} B={B} prev={prev} act={act} />
    : <CreatorDrawer cid={view.id} platform={platform} prev={prev} act={act} />;
}
