import { useEffect, useRef, useState } from 'react';
import { PLAT, TYPE, byId, fmtDate, kindLabel, mediaOf, safeUrl, thumbUrl } from '../lib/core.js';
import { Icon } from './ui.jsx';

function IgMedia({ m, title, url }) {
  const [loaded, setLoaded] = useState(false);
  const [broken, setBroken] = useState(false);
  const frame = useRef(null);
  // Instagram draws some collab reels broken (its "View more" bar over the video, no likes or caption). Such a frame reports
  // only its header plus the video box. Landscape reels are short too but fine, so switch only when the cover is portrait.
  useEffect(() => {
    if (m.kind !== 'reel') return;
    let probed = false, live = true;
    const onMsg = e => {
      const fr = frame.current;
      if (probed || e.origin !== 'https://www.instagram.com' || !fr || e.source !== fr.contentWindow) return;
      let d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (_) { return; } }
      const ht = d && d.type === 'MEASURE' && d.details && Number(d.details.height);
      if (!(ht > 200 && ht < 4000 && ht < fr.clientWidth * 1.25 + 115)) return;
      probed = true;
      const img = new Image(); img.referrerPolicy = 'no-referrer';
      img.onload = () => { if (live && img.naturalHeight > img.naturalWidth * 1.2) setBroken(true); };
      img.src = thumbUrl(m);
    };
    addEventListener('message', onMsg); return () => { live = false; removeEventListener('message', onMsg); };
  }, [m]);
  if (broken) return (
    <div className="pv-media ig">
      <a className="pv-reel pv-play" href={url} target="_blank" rel="noopener noreferrer" aria-label="Play on Instagram (opens a new tab)">
        <img alt="" src={thumbUrl(m)} referrerPolicy="no-referrer" onError={e => e.currentTarget.remove()} />
        <span className="pv-playbtn"><Icon name="play" /></span><span className="pv-cap">Plays on Instagram</span></a>
    </div>
  );
  return (
    <div className="pv-media ig">
      {loaded ? null : <img className="pv-poster" alt="" src={thumbUrl(m)} referrerPolicy="no-referrer" onError={e => e.currentTarget.remove()} />}
      {loaded ? null : <div className="pv-loading">Loading the post from Instagram…</div>}
      <iframe ref={frame} src={`https://www.instagram.com/${m.kind === 'reel' ? 'reel' : 'p'}/${m.code}/embed/captioned/`} title={title}
        allow="encrypted-media; picture-in-picture; clipboard-write" referrerPolicy="strict-origin-when-cross-origin" onLoad={() => setLoaded(true)} />
    </div>
  );
}

/* Content of the preview dialog for post list[i]. Returns the media pane and the side pane. */
export default function PreviewContent({ list, i, act }) {
  const p = list[i], m = mediaOf(p), c = byId.get(p.cid), url = safeUrl(p.url), kind = kindLabel(p, m);
  let media;
  if (m && m.k === 'ig') {
    media = <IgMedia key={p.id} m={m} url={url} title={`${kind} by ${c.name}`} />;
  } else if (m && m.k === 'yt') {
    // YouTube refuses to play inside a page opened from a file (error 153), so offline copies show the cover and open YouTube.
    media = /^https?:$/.test(location.protocol)
      ? <div className="pv-media yt"><div className="pv-169"><iframe src={`https://www.youtube-nocookie.com/embed/${m.v}?rel=0`} title={m.title || kind}
          allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" /></div></div>
      : <div className="pv-media yt"><a className="pv-169 pv-play" href={url} target="_blank" rel="noopener noreferrer" aria-label="Play on YouTube (opens a new tab)">
          <img alt="" src={thumbUrl(m, true)} referrerPolicy="no-referrer" /><span className="pv-playbtn"><Icon name="play" /></span><span className="pv-cap">Plays on YouTube</span></a></div>;
  } else {
    media = <div className="pv-media none"><div className="pv-empty"><Icon name={p.p} />
      <p>{kind === 'Instagram story' ? 'Instagram stories disappear after 24 hours, so there is nothing left to preview. The link is kept as evidence.' : 'There is no preview for this link.'}</p></div></div>;
  }
  const facts = [
    ['Creator', <button className="link-btn" type="button" onClick={() => act.previewToDrawer('creator', c.id)}>{c.name}</button>],
    ['Posted', fmtDate(p.date)],
    p.p === 'yt' ? ['Channel', `${p.channel || ''}${p.role ? ' · ' + p.role : ''}`] : ['Account', p.handle || ''],
    m && m.title ? ['Video title', m.title] : null,
    p.group && p.brand !== p.group ? ['In the sheet as', p.brand] : null,
  ].filter(Boolean);
  const status = p.review ? <span className="pill warn"><Icon name="warn" />Needs review</span>
    : <span className="pill ok"><Icon name="check" />{p.rowStatus === 'VERIFIED_LINK_REAUDIT' ? 'Re-audited' : 'Verified link'}</span>;
  return (<>
    {media}
    <div className="pv-side">
      <div className="pv-head"><Icon name={p.p} /><span>{kind}</span><span className="grow" />
        {list.length > 1 ? <>
          <span className="pv-count">{`${i + 1} of ${list.length}`}</span>
          <button className="icon-btn" type="button" data-step="-1" aria-label="Previous post" disabled={i === 0} onClick={() => act.stepPreview(-1)}><Icon name="chevL" /></button>
          <button className="icon-btn" type="button" data-step="1" aria-label="Next post" disabled={i === list.length - 1} onClick={() => act.stepPreview(1)}><Icon name="chev" /></button>
        </> : null}
        <button className="icon-btn close" type="button" aria-label="Close preview" onClick={() => act.closePreview()}><Icon name="x" /></button>
      </div>
      <div className="pv-body">
        <h3 id="pv-title">{p.group || p.brand}</h3>
        <div className="pv-tags"><span className="type"><span className={'dot ' + p.type.toLowerCase()} />{TYPE[p.type] || p.type}</span>
          {p.type === 'A' ? <span className={'sector' + (p.gsector ? '' : ' muted')}>{p.gsector || 'Unclassified'}</span> : null}{status}</div>
        {p.review ? <div className="gap-row" style={{ border: 0, paddingBottom: 0 }}><Icon name="warn" /><div><div>Low confidence in the source, or the brand is not named. Check the post before quoting it as a deal.</div></div></div> : null}
        <dl className="pv-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {p.note ? <><div className="dlabel">Evidence note</div><p className="pv-note">{p.note}</p></> : null}
        {m && m.unavailable ? <p className="foot-note">YouTube returned no details for this video when the dashboard was built; it may be private, removed or not embeddable.</p> : null}
      </div>
      <div className="pv-actions">
        {url ? <a className="btn primary" href={url} target="_blank" rel="noopener noreferrer">{`Open on ${PLAT[p.p]}`}<Icon name="ext" /></a> : null}
        {p.type === 'A' && p.group ? <button className="btn" type="button" onClick={() => act.previewToDrawer('brand', p.group)}>{`All ${p.group} posts`}</button> : null}
        {list.length > 1 ? <span className="pv-keys">← → to move · Esc to close</span> : null}
      </div>
    </div>
  </>);
}
