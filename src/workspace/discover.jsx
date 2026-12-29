import { memo, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { FitScore } from '../components/ui.jsx';
import { useVirtualizer } from '@tanstack/react-virtual';
import { PostPreviewThumbnail, ResearchMediaPreview, researchMedia } from '../components/ResearchPreview.jsx';
import {
  demo,
  market,
  defaultDays,
  initialDays,
  initialPlatform,
  periodOptions,
  periodLabel,
  S,
  evidence,
  historyStatus,
  brands,
  matches,
  creators,
  conflict,
  pitchIdea,
  B,
  C,
} from './data.js';
import { elements, flags, modal, Select, closeModal, ic, asset, drawer } from './ui.jsx';
import { Out } from './outreach.jsx';
import { useOutreachServices } from '../lib/outreach-services.js';
import { periodRange, esc, refresh, logo, dateLabel, face, go, canList, canSell } from './core.jsx';
import { openCreator, saveList, compareCreators, newDeal } from './roster.jsx';
// A review keeps the table state intact, including its date and platform.
const baseFilters = () => ({
  q: '',
  days: defaultDays,
  platform: 'All platforms',
  category: 'All categories',
  group: 'All brands',
  relationship: 'Any relationship',
  fit: 'Any roster fit',
  sort: 'posts',
  desc: true,
});
let F = { ...baseFilters(), days: initialDays, platform: initialPlatform },
  brandScrollTop = 0,
  picks = {},
  compared = [],
  detailIndex = 0;
const liveDeals = (id) => S.deals.filter((d) => d.brand === id && !['Lost', 'Won'].includes(d.stage));
function accountCount(posts) {
  return new Set(posts.flatMap((post) => (post.accounts ? [...post.accounts] : [post.name]))).size;
}
function allEvidence(b) {
  const records = evidence(b);
  if (demo) return records;
  const recent = records.filter((post) => post.ago < defaultDays);
  return recent.length ? recent : records;
}
function stat(b) {
  const p = evidence(b).filter((a) => F.platform === 'All platforms' || a.platform === F.platform);
  const r = p.filter((a) => a.ago < F.days);
  return {
    b,
    r,
    posts: r.length,
    count: accountCount(r),
    change: r.length - p.filter(post => post.ago >= F.days && post.ago < 2 * F.days).length,
    ago: r[0]?.ago ?? 99,
  };
}
function selection(id) {
  return picks[id] ?? (picks[id] = []);
}
function options(a, sel) {
  return elements(a.map((t) => <option {...flags(t === sel ? 'selected' : '')}>{esc(t)}</option>));
}
function brandRelation(b) {
  if (liveDeals(b.id).length) return 'In pipeline';
  if (b.history === 'Past' && !S.deals.some((d) => d.brand === b.id && d.stage === 'Won'))
    return demo ? 'Past client' : 'Past collaboration';
  if (historyStatus(b) === 'Existing client') return 'Existing client';
  return S.deals.some((d) => d.brand === b.id) ? 'Closed lost' : 'New prospect';
}
function filterFields() {
  return {
    category: ['Category', ['All categories', ...new Set(brands.map((b) => b.category).sort())]],
    platform: ['Platform', ['All platforms', 'Instagram', 'YouTube']],
    relationship: [
      'Relationship',
      [
        'Any relationship',
        'In pipeline',
        demo ? 'Past client' : 'Past collaboration',
        'Existing client',
        'New prospect',
        'Closed lost',
      ],
    ],
    fit: ['Roster fit', ['Any roster fit', 'With matches', 'No matches']],
  };
}
function filterBrands() {
  const fields = filterFields(),
    ordering = [
      ['posts-desc', 'Most ad posts'],
      ['posts-asc', 'Fewest ad posts'],
      ['count-desc', 'Most distinct creators'],
      ['count-asc', 'Fewest distinct creators'],
      ['fit-desc', 'Most eligible matches'],
      ['fit-asc', 'Fewest eligible matches'],
      ['name-asc', 'Brand name, A to Z'],
      ['name-desc', 'Brand name, Z to A'],
    ];
  modal(
    'Filter brands',
    <form
      id={'filter-form'}
      className={'stack'}
      onSubmit={(event) => {
        applyBrandFilters(event);
      }}
    >
      <label className={'field'}>
        {'Brand name'}
        <input type={'search'} name={'q'} placeholder={'Search brands'} defaultValue={esc(F.q)} />
      </label>
      {'\n '}
      {elements(
        Object.entries(fields)
          .filter(([k]) => k !== 'relationship' || F.group === 'All brands')
          .map(([key, [label, opts]]) => (
            <label className={'field'}>
              {label}
              <Select name={key}>{options(opts, F[key])}</Select>
            </label>
          )),
      )}
      {'\n '}
      <label className={'field'}>
        {'Sort by'}
        <Select name={'order'}>
          {elements(
            ordering.map(([v, t]) => (
              <option value={v} {...flags(v === F.sort + '-' + (F.desc ? 'desc' : 'asc') ? 'selected' : '')}>
                {t}
              </option>
            )),
          )}
        </Select>
      </label>
      {'\n '}
      <div className={'between'}>
        <button
          type={'button'}
          className={'link'}
          onClick={(event) => {
            clearBrandFilters();
          }}
        >
          {'Clear filters'}
        </button>
        <button className={'btn dark'} type={'submit'}>
          {'Apply filters'}
        </button>
      </div>
    </form>,
    440,
  );
}
function applyBrandFilters(e) {
  e.preventDefault();
  const data = new FormData(e.target);
  const [field, direction] = data.get('order').split('-');
  F.sort = field;
  F.desc = direction === 'desc';
  F.q = String(data.get('q') || '').trim();
  for (const k in filterFields()) F[k] = data.get(k) || baseFilters()[k];
  closeModal();
  updateResults();
}
function clearBrandFilters() {
  Object.assign(F, baseFilters(), { days: F.days, group: F.group });
  closeModal();
  updateResults();
}
function discovery() {
  return (
    <section className={'market'} aria-label={'Brand opportunities'}>
      {'\n '}
      <div className={'between market-title'}>
        <div><h1>Brand opportunities</h1><p className="smallish muted">{periodRange(F.days)}</p></div>
        <label className={'market-date'}>
          {ic('calendar-days', 23)}
          <Select
            aria-label={'Time period'}
            onChange={(event) => {
              F.days = +event.currentTarget.value;
              updateResults();
            }}
          >
            {elements(
              periodOptions.map((d) => (
                <option value={d} {...flags(d === F.days ? 'selected' : '')}>
                  {periodLabel(d)}
                </option>
              )),
            )}
          </Select>
          {ic('chevron-down', 19)}
        </label>
      </div>
      {'\n '}
      <div id={'brandRows'}>{brandRows()}</div>
    </section>
  );
}
function updateResults() {
  brandScrollTop = 0;
  document.querySelector('.market-list')?.scrollTo(0, 0);
  refresh();
}
function sortBrands(by) {
  F.desc = F.sort === by ? !F.desc : by !== 'name';
  F.sort = by;
  updateResults();
}
function marketHead(label, k) {
  const sorted = F.sort === k;
  return (
    <th scope={'col'} aria-sort={sorted ? (F.desc ? 'descending' : 'ascending') : 'none'}>
      <button
        onClick={(event) => {
          sortBrands(k);
        }}
        title={'Sort by ' + label.toLowerCase() + ''}
      >
        {label}
        {ic(sorted && F.desc ? 'arrow-down' : 'arrow-up', 15)}
      </button>
    </th>
  );
}
function brandRows() {
  market?.setWindow(F.days, F.platform);
  const fields = ['q', 'category', 'platform', 'relationship', 'fit'],
    active = fields.filter((k) => F[k] !== baseFilters()[k]);
  const list = brands
    .map(stat)
    .map((s) => ({
      ...s,
      rel: brandRelation(s.b),
      name: s.b.name,
      fit: F.sort === 'fit' || F.fit !== 'Any roster fit' ? matches(s.b.id).length : undefined,
    }))
    .filter(
      ({ b, posts, rel, name, fit }) =>
        posts &&
        name.toLowerCase().includes(F.q.toLowerCase()) &&
        (F.category === 'All categories' || F.category === b.category) &&
        (F.group === 'All brands' || rel === 'New prospect') &&
        (F.relationship === 'Any relationship' || F.relationship === rel) &&
        (F.fit === 'Any roster fit' || (F.fit === 'With matches' ? fit > 0 : fit === 0)),
    );
  list.sort(
    (a, b) => (F.desc ? -1 : 1) * (F.sort === 'name' ? a.name.localeCompare(b.name) : a[F.sort] - b[F.sort]),
  );
  const bar = (
    <>
      <div className={'market-bar'}>
        <div className={'market-tabs'}>
          {elements(
            ['All brands', 'New prospects'].map((k) => (
              <button
                aria-pressed={F.group === k}
                aria-describedby={k === 'New prospects' && F.group === k ? 'prospect-description' : undefined}
                onClick={(event) => {
                  F.group = k;
                  F.relationship = 'Any relationship';
                  updateResults();
                }}
              >
                {k}
              </button>
            )),
          )}
        </div>
        {'\n '}
        <button
          className={'filter-trigger'}
          onClick={(event) => {
            filterBrands();
          }}
        >
          {ic('sliders-horizontal', 22)}
          <span>{'Filters'}</span>
          {active.length ? ' (' + active.length + ')' : ''}
        </button>
      </div>
      {F.group === 'New prospects' && (
        <p id="prospect-description" className="market-note muted">
          New prospects are brands you can pitch Opraah’s creators to. We have no record of a deal or a past
          collaboration with our exclusive creators.
        </p>
      )}
      {'\n '}
      {active.length ? (
        <div className={'row wrap market-chips'}>
          {elements(
            active.map((k) => (
              <button
                onClick={(event) => {
                  F[k] = baseFilters()[k];
                  updateResults();
                }}
              >
                {esc(F[k])} {ic('x', 15)}
              </button>
            )),
          )}
          <button
            className={'muted'}
            onClick={(event) => {
              clearBrandFilters();
            }}
          >
            {'Clear filters'}
          </button>
        </div>
      ) : (
        ''
      )}
    </>
  );
  if (!list.length)
    return (
      <>
        {bar}
        {
          <div className={'empty'}>
            <h2>{'No matching brands'}</h2>
            <p>{'Try a wider date range or remove a filter.'}</p>
            <button
              className={'btn'}
              style={{
                marginTop: '16px',
              }}
              onClick={(event) => {
                Object.assign(F, baseFilters());
                updateResults();
              }}
            >
              {'Show all brands'}
            </button>
          </div>
        }
      </>
    );
  return (
    <>
      {bar}
      <BrandTable key={JSON.stringify(F)} list={list} />
    </>
  );
}

let brandMeasurements = [];
function BrandRange({ viewport, items, total }) {
  const [range, setRange] = useState('');
  useLayoutEffect(() => {
    const box = viewport.current;
    const table = box.querySelector('table');
    function update() {
      const y = box.getBoundingClientRect().top;
      const top = y + table.tHead.offsetHeight + 1;
      const bottom = y + box.clientHeight - 1;
      let first, last;
      for (const row of table.querySelectorAll('tr[data-index]')) {
        const rect = row.getBoundingClientRect();
        if (rect.bottom <= top || rect.top >= bottom) continue;
        last = Number(row.dataset.index) + 1;
        first ??= last;
      }
      if (first) setRange(first === last ? String(first) : first + ' – ' + last);
    }
    update();
    const observer = new ResizeObserver(update);
    observer.observe(box);
    observer.observe(table);
    box.addEventListener('scroll', update, { passive: true });
    return () => {
      observer.disconnect();
      box.removeEventListener('scroll', update);
    };
  }, [viewport, items]);
  return <div className="market-end">{range} of {total}</div>;
}

function BrandTable({ list }) {
  const viewport = useRef(null);
  const header = useRef(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  const getItemKey = useCallback(index => list[index].b.id, [list]);
  const rows = useVirtualizer({
    count: list.length,
    getScrollElement: () => viewport.current,
    getItemKey,
    estimateSize: () => viewport.current?.clientWidth <= 780 ? 180 : 66,
    paddingStart: headerHeight,
    initialOffset: () => brandScrollTop,
    initialMeasurementsCache: brandScrollTop ? brandMeasurements : [],
    overscan: 5,
  });

  useLayoutEffect(() => {
    const box = viewport.current;
    let width = box.clientWidth, height = box.clientHeight;
    function resize() {
      setHeaderHeight(header.current.offsetHeight);
      if (width !== box.clientWidth || height !== box.clientHeight) {
        width = box.clientWidth;
        height = box.clientHeight;
        rows.measure();
      }
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(box);
    observer.observe(header.current);
    return () => {
      observer.disconnect();
      brandMeasurements = rows.takeSnapshot();
    };
  }, [rows]);

  const items = rows.getVirtualItems();
  const before = items.length ? items[0].start - headerHeight : 0;
  const after = rows.getTotalSize() - (items.at(-1)?.end ?? headerHeight);
  return (
    <>
      <div ref={viewport} className="market-list" role="region" aria-label="Brand results" tabIndex={0}
        onScroll={event => { brandScrollTop = event.currentTarget.scrollTop; }}>
        <table className="opps" aria-rowcount={list.length + 1} aria-label="Brand opportunities and recent sponsored posts">
          <colgroup>
            <col style={{ width: '18.9%' }} />
            <col style={{ width: '27.3%' }} />
            <col style={{ width: '10.3%' }} />
            <col style={{ width: '19.4%' }} />
            <col style={{ width: '15.1%' }} />
            <col style={{ width: '9%' }} />
          </colgroup>
          <thead ref={header}>
            <tr>
              {marketHead('Brand', 'name')}
              <th scope="col">Recent posts</th>
              {marketHead('Ad posts', 'posts')}
              {marketHead('Roster fit', 'fit')}
              <th scope="col">Relationship</th>
              <th scope="col" aria-label="Review" />
            </tr>
          </thead>
          <tbody>
            {before > 0 && <tr className="brand-spacer" aria-hidden="true"><td colSpan={6} style={{height: before}} /></tr>}
            {items.map(item => <BrandLine key={item.key} row={list[item.index]} index={item.index} measure={rows.measureElement} />)}
            {after > 0 && <tr className="brand-spacer" aria-hidden="true"><td colSpan={6} style={{height: after}} /></tr>}
          </tbody>
        </table>
      </div>
      <BrandRange viewport={viewport} items={items} total={list.length} />
    </>
  );
}
const BrandLine = memo(function BrandLine({ row, index, measure }) {
  const { b, r, posts, count, rel, change } = row;
  const cs = matches(b.id),
    fit = cs.length,
    open = () => openBrand(b.id);
  const hint = `${posts} ad ${posts === 1 ? 'post' : 'posts'} from ${count} ${count === 1 ? 'creator' : 'creators'} · ${periodLabel(F.days)}`;
  return (
    <tr ref={measure} data-index={index} aria-rowindex={index + 2} data-brand={b.id}>
      {'\n '}
      <th scope={'row'}>
        <button className={'brand-id'} onClick={open}>
          {logo(b.id, 64)}
          <span>
            <b>{b.name}</b>
            <small>{b.category}</small>
          </span>
        </button>
      </th>
      {'\n '}
      <td className={'media-cell'}>
        <div className={'brand-shots'}>
          {elements(
            r.slice(0, 3).map((a, i) => (
              <button
                onClick={(event) => {
                  postPreview(b.id, i);
                }}
                title={'' + a.name + ' · ' + a.platform + ' · ' + dateLabel(a.date) + ''}
                aria-label={'Preview ' + b.name + ' · ' + a.title + ''}
              >
                {demo ? (
                  <img
                    src={asset(
                      '' + (b.id === 'boat' && a.p > 0 && a.p < 4 ? 'shot' : 'post') + '' + a.p + '.webp',
                    )}
                    alt={''}
                  />
                ) : (
                  <PostPreviewThumbnail post={a} />
                )}
              </button>
            )),
          )}
        </div>
      </td>
      {'\n '}
      <td className={'ad-cell'}>
        <button
          title={hint}
          aria-label={hint}
          onClick={(event) => {
            allPosts(b.id);
          }}
        >
          <b>{posts}</b>
          <span className={'mobile-ad'}>
            {'ad '}
            {posts === 1 ? 'post' : 'posts'}
          </span>
        </button>
        <div className="ad-summary">
          <span>{count} creator{count === 1 ? '' : 's'} · {dateLabel(r[0].date)}</span>
          {F.days !== defaultDays && <span>{change > 0 ? '+' : ''}{change} vs prior {F.days}d</span>}
        </div>
      </td>
      {'\n '}
      <td className={'fit-cell'}>
        <button onClick={open} title={cs.map((c) => c.name).join(', ') || 'Review roster gap'}>
          {fit ? (
            <span className={'face-set'}>{elements(cs.slice(0, 3).map((c) => face(c.face, 44)))}</span>
          ) : (
            ''
          )}
          <span>
            {fit || 'No'} {fit === 1 ? 'match' : 'matches'}
          </span>
        </button>
      </td>
      {'\n '}
      <td className={'relation-cell'}>
        <span className={'rel ' + (rel === 'In pipeline' ? 'live' : '') + ''}>{rel}</span>
      </td>
      {'\n '}
      <td className={'review-cell'}>
        <button className={'review-cta'} aria-label={'Review ' + b.name + ''} onClick={open}>
          {'Review'}
        </button>
      </td>
    </tr>
  );
});
function openBrand(id, period) {
  if (period) {
    Object.assign(F, baseFilters(), { days: period });
    brandScrollTop = 0;
  }
  detailIndex = 0;
  go('brand', id);
}
function coverage() {
  if (!demo)
    return modal(
      'About this view',
      <div className="stack">
        <p>Posts through {dateLabel(market.latest)}. The selected period ends on this date.</p>
        <p>
          Ad posts come from the Instagram and YouTube audits, Wrapped brand evidence and disclosed
          collaborations in Opraah brand records. A shared post counts once per brand.
        </p>
        <p>
          Past collaboration means an Opraah creator previously promoted the brand. The pipeline tracks deals
          you create here.
        </p>
      </div>,
    );
  modal(
    'About this view',
    <div className={'stack'}>
      <p>
        {
          'The planned coverage is 1,000 external creators and 250 Opraah exclusives. This prototype uses a curated sample of '
        }
        {brands.length}
        {' brands and '}
        {creators.length}
        {' exclusive creator profiles.'}
      </p>
      <p>
        {
          'Ad posts are disclosed sponsorships within the tracked sample. A post count does not establish spend or campaign count. An organic mention stays outside the totals.'
        }
      </p>
      <p>Demo date · 23 Dec 2026.</p>
      <p>
        {
          'Contact details, activity, rates, matches and outcomes are illustrative. No live services are connected.'
        }
      </p>
    </div>,
  );
}
function emptyMatch(id) {
  return (
    <div className={'empty'}>
      <h3>No eligible matches for {B(id).name}</h3>
      <p className="smallish muted">{periodRange(F.days)}</p>
      <p>{'Review the format or explore the full roster.'}</p>
      <button
        className={'btn'}
        style={{
          marginTop: '15px',
        }}
        onClick={(event) => {
          go('creators', id);
        }}
      >
        {'Browse creators'}
      </button>
    </div>
  );
}
function matchRow(id, c, full = false) {
  const blocked = conflict(id, c.id);
  return (
    <div className={'between rec ' + (full ? 'large' : '') + ''}>
      <button
        className={'row grow'}
        onClick={(event) => {
          openCreator(c.id, id);
        }}
      >
        {face(c.face, full ? 64 : 38)}
        <div className={'min'}>
          <b>{c.name}</b>{!demo && <FitScore match={B(id).recommendations.get(c.id)} />}
          <p className={'muted smallish'}>{[c.language, c.focus, c.platform].filter(Boolean).join(' · ')}</p>
          {full ? (
            <p
              style={{
                marginTop: '5px',
              }}
            >
              {blocked ? <span className={'danger'}>{blocked}</span> : pitchIdea(id, c)}
            </p>
          ) : (
            ''
          )}
        </div>
      </button>
      {'\n '}
      {canList() ? (
        <input
          type={'checkbox'}
          aria-label={'Shortlist ' + c.name + ''}
          {...flags(blocked ? 'disabled' : selection(id).includes(c.id) ? 'checked' : '')}
          onChange={(event) => {
            togglePick(id, c.id, event.currentTarget.checked);
          }}
        />
      ) : (
        ''
      )}
    </div>
  );
}
function pickFooter(id) {
  const n = selection(id).length;
  return (
    <div className={'pick-footer'} id={'pickfoot'}>
      {canList() ? (
        <button
          className={'btn primary'}
          {...flags(n ? '' : 'disabled')}
          onClick={(event) => {
            saveList(id);
          }}
        >
          {ic('list-plus')} {n ? 'Shortlist ' + n + (n > 1 ? ' creators' : ' creator') : 'Select creators'}
        </button>
      ) : (
        ''
      )}
      <button
        className={'btn'}
        title={'Compare two or three selected creators'}
        onClick={(event) => {
          compareCreators(selection(id), id);
        }}
      >
        {ic('columns-2', 16)}
        {' Compare'}
      </button>
    </div>
  );
}
function togglePick(id, c, add) {
  let a = selection(id);
  picks[id] = add ? [...new Set([...a, c])] : a.filter((x) => x !== c);
  refresh();
}
function postPreview(id, i, full = false) {
  const r = full ? allEvidence(B(id)) : stat(B(id)).r,
    a = r[i];
  if (!a) return;
  const reel = !demo && researchMedia(a)?.kind === 'reel';
  if (!demo)
    return modal(
      'Collaboration preview',
      <div className={reel ? 'reel-preview' : 'stack'}>
        <ResearchMediaPreview key={a.url} post={a} />
        <div className="stack preview-details">
          <div>
            <h2>{a.name}</h2>
            <p>{a.platform} · {dateLabel(a.date)} · {a.views} {a.metricLabel}</p>
          </div>
          <p className="muted">
            {B(id).name} · {a.evidence || a.detail || a.reason}
            {a.brand?.includes(';') && <span> · Brands named in this post {a.brand.split(';').join(', ')}</span>}
          </p>
          <details className="smallish">
            <summary>Evidence details</summary>
            <p>{a.tier} · {a.reason || a.detail || 'Disclosed collaboration'}</p>
          </details>
        </div>
        <div className="between wrap preview-navigation">
          <button className="btn" disabled={!i} onClick={() => postPreview(id, i - 1, full)}>
            Previous
          </button>
          <button className="link" onClick={() => allPosts(id, full)}>
            All posts
          </button>
          <button className="btn" disabled={i === r.length - 1} onClick={() => postPreview(id, i + 1, full)}>
            Next
          </button>
        </div>
      </div>,
      reel ? 920 : 610,
    );
  modal(
    'Collaboration preview',
    <div className={'stack'}>
      <img className="post-preview" src={asset('post' + a.p + '.webp')} alt={a.title} />
      <div className={'between'}>
        <h2>{a.title}</h2>
        {logo(id, 32)}
      </div>
      <div>
        {a.name}
        {' · '}
        {a.platform}
        {' · '}
        {dateLabel(a.date)}
        <p className={'muted'}>
          {a.views}
          {' views · Paid partnership with '}
          {B(id).name}
        </p>
      </div>
      <div className={'notice'}>
        {'Illustrative post. A live record would link to the original and include the disclosure evidence.'}
      </div>
      <div className={'between'}>
        <button
          className={'btn'}
          onClick={(event) => {
            allPosts(id, full);
          }}
        >
          {'All posts'}
        </button>
        <button
          className={'btn dark'}
          onClick={(event) => {
            postPreview(id, (i + 1) % r.length, full);
          }}
        >
          {'Next post'}
        </button>
      </div>
    </div>,
    500,
  );
}
function allPosts(id, full = false) {
  let r = full ? allEvidence(B(id)) : stat(B(id)).r;
  drawer(
    B(id).name + ' · Ad posts',
    <>
      <p className={'muted'}>
        {r.length} {r.length === 1 ? 'post' : 'posts'} · {accountCount(r)} {accountCount(r) === 1 ? 'creator' : 'creators'} ·{' '}
        {full && !demo && r[0]?.ago >= defaultDays ? 'All dates' : periodLabel(full ? defaultDays : F.days)}
      </p>
      {elements(
        r.map((a, i) => (
          <button
            className={'chooser row'}
            style={{
              borderBottom: '1px solid var(--line)',
            }}
            onClick={(event) => {
              postPreview(id, i, full);
            }}
          >
            {demo ? (
              <img
                className={'brandtile'}
                width={'60'}
                height={'60'}
                src={asset('post' + a.p + '.webp')}
                alt={''}
              />
            ) : (
              <PostPreviewThumbnail post={a} />
            )}
            <div className={'grow'}>
              <b>{a.title}</b>
              <p className={'smallish muted'}>
                {a.name}
                {' · '}
                {a.platform}
                {' · '}
                {dateLabel(a.date)}
              </p>
            </div>
            <b>{a.views}</b>
            {ic('chevron-right')}
          </button>
        )),
      )}
    </>,
  );
}
function matchInfo(id) {
  if (!demo)
    return modal(
      'Why these creators?',
      <div className="stack">
        <p>Fit for {B(id).name} is shown as a percentage. Past work with this brand ranks highest, followed by similar sponsorships, related sponsorships and creator niche.</p>
        <p>Check availability, exclusivity and rates with the talent team before pitching.</p>
        {matches(id).map((c) => (
          <button className="chooser row" key={c.id} onClick={() => openCreator(c.id, id)}>
            {face(c.face)}
            <span>
              <b>{c.name}</b><FitScore match={B(id).recommendations.get(c.id)} />
              <br />
              {pitchIdea(id, c)}
            </span>
          </button>
        ))}
      </div>,
    );
  modal(
    'Why these creators?',
    <div className={'stack'}>
      <p>
        <b>
          {B(id).name}
          {'’s recent formats'}
        </b>
        <br />
        {B(id).angle}
        {'.'}
      </p>
      <p>
        {
          'These illustrative matches reflect format, language, audience and past category work. Open a profile to see a pitch idea and past partners. Rates are internal examples.'
        }
      </p>
      <p>
        {
          'Active exclusivity and availability restrictions block selection. Recheck dates and final commercials before proposing a creator.'
        }
      </p>
      <button
        className={'btn'}
        onClick={(event) => {
          openBrand(id);
        }}
      >
        {'Check all candidate profiles'}
      </button>
    </div>,
  );
}
// Examples of work imported from the campaign archive. Never add these to active pipeline totals.
function outreachLink(b) {
  const params = new URLSearchParams({ view: 'research', brand: b.key, days: F.days });
  if (F.platform !== 'All platforms') params.set('platform', F.platform);
  const chosen = selection(b.id);
  for (const cid of chosen) params.append('creatorId', cid);
  return '?' + params + '#directory';
}
function OutreachEntry({ brand }) {
  const { status } = useOutreachServices();
  const available = status?.aiAvailable || status?.gmailAvailable;
  return <a className="btn" href={outreachLink(brand)}>
    {available ? 'AI & Gmail outreach' : 'Manual draft only'}
  </a>;
}
function brandPage(b) {
  market?.setWindow(F.days, F.platform);
  const matched = matches(b.id);
  const manual = selection(b.id).filter(id => !matched.some(c => c.id === id) && !conflict(b.id, id)).map(C).filter(Boolean);
  const list = [...matched, ...manual];
  const s = stat(b),
    hasPosts = s.r.length > 0,
    all = !hasPosts,
    a = hasPosts ? s.r : allEvidence(b),
    e = a[detailIndex] || a[0];
  const locked = b.ids.filter((cid) => conflict(b.id, cid));
  return (
    <>
      <button
        className={'row review-back'}
        onClick={(event) => {
          if (history.state?.fromInsights) return history.back();
          go('discover');
        }}
      >
        {ic('chevron-left', 17)}
        {history.state?.fromInsights ? ' Insights' : ' Brand opportunities'}
      </button>
      {'\n '}
      <div className={'pagehead review-title'}>
        <div className={'row'}>
          {logo(b.id, 60)}
          <div>
            <h1>{b.name}</h1>
            <p>
              {b.category}
              {' · '}
              {brandRelation(b)}
              {b.collaborations?.length > 0 && ' · Last creator partnership ' + dateLabel(b.collaborations.map(p => p.date).sort().at(-1))}
            </p>
            <p className="muted smallish">{periodRange(F.days)}</p>
          </div>
        </div>
        {'\n '}
        {!demo && b.id !== 'samsung' && canSell() && (
          <OutreachEntry brand={b} />
        )}
        {liveDeals(b.id).map(deal => (
          <div key={deal.id}>
            <button className="btn dark" onClick={() => go('deal', deal.id, 'overview')}>Open opportunity</button>
            <p className="smallish">{deal.title} · {deal.owner} · {deal.due ? 'Due ' + dateLabel(deal.due) : 'No follow-up set'}</p>
          </div>
        ))}
        {canSell() ? (
          <button
            className={liveDeals(b.id).length ? 'btn' : 'btn dark'}
            onClick={(event) => {
              newDeal(b.id, selection(b.id));
            }}
          >
            {ic('plus')}
            {liveDeals(b.id).length ? ' New campaign' : ' New opportunity'}
          </button>
        ) : (
          ''
        )}
      </div>
      {'\n '}
      <div className={'brandpage'}>
        {'\n '}
        <div className={'stack review-media'}>
          <article className={'panel stack'}>
            {'\n '}
            <div className={'between'}>
              <h2>{'Recent collaborations'}</h2>
              <button
                className={'link smallish'}
                onClick={(event) => {
                  allPosts(b.id, all);
                }}
              >
                {'View all '}
                {a.length}
              </button>
            </div>
            {'\n '}
            <p className={'muted review-caption'}>
              {hasPosts
                ? `${s.posts} ad ${s.posts === 1 ? 'post' : 'posts'} from ${s.count} ${s.count === 1 ? 'creator' : 'creators'} · ${periodLabel(F.days)}${F.platform === 'All platforms' ? '' : ' · ' + F.platform}`
                : `No posts match the current filters. Showing all recorded activity.`}
            </p>
            {'\n '}
            <button
              className={'focus-shot'}
              aria-label={'Preview ' + e.title + ''}
              onClick={(event) => {
                postPreview(b.id, a.indexOf(e), all);
              }}
            >
              {demo ? (
                <img src={asset('post' + e.p + '.webp')} alt={e.title} />
              ) : (
                <PostPreviewThumbnail post={e} />
              )}
              <span>{ic('expand', 20)}</span>
            </button>
            {'\n '}
            <div>
              <h3>
                {e.name}
                {' · '}
                {e.title}
              </h3>
              <p
                className={'muted'}
                style={{
                  marginTop: '6px',
                }}
              >
                {e.platform}
                {' · '}
                {dateLabel(e.date)}
                {demo ? ' · Paid partnership' : ' · ' + e.tier} · {e.views} {e.metricLabel || 'views'}
              </p>
            </div>
            {'\n '}
            {a.length > 1 ? (
              <div className={'shotstrip'}>
                {elements(
                  a.slice(0, 5).map((p, i) => (
                    <button
                      aria-label={'See ' + p.title + ''}
                      aria-pressed={e === p}
                      className={e === p ? 'chosen' : ''}
                      onClick={(event) => {
                        detailIndex = i;
                        refresh();
                      }}
                    >
                      {demo ? (
                        <img src={asset('post' + p.p + '.webp')} alt={''} />
                      ) : (
                        <PostPreviewThumbnail post={p} />
                      )}
                    </button>
                  )),
                )}
              </div>
            ) : (
              ''
            )}
            {'\n '}
            <div className={'between'}>
              <button
                className={'link smallish'}
                onClick={(event) => {
                  allPosts(b.id, true);
                }}
              >
                {demo
                  ? 'All posts from 90 days'
                  : a[0].ago >= defaultDays
                    ? 'All recorded posts'
                    : 'All posts · ' + periodLabel(defaultDays)}
              </button>
              <button
                className={'iconbtn'}
                onClick={(event) => {
                  coverage();
                }}
                aria-label={'How ad posts are counted'}
              >
                {ic('info', 17)}
              </button>
            </div>
            {'\n '}
          </article>
        </div>
        {'\n '}
        <section className="panel review-fit">
          <div className="between wrap">
            <h2>Who to pitch</h2>
            <button className="link smallish" onClick={() => matchInfo(b.id)}>
              Why these matches?
            </button>
          </div>
          <p className="muted" style={{ marginTop: '7px' }}>{b.angle}</p>
          {canSell() && matched.length > 0 && <div className="between wrap">
            <span className="smallish muted">Confirm the brand and selected creators after reviewing the evidence.</span>
            <button className="link smallish" disabled={!matched.some(c => selection(b.id).includes(c.id))} onClick={() => {
              S.pitchReviews ??= {};
              S.pitchReviews[b.id] = matched.filter(c => selection(b.id).includes(c.id)).map(c => c.id);
              refresh();
            }}>Confirm brand and matches</button>
            {!liveDeals(b.id).length && <button className="link smallish" onClick={() => Out.edit('', '', b.id)}>Add contact</button>}
            {S.contacts.filter(k => k.brand === b.id).map(k => <button className="link smallish" key={k.id}
              onClick={() => Out.edit('', k.id, b.id)}>{k.name} · {k.status}</button>)}
            {S.pitchReviews?.[b.id]?.length > 0 &&
              <span className="smallish">Reviewed · {S.pitchReviews[b.id].map(id => C(id)?.name).join(', ')}</span>}
          </div>}
          <div className="pitch-list" role="region" aria-label="Creators to pitch" tabIndex={0}>
            {!matched.length && emptyMatch(b.id)}
            {elements(list.map(c => matchRow(b.id, c, true)))}
            {locked.length ? (
              <div className={'restrictions'}>
                {elements(locked.map((cid) => matchRow(b.id, C(cid), true)))}
              </div>
            ) : (
              ''
            )}
          </div>
          {list.length > 0 && pickFooter(b.id)}
        </section>
      </div>
    </>
  );
}
export {
  baseFilters,
  F,
  picks,
  compared,
  detailIndex,
  liveDeals,
  stat,
  selection,
  options,
  brandRelation,
  filterFields,
  filterBrands,
  applyBrandFilters,
  clearBrandFilters,
  discovery,
  updateResults,
  sortBrands,
  marketHead,
  brandRows,
  openBrand,
  coverage,
  emptyMatch,
  matchRow,
  pickFooter,
  togglePick,
  postPreview,
  allPosts,
  matchInfo,
  brandPage,
};
