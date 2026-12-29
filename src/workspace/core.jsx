import {
  asset,
  elements,
  flags,
  ic,
  modal,
  paint,
  closeModal,
  SectionSlot,
  updateSection,
  drawer,
} from './ui.jsx';
import { dateRange } from '../lib/opportunities.js';
import { demo, market, today, S, save, D, B, brands, creators, initialState } from './data.js';
import { dealPage, pipelinePage, openDeal } from './pipeline.jsx';
import { brandPage, discovery, openBrand, F, baseFilters, coverage } from './discover.jsx';
import { inboxPage, profileContact } from './outreach.jsx';
import { analyticsPage } from './analytics.jsx';
import { creatorPage, listsPage, openCreator } from './roster.jsx';
import { handoffNotes } from './handoff.jsx';
import { Logo } from '../components/ui.jsx';
import { brandMarkCredit } from '../lib/brand-marks.js';
const el = (id) => document.getElementById(id);
const esc = (value) => String(value ?? '');
const money = (n) =>
  '₹' +
  Number(n || 0).toLocaleString('en-IN', {
    maximumFractionDigits: 0,
  });
const dateLabel = (s) =>
  !s
    ? '—'
    : new Date(s.slice(0, 10) + 'T00:00:00Z').toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
        ...(s.slice(0, 4) !== '2026'
          ? {
              year: 'numeric',
            }
          : {}),
      });
function periodRange(days) {
  const latest = market?.latest || today;
  const [start] = dateRange(latest, days);
  return dateLabel(start) + ' – ' + dateLabel(latest) + ' · Latest post ' + dateLabel(latest);
}
const uid = () => 'r' + Math.random().toString(36).slice(2, 11);
const face = (n, z = 36) =>
  !demo ? (
    n ? (
      <img className="avatar" src={n} width={z} height={z} alt="" />
    ) : (
      <span className="avatar workspace-initials" style={{ '--initials-size': z + 'px' }}>
        {ic('users', z * 0.52)}
      </span>
    )
  ) : (
    <img className={'avatar'} src={asset('face' + (n % 25) + '.webp')} alt={''} width={z} height={z} />
  );
const logo = (b, z = 40) =>
  !demo ? (
    B(b)?.mark ? (
      <img className="brandtile" src={B(b).mark} title={brandMarkCredit(B(b).name)} alt="" width={z} height={z} />
    ) : (
      <span className="brandtile workspace-initials" title="Brand logo unavailable" style={{ '--initials-size': z + 'px' }}>
        {B(b)?.name.slice(0, 2).toUpperCase()}
      </span>
    )
  ) : (
    <img className={'brandtile'} src={asset('' + b + '.webp')} alt={''} width={z} height={z} />
  );
const canSell = () => S.role === 'Sales' || S.role === 'VP';
const canList = () => S.role !== 'Leadership';
const navs = {
  discover: 'Discover',
  creators: 'Creators',
  lists: 'Shortlists',
  pipeline: 'Pipeline',
  inbox: 'Inbox',
  analytics: 'Insights',
};
const R = {};
function go(page, id = '', tab = '') {
  let h = '#/' + [page, id, tab].filter(Boolean).join('/');
  if (location.hash === h) render();
  else if (R.page === 'analytics' && page === 'brand') {
    history.pushState({ fromInsights: true }, '', h);
    render();
  } else location.hash = h;
}
const navIcons = {
  discover: 'compass',
  creators: 'users',
  lists: 'bookmark',
  pipeline: 'chart-no-axes-column-increasing',
  inbox: 'mail',
  analytics: 'chart-spline',
};
function currentSection() {
  if (R.page === 'deal') return 'pipeline';
  if (R.page === 'brand' || (R.page === 'inbox' && !canSell())) return 'discover';
  return navs[R.page] ? R.page : 'discover';
}
function railContents() {
  const tab = currentSection(),
    unread = S.messages.filter((m) => m.incoming && m.unread).length;
  return (
    <>
      <nav className={'rail-nav'} aria-label={'Workspace'}>
        {elements(
          Object.keys(navs)
            .filter((n) => n !== 'inbox' || canSell())
            .map((n) => (
              <>
                {n === 'pipeline' ? <hr /> : ''}
                <button
                  title={navs[n]}
                  aria-label={
                    '' + navs[n] + '' + (n === 'inbox' && unread ? ', ' + unread + ' unread' : '') + ''
                  }
                  {...flags(tab === n ? 'aria-current="page"' : '')}
                  onClick={(event) => {
                    go(n);
                  }}
                >
                  {ic(navIcons[n], 26)}
                  <span>{navs[n]}</span>
                  {n === 'inbox' && unread ? <span className={'rail-count'}>{unread}</span> : ''}
                </button>
              </>
            )),
        )}
      </nav>
      {'\n '}
      <div className={'rail-base'}>
        <button
          className={'sample-label'}
          onClick={(event) => {
            demo ? demoGuide() : workspaceGuide();
          }}
          title={demo ? 'Sample data and demo guide' : 'Workspace options'}
          aria-label={demo ? 'Sample data and demo guide' : 'Workspace options'}
        >
          <span>{demo ? 'Sample data' : 'Workspace'}</span>
          {ic('circle-play', 20)}
        </button>
        {'\n '}
        <button
          className={'user-switch'}
          aria-label={'Switch role, current role ' + S.role + ''}
          onClick={(event) => {
            roles();
          }}
          title={(demo ? 'Abhisar' : 'Opraah') + ' · ' + S.role}
        >
          {face(demo ? 21 : null, 52)}
          <span>
            <b>{demo ? 'Abhisar' : 'Opraah'}</b>
            <br />
            {S.role}
          </span>
          {ic('chevron-down', 22)}
        </button>
      </div>
    </>
  );
}
function mobileMenu() {
  modal('Workspace', <div className={'mobile-rail'}>{railContents()}</div>, 380);
}
function drawNav() {
  const tab = currentSection();
  return (
    <>
      <aside className={'workspace-rail'}>
        <button
          className={'wordmark'}
          onClick={(event) => {
            go('discover');
          }}
          aria-label={'Opraah home'}
        >
          <Logo decorative />
          <img className={'op-mark'} src={asset('mark.png')} alt={''} />
        </button>
        {railContents()}
      </aside>
      {'\n '}
      <div className={'mast-wrap'}>
        <div className={'masthead'}>
          {'\n '}
          <button
            className={'menu-switch'}
            onClick={(event) => {
              mobileMenu();
            }}
            aria-label={'Open navigation'}
          >
            {ic('menu', 23)}
          </button>
          {'\n '}
          <div className={'crumb'}>
            {ic('briefcase-business', 23)}
            <span>{'Intelligence'}</span>
            <span>{'/'}</span>
            <b>{navs[tab]}</b>
            {['pipeline', 'inbox', 'analytics'].includes(tab) && (
              <small className="tag">{demo ? 'Sample data' : 'Local · This browser'}</small>
            )}
          </div>
          {'\n '}
          <button
            className={'workspace-search'}
            onClick={(event) => {
              quickSearch();
            }}
            aria-label={'Search workspace'}
            aria-keyshortcuts={'Meta+k Control+k'}
          >
            {ic('search', 22)}
            <span>{'Search brands, creators...'}</span>
            <kbd>{'⌘ K'}</kbd>
          </button>
          {'\n '}
        </div>
      </div>
    </>
  );
}
function refresh() {
  save();
  let t = R.page;
  const content =
    t === 'deal' && D(R.id)
      ? dealPage(D(R.id), R.tab || 'overview')
      : t === 'brand' && B(R.id)
        ? brandPage(B(R.id))
        : t === 'pipeline'
          ? pipelinePage()
          : t === 'inbox' && canSell()
            ? inboxPage()
            : t === 'analytics'
              ? analyticsPage()
              : t === 'creators'
                ? creatorPage()
                : t === 'lists'
                  ? listsPage()
                  : discovery();
  document.title =
    (t === 'deal' && D(R.id)
      ? D(R.id).title
      : t === 'brand' && B(R.id)
        ? B(R.id).name
        : navs[t] || 'Discover') + ' · Opraah';
  paint(drawNav(), content, R);
}
function render() {
  closeModal();
  let [page, id, tab] = location.hash.replace(/^#\/?/, '').split('/');
  Object.assign(R, {
    page: page || 'discover',
    id,
    tab,
  });
  refresh();
  window.scrollTo(0, 0);
  if (page === 'analytics' && history.state?.reportBrand) {
    const target = document.querySelector('#ai-report [data-report-brand="' + CSS.escape(history.state.reportBrand) + '"]');
    target?.focus();
  }
}
function roles() {
  modal(
    'Switch workspace view',
    <>
      <p className={'muted'}>
        {demo
          ? 'Preview how the same sample data looks to each team.'
          : 'View this workspace from each team’s perspective.'}
      </p>
      <div
        className={'stack'}
        style={{
          gap: '5px',
          marginTop: '16px',
        }}
      >
        {elements(
          [
            ['Sales', 'Prospect, pitch and manage opportunities.'],
            ['VP', 'Review team performance and manage deals.'],
            ['Leadership', 'Review market activity and results in read-only mode.'],
            ['Talent', 'Manage shortlists and confirm creator decisions.'],
          ].map(([r, x]) => (
            <button
              className={'chooser between ' + (S.role === r ? 'current' : '') + ''}
              onClick={(event) => {
                S.role = r;
                save();
                go(
                  r === 'Talent'
                    ? 'pipeline'
                    : r === 'Leadership'
                      ? 'analytics'
                      : r === 'VP'
                        ? 'pipeline'
                        : 'discover',
                  r === 'Leadership' ? 'sales' : '',
                );
              }}
            >
              <div>
                <b>{r}</b>
                <p className={'muted smallish'}>{x}</p>
              </div>
              {ic(S.role === r ? 'check' : 'chevron-right')}
            </button>
          )),
        )}
      </div>
    </>,
    465,
  );
}
function quickSearch() {
  modal(
    'Search workspace',
    <>
      <input
        type={'search'}
        id={'jump'}
        placeholder={'Brand, creator, contact or campaign'}
        onInput={(event) => {
          targets(event.currentTarget.value);
        }}
      />
      <div id={'hits'}>
        <SectionSlot name={'hits'}></SectionSlot>
      </div>
    </>,
  );
  targets('');
  el('jump').focus();
}
function targets(q) {
  const query = q.trim().toLowerCase();
  const matching = (name, info) => (name + ' ' + info).toLowerCase().includes(query);
  let hits = [
    ...brands
      .filter((b) => matching(b.name, b.category))
      .slice(0, 9)
      .map((b) => [b.name, b.category, logo(b.id, 32), () => openBrand(b.id)]),
    ...creators
      .filter((c) => matching(c.name, c.niche))
      .slice(0, 9)
      .map((c) => [c.name, c.niche, face(c.face, 32), () => openCreator(c.id)]),
    ...S.deals.map((d) => [
      d.title,
      B(d.brand).name + ' · ' + d.stage,
      logo(d.brand, 32),
      () => openDeal(d.id),
    ]),
    ...(canSell()
      ? S.contacts.map((k) => {
          let d =
            S.deals.find((v) => v.brand === k.brand && v.contact === k.id) ||
            S.deals.find((v) => v.brand === k.brand);
          return [
            k.name,
            k.role + ' · ' + B(k.brand).name,
            face(demo ? (k.face ?? 7) : null, 32),
            d ? () => profileContact(d.id, k.id) : () => openBrand(k.brand),
          ];
        })
      : []),
  ];
  updateSection(
    'hits',
    elements(
      hits
        .filter((a) => matching(a[0], a[1]))
        .slice(0, 9)
        .map(([a, b, i, f]) => (
          <button className={'chooser row'} onClick={f}>
            {i}
            <span className={'grow'}>
              <b>{esc(a)}</b>
              <br />
              <span className={'small muted'}>{esc(b)}</span>
            </span>
            {ic('chevron-right')}
          </button>
        )),
    ) || <div className={'empty'}>{'No results. Try another name.'}</div>,
  );
}
function workspaceGuide() {
  drawer(
    'Workspace',
    <div className="stack">
      <h2>Opraah research</h2>
      <p>
        {brands.length} brands · {creators.length} roster profiles · Posts through {dateLabel(market.latest)}
      </p>
      <a className="btn dark" href="?view=research">
        Research, AI drafts &amp; Gmail
      </a>
      <a className="btn" href="?view=historical">
        50-creator archive
      </a>
      <button className="btn" onClick={coverage}>
        How posts and collaborations are counted
      </button>
      <p>
        Shortlists, contacts, pipeline and inbox records stay in this browser. Switch roles to view each
        team’s workflow. Log emails and replies manually.
      </p>
      <a className="btn" href="?view=demo">
        Explore the sample workspace
      </a>
    </div>,
  );
}
function demoGuide() {
  drawer(
    'Demo guide',
    <div className={'stack'}>
      <a className="link" href="?view=workspace">
        Return to Opraah research
      </a>
      <p className={'muted'}>
        {
          '23 Dec 2026 · Illustrative data. Changes stay in this browser. All email, contact lookups and campaign transfers are simulated.'
        }
      </p>
      <div className={'notice'}>
        <b>{'Try a complete pitch'}</b>
        <br />
        {
          'Open boAt, choose two creators and save a shortlist. Create a Headphones opportunity, select Riya in Contacts, review the email and simulate a reply in Inbox.'
        }
      </div>
      <div>
        {elements(
          [
            [
              'Start with boAt',
              'Review evidence and match creators.',
              (event) => {
                Object.assign(F, baseFilters());
                S.role = 'Sales';
                openBrand('boat');
              },
            ],
            [
              'Find a decision-maker',
              'Verify or discover a OnePlus contact.',
              (event) => {
                S.role = 'Sales';
                openDeal('d2', 'contacts');
              },
            ],
            [
              'Handle an opt-out',
              'Try the blocked Minimalist contact.',
              (event) => {
                S.role = 'Sales';
                openDeal('d5', 'contacts');
              },
            ],
            [
              'Review overdue tasks',
              'Follow up on a Swiggy opportunity.',
              (event) => {
                S.role = 'Sales';
                openDeal('d4');
              },
            ],
            [
              'Check a partial win',
              'Record creator decisions, then create a campaign.',
              (event) => {
                S.role = 'Sales';
                openDeal('d9');
              },
            ],
            [
              'Check duplicate outreach',
              'Open Swiggy, then write to Nikhil. Review the warning.',
              (event) => {
                S.role = 'Sales';
                openDeal('d4', 'contacts');
              },
            ],
            [
              'Explore a roster gap',
              'Inspect a brand with no eligible match.',
              (event) => {
                openBrand('openai');
              },
            ],
            [
              'See leadership reporting',
              'View team results and active categories.',
              (event) => {
                S.role = 'Leadership';
                go('analytics');
              },
            ],
            [
              'Switch view',
              'Try Sales, VP, Leadership or Talent.',
              (event) => {
                roles();
              },
            ],
          ].map(([a, b, f]) => (
            <button className={'chooser between'} onClick={f}>
              <span>
                <b>{a}</b>
                <br />
                <span className={'muted smallish'}>{b}</span>
              </span>
              {ic('chevron-right')}
            </button>
          )),
        )}
      </div>
      {'\n '}
      <button
        className={'btn'}
        onClick={(event) => {
          coverage();
        }}
      >
        {'Data coverage and definitions'}
      </button>
      <button
        className={'btn'}
        onClick={(event) => {
          simulateFailures();
        }}
      >
        {'Test a failed action'}
      </button>
      <button
        className={'btn'}
        onClick={(event) => {
          handoffNotes();
        }}
      >
        {ic('book-open')}
        {' Developer notes'}
      </button>
      <button
        className={'btn danger'}
        onClick={(event) => {
          resetPrompt();
        }}
      >
        {ic('rotate-ccw')}
        {' Reset sample data'}
      </button>
    </div>,
    490,
  );
}
function resetPrompt() {
  modal(
    'Reset sample data?',
    <>
      <p>
        {'This will discard your local changes, including opportunities, messages and creator decisions.'}
      </p>
      <div className={'actions'}>
        <button
          className={'btn'}
          onClick={(event) => {
            closeModal();
          }}
        >
          {'Cancel'}
        </button>
        <button
          className={'btn dark'}
          onClick={(event) => {
            resetDemo();
          }}
        >
          {'Reset demo'}
        </button>
      </div>
    </>,
    450,
  );
}
function resetDemo() {
  Object.assign(S, initialState());
  save();
  location.hash = '#/discover';
  location.reload();
}
const failures = {
  lookup: false,
  send: false,
  handoff: false,
};
function simulateFailures() {
  modal(
    'Test a failed action',
    <div className={'stack'}>
      <p className={'muted'}>
        {
          'Each switch fails the next matching action once. Try again to see how recovery works. Resetting or refreshing the demo clears these switches.'
        }
      </p>
      {'\n '}
      {elements(
        [
          ['lookup', 'Contact lookup unavailable', 'Contacts · Find more'],
          ['send', 'Email delivery failure', 'Review email · Simulate send'],
          ['handoff', 'Campaign transfer interrupted', 'Won opportunity · Create campaign'],
        ].map(([k, t, x]) => (
          <label className={'chooser between'}>
            <span>
              <b>{t}</b>
              <br />
              <span className={'muted smallish'}>{x}</span>
            </span>
            <input
              type={'checkbox'}
              {...flags(failures[k] ? 'checked' : '')}
              onChange={(event) => {
                failures[k] = event.currentTarget.checked;
              }}
            />
          </label>
        )),
      )}
      <div className={'between'}>
        <button
          className={'link'}
          onClick={(event) => {
            demo ? demoGuide() : workspaceGuide();
          }}
        >
          {'Demo guide'}
        </button>
        <button
          className={'btn primary'}
          onClick={(event) => {
            closeModal();
          }}
        >
          {'Done'}
        </button>
      </div>
    </div>,
    490,
  );
}
function consumeFail(k) {
  if (!failures[k]) return false;
  failures[k] = false;
  return true;
}
export {
  el,
  esc,
  money,
  dateLabel,
  periodRange,
  uid,
  face,
  logo,
  canSell,
  canList,
  navs,
  R,
  go,
  navIcons,
  currentSection,
  railContents,
  mobileMenu,
  drawNav,
  refresh,
  render,
  roles,
  quickSearch,
  targets,
  demoGuide,
  resetPrompt,
  resetDemo,
  failures,
  simulateFailures,
  consumeFail,
};
