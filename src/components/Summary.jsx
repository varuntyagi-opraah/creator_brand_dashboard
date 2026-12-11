import { ACTIVE_DAYS, CREATORS, CUTOFF, D, PLAT, fmt, fmtDate, listText, plural, rankBrands, safeUrl, scoped, sectorStats } from '../lib/core.js';
import { Icon } from './ui.jsx';

function Tile({ hero, label, value, small, sub, cta, go }) {
  return (
    <button type="button" className={'kpi' + (hero ? ' hero' : '')} onClick={go}>
      <div className="label">{label}</div>
      <div className="value">{value}{small ? <small>{small}</small> : null}</div>
      <div className="sub">{sub}</div>
      <span className="go">{cta}<Icon name="arrow" /></span>
    </button>
  );
}

export default function Summary({ S, B, act }) {
  const multi = rankBrands(B.filter(g => g.nC >= 2)), active = B.filter(g => g.active);
  let a = 0, withA = 0; CREATORS.forEach(c => { const m = scoped(c, S.platform); a += m.a; if (m.a > 0) withA++; });
  const sec = sectorStats(B).filter(s => s.name !== 'Unclassified')[0];
  const top = multi[0], next = multi.slice(1, 3).map(g => `${g.name} (${g.nC})`);
  const link = safeUrl(D.meta.sheetUrl);
  const reviewOnly = B.filter(g => g.reviewOnly).length;
  const brandsSeg = seg => act.goToAfter('brands', { bseg: seg, bsector: null });
  return (
    <section id="summary">
      <div className="intro">
        <div className="eyebrow" id="eyebrow">{`Sponsor research · Top 50 creators${S.platform === 'all' ? ' · Instagram and YouTube' : ' · ' + PLAT[S.platform]}`}</div>
        <h1>Which brands are spending on top creators</h1>
        {/* The cards below carry the counts; these lines only say what the cards don't, so nothing is said twice. */}
        <ul className="tldr" id="tldr" aria-label="Key findings">
          {top ? <li><span className="tl-text"><b>{top.name}</b>{` works with the most creators (${top.nC})`}{next.length ? `, then ${listText(next)}.` : '.'}</span></li> : null}
          {sec ? <li><span className="tl-text"><b>{sec.name}</b>{` has the most sponsoring brands (${sec.brands}).`}</span></li> : null}
        </ul>
        <div className="data-line" id="data-line">
          <span>{`Data up to ${fmtDate(D.meta.latestPost)}`}</span>
          {link ? <a href={link} target="_blank" rel="noopener noreferrer">Open source sheet<Icon name="ext" /></a> : null}
        </div>
      </div>
      <div className="kpis" id="kpis">
        <Tile hero label="Brands sponsoring these creators" value={fmt(B.length)}
          sub={reviewOnly ? `${reviewOnly} of them only on low-confidence rows (marked for review)` : 'All with at least one confirmed row'} cta="See all brands" go={() => brandsSeg('all')} />
        <Tile label="Worked with 2 or more creators" value={fmt(multi.length)} sub="Brands already running campaigns across several of these creators"
          cta="See these brands" go={() => brandsSeg('multi')} />
        <Tile label={`Active in the last ${ACTIVE_DAYS} days`} value={fmt(active.length)} sub={`Posted with a creator between ${fmtDate(CUTOFF)} and ${fmtDate(D.meta.latestPost)}`}
          cta="See recent brands" go={() => brandsSeg('active')} />
        <Tile label="Creators with brand deals" value={fmt(withA)} small=" of 50" sub={`${plural(a, 'brand deal')} between them`}
          cta="See creators" go={() => act.goTo('creators')} />
      </div>
    </section>
  );
}
