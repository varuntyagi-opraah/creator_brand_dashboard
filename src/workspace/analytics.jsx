import { periodRange, R, esc, logo, dateLabel, face, money, go, refresh, el } from './core.jsx';
import {
  demo, market, S, brands, evidence, matches, stages, today, plus, B, owners,
  defaultDays, periodOptions, periodLabel,
} from './data.js';
import { dateRange } from '../lib/opportunities.js';
import { Select, elements, flags, ic, toast } from './ui.jsx';
import { F, openBrand } from './discover.jsx';
import { openDeal } from './pipeline.jsx';
const { analyticsPage, insights } = (() => {
  let days = defaultDays,
    category = '',
    page = 1,
    query = '',
    showAllCategories = false,
    metric = 'Brands',
    marketFilter = 'All',
    owner = 'All owners',
    selection = 'All';
  const salesMode = () => R.id === 'sales';
  const groups = {
    Audio: 'Consumer tech',
    Technology: 'Consumer tech',
    Wearables: 'Consumer tech',
    Grocery: 'Food & grocery',
    'Food delivery': 'Food & grocery',
    Fashion: 'Fashion & sport',
    Sportswear: 'Fashion & sport',
    Skincare: 'Beauty',
  };
  const sum = (a, key) => a.reduce((t, x) => t + Number(x[key] || 0), 0);
  const count = (a, key) => new Set(a.flatMap((x) => (x.accounts ? [...x.accounts] : [x[key]]))).size;
  const plural = (n, s) => n + ' ' + (n === 1 ? s : s === 'opportunity' ? 'opportunities' : s + 's');
  const rel = (b) => b.history !== 'New' || S.deals.some((d) => d.brand === b.id && d.stage === 'Won');
  let salesDays = 0;
  const salesData = () => S.deals.filter(d =>
    (owner === 'All owners' || d.owner === owner) &&
    (!salesDays || d.log?.at(-1)?.date >= dateRange(today, salesDays)[0])
  );
  function marketData() {
    market?.setWindow(days, 'All platforms');
    return brands
      .map((b) => {
        const posts = evidence(b).filter((e) => e.ago < days);
        const prior = rel(b),
          fit = matches(b.id);
        const history = S.deals.filter((d) => d.brand === b.id);
        const active = history.filter((d) => !['Won', 'Lost'].includes(d.stage));
        const suggested = !prior && fit.length > 0 && !history.length;
        const reviewed = fit.some(c => S.pitchReviews?.[b.id]?.includes(c.id));
        const route = S.contacts.some(k => k.brand === b.id && k.status === 'Verified' && k.email
          && !S.contacts.some(other => ['Bounced', 'Opted out'].includes(other.status)
            && other.email.toLowerCase() === k.email.toLowerCase()));
        return {
          b,
          posts,
          vol: posts.length,
          prior,
          fit,
          active,
          group: groups[b.category] || b.category,
          suggested,
          ready: suggested && reviewed && route,
          missing: [!reviewed && 'Review creator fit', !route && 'Verify a contact'].filter(Boolean).join(' · '),
        };
      })
      .filter((x) => x.vol)
      .sort((x, y) => y.vol - x.vol);
  }
  const marketRows = (a) =>
    a.filter(
      (x) =>
        x.b.name.toLowerCase().includes(query.trim().toLowerCase()) &&
        (!category || x.group === category) &&
        (marketFilter === 'All' ||
          (marketFilter === 'Ready to pitch'
            ? x.ready
            : marketFilter === 'Has suggestions' ? x.suggested
            : marketFilter === 'No prior deal'
              ? !x.prior
              : marketFilter === 'Worked with Opraah'
                ? x.prior
                : !x.fit.length)),
    );
  const isActive = (d) => stages.slice(0, 6).includes(d.stage);
  const late = (d) => !['Won', 'Lost'].includes(d.stage) && d.due && d.due < today;
  const allocation = (d, status) =>
    sum(
      Object.values(d.outcome || {}).filter((a) => a.status === status),
      'amount',
    );
  const salesRows = (a) =>
    a.filter(
      (d) =>
        selection === 'All' ||
        (selection === 'Active pipeline'
          ? isActive(d)
          : selection === 'Overdue'
            ? late(d)
            : selection === 'Needs acceptance'
              ? d.stage === 'Won' && allocation(d, 'Pending') > 0
              : selection === 'Closed'
                ? ['Won', 'Lost'].includes(d.stage)
                : d.stage === selection),
    );
  const choose = (label, key, list, current) => (
    <Select
      aria-label={label}
      onChange={(event) => {
        insights.set(key, event.currentTarget.value);
      }}
    >
      {elements(list.map((v) => <option {...flags(current === v ? 'selected' : '')}>{esc(v)}</option>))}
    </Select>
  );
  function marketPanel() {
    const a = marketData(),
      ready = a.filter((x) => x.ready),
      suggested = a.filter((x) => x.suggested),
      newCount = a.filter((x) => !x.prior).length;
    const chart = [...new Set(a.map((x) => x.group))]
      .map((g) => {
        const rows = a.filter((x) => x.group === g);
        const value = (list) => (metric === 'Brands' ? list.length : sum(list, 'vol'));
        return {
          g,
          total: value(rows),
          prior: value(rows.filter((x) => x.prior)),
        };
      })
      .sort((x, y) => y.total - x.total);
    const max = Math.max(...chart.map((r) => r.total), 1);
    return (
      <>
        <section className={'ai-lead between wrap'}>
          {'\n      '}
          <div>
            <h2>
              <button className="link" onClick={() => insights.set('focus', 'Has suggestions')}>{suggested.length} · Has suggestions</button>
              {'  '}
              <button className="link" onClick={() => insights.set('focus', 'Ready to pitch')}>{ready.length} · Ready to pitch</button>
            </h2>
            {'\n      '}
            <p className={'muted'}>
              {plural(a.length, 'active brand')}
              {' · '}
              {plural(sum(a, 'vol'), demo ? 'disclosed ad post' : 'promotion')}
              {' · '}
              {newCount}
              {demo ? ' with no prior deal' : ' without prior work'}
            </p>
          </div>
          {'\n      '}
          <button
            className={'btn dark'}
            onClick={(event) => {
              insights.set('focus', 'Has suggestions');
            }}
          >
            {ic('scan-search')}
            {' Review prospects'}
          </button>
          {'\n    '}
        </section>
        {'\n    '}
        <div className={'ai-market'}>
          {'\n      '}
          <section className={'panel ai-chart'}>
            {'\n        '}
            <div className={'between wrap'}>
              <h2>{'Activity by category'}</h2>
              {'\n          '}
              <div className={'p-view'}>
                {elements(
                  ['Brands', 'Ad posts'].map((m) => (
                    <button
                      aria-pressed={metric === m}
                      onClick={(event) => {
                        insights.set('metric', m);
                      }}
                    >
                      {m}
                    </button>
                  )),
                )}
              </div>
              {'\n        '}
            </div>
            {'\n        '}
            <div className={'ai-legend row wrap'}>
              <span>{demo ? 'Worked with Opraah' : 'Past collaboration or win'}</span>
              <span>{'No prior deal'}</span>
            </div>
            {'\n        '}
            <div className={'ai-bars'}>
              {elements(
                (showAllCategories ? chart : chart.slice(0, 8)).map(({ g, total, prior }) => (
                  <button
                    className={'ai-bar ' + (g === category ? 'ai-chosen' : '') + ''}
                    aria-pressed={g === category}
                    aria-label={
                      '' +
                      esc(g) +
                      ' · ' +
                      total +
                      ' ' +
                      metric.toLowerCase() +
                      ' · ' +
                      prior +
                      ' with prior work, ' +
                      (total - prior) +
                      ' without'
                    }
                    onClick={(event) => {
                      insights.set('category', esc(g));
                    }}
                    title={
                      '' +
                      esc(g) +
                      ' · ' +
                      prior +
                      ' with prior work, ' +
                      (total - prior) +
                      ' without prior work'
                    }
                  >
                    {'\n          '}
                    <span>{esc(g)}</span>
                    <span className={'ai-track'} aria-hidden={'true'}>
                      <span
                        className={'ai-fill'}
                        style={{
                          width: '' + (prior / max) * 100 + '%',
                        }}
                      >
                        {prior ? prior : ''}
                      </span>
                      <span
                        className={'ai-fill ai-new'}
                        style={{
                          width: '' + ((total - prior) / max) * 100 + '%',
                        }}
                      >
                        {total - prior || ''}
                      </span>
                    </span>
                    <b>{total}</b>
                    {'\n        '}
                  </button>
                )),
              )}
            </div>
            {'\n      '}
            {chart.length > 8 && <button className="link" aria-expanded={showAllCategories}
              onClick={() => { showAllCategories = !showAllCategories; refresh(); }}>
              {showAllCategories ? 'Show top 8' : 'Show all ' + chart.length + ' categories'}
            </button>}
          </section>
          {'\n      '}
          <section className={'panel ai-side stack'}>
            <h2>Prospects to review</h2>
            {chart.some(item => item.g === 'Unclassified') && <button className="link" onClick={() => insights.set('category', 'Unclassified')}>Review unclassified brands</button>}
            {'\n        '}
            <p className={'muted'}>{'Matched brands with no previous work or recorded opportunities.'}</p>
            {'\n        '}
            <div>
              {elements(
                suggested.slice(0, 4).map((x) => (
                  <button
                    className={'ai-mini row'}
                    onClick={(event) => {
                      openBrand(x.b.id, days);
                    }}
                  >
                    {logo(x.b.id, 37)}
                    <span className={'grow'}>
                      <b>{esc(x.b.name)}</b>
                      <span className={'smallish muted'}>
                        {plural(x.vol, 'post')}
                        {' · '}
                        {x.fit.length}
                        {' roster '}
                        {x.fit.length === 1 ? 'match' : 'matches'}
                      </span>
                    </span>
                    {ic('chevron-right', 16)}
                  </button>
                )),
              ) || <p className={'muted'}>{'No new prospects match the roster for this period.'}</p>}
            </div>
            {'\n        '}
            {a.some((x) => !x.fit.length) ? (
              <button
                className={'ai-gap between'}
                onClick={(event) => {
                  insights.set('focus', 'Roster gap');
                }}
              >
                <span>
                  {ic('users', 17)} {plural(a.filter((x) => !x.fit.length).length, 'brand')}
                  {' without a match'}
                </span>
                {ic('chevron-right', 15)}
              </button>
            ) : (
              ''
            )}
            {'\n      '}
          </section>
          {'\n    '}
        </div>
        {'\n    '}
        <p className={'ai-foot muted smallish'}>
          {demo ? 'Sample of monitored creators only' : 'Monitored creators'} ·{' '}
          {dateLabel(dateRange(market?.latest || today, days)[0])} –{' '}
          {dateLabel(market?.latest || today)} {(market?.latest || today).slice(0, 4)}. Post counts cannot
          establish spend. A brand appears once in its primary category.
        </p>
        {'\n    '}
        {marketTable(a)}
      </>
    );
  }
  function marketTable(a) {
    const rows = marketRows(a);
    const pages = Math.max(1, Math.ceil(rows.length / 25));
    page = Math.min(page, pages);
    const visible = rows.slice((page - 1) * 25, page * 25);
    return (
      <div className={'ai-report'} id={'ai-report'}>
        <div className={'between wrap'}>
          <div className={'row wrap'}>
            <h2 tabIndex={-1} aria-live="polite">
              {esc(category || (marketFilter === 'All' ? 'All categories' : marketFilter))}
              {' ('}
              {rows.length}
              {')'}
            </h2>
            {category ? (
              <button
                className={'link smallish'}
                onClick={(event) => {
                  insights.set('category', '');
                }}
              >
                {'Clear category'}
              </button>
            ) : (
              ''
            )}
          </div>
          {'\n      '}
          {choose(
            'Brand relationship',
            'market',
            ['All', 'Has suggestions', 'Ready to pitch', 'No prior deal', 'Worked with Opraah', 'Roster gap'],
            marketFilter,
          )}
        </div>
        {'\n      '}
        <div className="row wrap ai-controls">
          <input aria-label="Search report brands" type="search" placeholder="Search brands…" value={query}
            onChange={event => { query = event.target.value; page = 1; refresh(); }} />
          <button className="btn sm" disabled={page <= 1} onClick={() => insights.set('page', page - 1)}>Previous</button>
          <span>Page {page} of {pages}</span>
          <button className="btn sm" disabled={page >= pages} onClick={() => insights.set('page', page + 1)}>Next</button>
        </div>
        {rows.length ? (
          <div className={'tablewrap'}>
            <table className="table market-report">
              <thead>
                <tr>
                  <th>{'Brand'}</th>
                  <th>{'Ad posts'}</th>
                  <th>{'External creators'}</th>
                  <th>{'Relationship'}</th>
                  <th>{'Roster matches'}</th>
                  <th>{'Open opportunities'}</th>
                  <th></th>
                </tr>
              </thead>
              {'\n      '}
              <tbody>
                {elements(
                  visible.map((x) => (
                    <tr key={x.b.id}
                      onClick={(event) => {
                        history.replaceState({ reportBrand: x.b.id }, '');
                        openBrand(x.b.id, days);
                      }}
                    >
                      {'\n        '}
                      <td>
                        <button
                          className={'row bold'} data-report-brand={x.b.id}
                          onClick={(event) => {
                            event.stopPropagation();
                            history.replaceState({ reportBrand: x.b.id }, '');
                            openBrand(x.b.id, days);
                          }}
                        >
                          {logo(x.b.id, 34)}
                          {esc(x.b.name)}
                        </button>
                      </td>
                      {'\n        '}
                      <td>{x.vol}</td>
                      <td>{count(x.posts, 'name')}</td>
                      <td>{relationship(x)}
                        {x.suggested && <p className="smallish muted">{x.ready ? 'Ready to pitch' : x.missing}</p>}
                      </td>
                      {'\n        '}
                      <td>
                        {x.fit.length ? (
                          <div className={'row'}>
                            <div className={'ai-portraits'}>
                              {elements(x.fit.slice(0, 3).map((c) => face(c.face, 30)))}
                            </div>
                            {x.fit.length}
                          </div>
                        ) : (
                          <span className={'tag warn'}>{'No match'}</span>
                        )}
                      </td>
                      {'\n        '}
                      <td>{x.active.length}</td>
                      <td>{ic('chevron-right', 16)}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        ) : (
          empty()
        )}
        {'\n    '}
      </div>
    );
  }
  function relationship(x) {
    return x.prior
      ? demo
        ? 'Worked with Opraah'
        : x.b.history === 'Past'
          ? 'Past collaboration'
          : 'Won in pipeline'
      : demo
        ? 'No prior deal'
        : 'No past work recorded';
  }
  function empty() {
    return (
      <div className={'empty'}>
        {'No records match these filters. '}
        <button
          className={'link'}
          onClick={(event) => {
            insights.set('clear', '');
          }}
        >
          {'Clear filters'}
        </button>
      </div>
    );
  }
  function sales() {
    const a = salesData(),
      won = a.filter((d) => d.stage === 'Won'),
      lost = a.filter((d) => d.stage === 'Lost'),
      closed = won.length + lost.length;
    const active = a.filter(isActive),
      priced = active.filter((d) => d.value != null && d.value !== '');
    const pending = won.reduce((t, d) => t + allocation(d, 'Pending'), 0);
    const stale = a.filter(late),
      max = Math.max(...stages.map((s) => a.filter((d) => d.stage === s).length), 1);
    const tile = (key, label, value, hint) => (
      <button
        className={'ai-stat'}
        onClick={(event) => {
          insights.set('selection', key);
        }}
      >
        <span className={'bold'}>{label}</span>
        <b className={'num'}>{value}</b>
        <span className={'muted smallish'}>{hint}</span>
      </button>
    );
    return (
      <>
        <div className={'ai-stats'}>
          {'\n      '}
          {tile(
            'Active pipeline',
            'Active pipeline',
            money(sum(priced, 'value')),
            priced.length + ' of ' + active.length + ' active deals priced',
          )}
          {'\n      '}
          {tile(
            'Closed',
            'Brand win rate',
            closed ? Math.round((won.length / closed) * 100) + '%' : '—',
            won.length + ' won · ' + lost.length + ' lost',
          )}
          {'\n      '}
          {tile(
            'Won',
            'Creator-accepted revenue',
            money(sum(won, 'recognized')),
            money(sum(won, 'value')) + ' confirmed by brands',
          )}
          {'\n      '}
          {tile(
            'Needs acceptance',
            'Pending acceptance',
            money(pending),
            plural(won.filter((d) => allocation(d, 'Pending') > 0).length, 'deal') + ' awaiting decisions',
          )}
          {'\n    '}
        </div>
        {'\n    '}
        <div className={'ai-market'}>
          <section className={'panel ai-chart'}>
            {'\n      '}
            <h2>{'Opportunities by stage'}</h2>
            {'\n      '}
            <p className={'muted ai-sub'}>
              {plural(a.length, 'opportunity')}
              {' · current stages as of '}
              {dateLabel(today)}
              {' 2026'}
            </p>
            {'\n      '}
            <div className={'ai-bars ai-salesbars'}>
              {elements(
                stages.map((s, i) => {
                  const k = a.filter((d) => d.stage === s).length;
                  return (
                    <button
                      className={'ai-bar ' + (selection === s ? 'ai-chosen' : '') + ''}
                      onClick={(event) => {
                        insights.set('selection', s);
                      }}
                    >
                      <span>{s}</span>
                      <span className={'ai-track'}>
                        <span
                          className={'ai-fill ai-stage ai-stage' + i + ''}
                          style={{
                            width: '' + (k / max) * 100 + '%',
                          }}
                        ></span>
                      </span>
                      <b>{k}</b>
                    </button>
                  );
                }),
              )}
            </div>
            {'\n    '}
          </section>
          {'\n    '}
          <section className={'panel ai-side'}>
            {'\n      '}
            <div className={'between'}>
              <h2>{'Overdue follow-ups'}</h2>
              <button
                className={'tag ' + (stale.length ? 'bad' : '') + ''}
                onClick={(event) => {
                  insights.set('selection', 'Overdue');
                }}
              >
                {stale.length}
                {' overdue'}
              </button>
            </div>
            {'\n      '}
            <div>
              {elements(
                stale
                  .sort((x, y) => x.due.localeCompare(y.due))
                  .slice(0, 3)
                  .map((d) => mini(d, d.owner + ' · Due ' + dateLabel(d.due))),
              ) || <p className={'muted ai-sub'}>{'No overdue tasks.'}</p>}
            </div>
            {'\n      '}
            <div className={'line'}></div>
            <h2>{'Lost opportunities'}</h2>
            {'\n      '}
            <div>
              {elements(lost.slice(0, 3).map((d) => mini(d, d.reason || 'Reason not recorded'))) || (
                <p className={'muted ai-sub'}>{'No lost opportunities.'}</p>
              )}
            </div>
            {'\n      '}
            {lost.length > 3 ? (
              <button
                className={'link'}
                onClick={(event) => {
                  insights.set('selection', 'Lost');
                }}
              >
                {'View all losses'}
              </button>
            ) : (
              ''
            )}
            {'\n    '}
          </section>
        </div>
        {'\n    '}
        <p className={'ai-foot muted smallish'}>
          {
            'Active pipeline sums priced opportunities through negotiation. Nurturing is excluded. Win rate is the share of closed opportunities won. Revenue counts accepted creators only.'
          }
        </p>
        {'\n    '}
        {salesTable(a)}
      </>
    );
  }
  function mini(d, description) {
    return (
      <button
        className={'ai-mini row'}
        onClick={(event) => {
          openDeal(d.id);
        }}
      >
        {logo(d.brand, 36)}
        <span className={'grow'}>
          <b>
            {esc(B(d.brand).name)}
            {' · '}
            {esc(d.title)}
          </b>
          <span className={'muted smallish'}>{esc(description)}</span>
        </span>
        {ic('chevron-right', 16)}
      </button>
    );
  }
  function salesTable(a) {
    const rows = salesRows(a);
    return (
      <section className={'ai-report'} id={'ai-report'}>
        <div className={'between wrap'}>
          <h2>
            {'Opportunities ('}
            {rows.length}
            {')'}
          </h2>
          {choose(
            'Deal group',
            'selection',
            ['All', 'Active pipeline', 'Overdue', 'Needs acceptance', 'Closed', ...stages],
            selection,
          )}
        </div>
        {'\n    '}
        {rows.length ? (
          <div className={'tablewrap'}>
            <table className={'table'}>
              <thead>
                <tr>
                  <th>{'Opportunity'}</th>
                  <th>{'Owner'}</th>
                  <th>{'Current stage'}</th>
                  <th>{'Brand value'}</th>
                  <th>{'Accepted'}</th>
                  <th>{'Next step or outcome'}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {elements(
                  rows.map((d) => (
                    <tr
                      onClick={(event) => {
                        openDeal(d.id);
                      }}
                    >
                      {'\n      '}
                      <td>
                        <button
                          className={'row'}
                          onClick={(event) => {
                            event.stopPropagation();
                            openDeal(d.id);
                          }}
                        >
                          {logo(d.brand, 34)}
                          <span>
                            <b>{esc(B(d.brand).name)}</b>
                            <br />
                            {esc(d.title)}
                          </span>
                        </button>
                      </td>
                      {'\n      '}
                      <td>{esc(d.owner)}</td>
                      <td>{esc(d.stage)}</td>
                      <td>{d.value == null ? '—' : money(d.value)}</td>
                      <td>{d.stage === 'Won' ? money(d.recognized) : '—'}</td>
                      {'\n      '}
                      <td className={late(d) ? 'p-late' : ''}>{esc(result(d))}</td>
                      <td>{ic('chevron-right', 16)}</td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        ) : (
          empty()
        )}
      </section>
    );
  }
  function result(d) {
    if (d.stage === 'Lost') return d.reason || 'Reason not recorded';
    if (d.stage === 'Won')
      return allocation(d, 'Pending') > 0
        ? 'Awaiting creators'
        : d.campaign
          ? 'Campaign saved'
          : d.recognized
            ? 'Ready for handoff'
            : 'No accepted work';
    return (d.next || 'No task') + (d.due ? ' · ' + dateLabel(d.due) : '');
  }
  function analyticsPage() {
    const salesTab = salesMode();
    if (days !== F.days) {
      days = F.days;
      query = '';
      page = 1;
      category = '';
      marketFilter = 'All';
    }
    return (
      <div className={'ai-page'}>
        {'\n      '}
        <div className={'pagehead'}>
          <div>
            <h1>{'Insights'}</h1>
            <p className={'muted'}>
              {salesTab
                ? (demo ? 'Sample outcomes' : 'Local outcomes') + ' · Latest deal activity · ' + (salesDays ? dateLabel(dateRange(today, salesDays)[0]) + ' – ' + dateLabel(today) : 'All dates')
                : demo
                  ? 'Market activity · Sample data'
                  : 'Market activity · Opraah research'}
              {!salesTab && <span> · {periodRange(days)}</span>}
            </p>
          </div>
          {'\n      '}
          <div className={'row wrap'}>
            {salesTab
              ? <>
                <select aria-label="Sales period" value={salesDays} onChange={event => insights.set('salesDays', Number(event.target.value))}>
                  <option value={0}>All dates</option>
                  {[7, 30, 90].map(n => <option key={n} value={n}>Last {n} days</option>)}
                </select>
                {choose('Owner', 'owner', ['All owners', ...owners], owner)}
              </>
              : (
                <Select aria-label="Period" onChange={(event) => insights.set('days', Number(event.target.value))}>
                  {periodOptions.map((n) => (
                    <option key={n} value={n} selected={n === days}>{periodLabel(n)}</option>
                  ))}
                </Select>
              )}
            {'\n      '}
            <button
              className={'btn'}
              onClick={(event) => {
                insights.exportCSV();
              }}
            >
              {ic('download', 16)}
              {' Export table'}
            </button>
          </div>
        </div>
        {'\n      '}
        <div className={'tabs'}>
          <button
            className={!salesTab ? 'active' : ''}
            onClick={(event) => {
              go('analytics');
            }}
          >
            {'Market overview'}
          </button>
          <button
            className={salesTab ? 'active' : ''}
            onClick={(event) => {
              go('analytics', 'sales');
            }}
          >
            {'Sales results'}
          </button>
        </div>
        {'\n      '}
        {salesTab ? (!demo && !S.deals.length ? <div className="empty">No records in this browser</div> : sales()) : marketPanel()}
        {'\n    '}
      </div>
    );
  }
  const insights = {
    set(key, value) {
      if (key === 'page') page = value;
      else if (key !== 'metric') page = 1;
      if (key === 'days') {
        days = value;
        query = '';
        F.days = value;
        category = '';
        marketFilter = 'All';
      }
      if (key === 'metric') metric = value;
      if (key === 'focus') {
        query = '';
        category = '';
        marketFilter = value;
      }
      if (key === 'category') {
        query = '';
        category = category === value ? '' : value;
        marketFilter = 'All';
      }
      if (key === 'market') marketFilter = value;
      if (key === 'salesDays') {
        salesDays = value;
        selection = 'All';
      }
      if (key === 'owner') {
        owner = value;
        selection = 'All';
      }
      if (key === 'selection') selection = value;
      if (key === 'clear') {
        query = '';
        marketFilter = 'All';
        category = '';
        owner = 'All owners';
        salesDays = 0;
        selection = 'All';
      }
      refresh();
      if (['focus', 'category', 'selection', 'page'].includes(key)) {
        const report = el('ai-report');
        report?.querySelector('h2')?.focus({ preventScroll: true });
        report?.scrollIntoView({ block: 'start' });
      }
    },
    exportCSV() {
      const rows = salesMode()
        ? [
            ['Brand', 'Opportunity', 'Owner', 'Stage', 'Value INR', 'Accepted INR', 'Next step or outcome'],
            ...salesRows(salesData()).map((d) => [
              B(d.brand).name,
              d.title,
              d.owner,
              d.stage,
              d.value ?? '',
              d.recognized || 0,
              result(d),
            ]),
          ]
        : [
            [
              'Brand',
              'Category',
              'Days',
              'Ad posts',
              'External creators',
              'Relationship',
              'Roster matches',
              'Open opportunities',
            ],
            ...marketRows(marketData()).map((x) => [
              x.b.name,
              x.group,
              days,
              x.vol,
              count(x.posts, 'name'),
              relationship(x),
              x.fit.length,
              x.active.length,
            ]),
          ];
      if (rows.length === 1) return toast('No rows to export. Clear the filters first.');
      const csv = rows
        .map((row) =>
          row
            .map(
              (v) =>
                '"' +
                String(v)
                  .replace(/^[\s]*[=+@-]/, "'$&")
                  .replace(/"/g, '""') +
                '"',
            )
            .join(','),
        )
        .join('\r\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(
        new Blob(['\uFEFF', csv], {
          type: 'text/csv;charset=utf-8;',
        }),
      );
      a.download =
        'Opraah-' + (salesMode() ? 'Sales' : 'Market') + (demo ? '-Sample-' : '-') + today + '.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    },
  };
  return {
    analyticsPage,
    insights,
  };
})();
export { analyticsPage, insights };
