import { classifyBrand } from './lib/brand-categories.js';
import { Opportunities, useOutreach } from './Opportunities.jsx';
import { useEffect, useDeferredValue, useMemo, useRef, useState } from 'react';
import { Icon, Logo } from './components/ui.jsx';
import { PostPreviewThumbnail, ResearchMediaPreview } from './components/ResearchPreview.jsx';
import readResearch from 'virtual:opraah-research';

const unpack = ({ fields, rows }) => rows.map(row => Object.fromEntries(fields.map((field, i) => [field, row[i]])));
const searchable = (records, searchFields) => records.map(row => ({
  ...row, search: searchFields.map(field => row[field] || '').join(' ').toLocaleLowerCase(),
}));
const TABS = [['creators', 'Creator roster'], ['brands', 'Brand leads'], ['audit', 'Post audit'], ['method', 'Data guide']];
const PLATFORMS = ['All platforms', 'Instagram', 'YouTube'];
const GRADES = { A: 'Third-party', B: 'Own brand', C: 'No signal', Review: 'Needs review' };
const TIERS = {
  caption_verified_sponsorship: 'Caption verified',
  caption_promotional_no_disclosure: 'Promotional caption',
  caption_disclosure_cu_brand: 'Disclosure + content brand',
  caption_disclosure_unknown_brand: 'Disclosure, unknown brand',
  content_understanding_explicit: 'Content explicit',
  content_understanding_inferred: 'Content inferred',
  not_applicable_no_promotion: 'No signal',
  needs_review: 'Needs review',
  no_signal: 'No signal',
  review: 'Review',
  reviewed: 'Reviewed promotion',
  'historical evidence corroboration': 'Historical corroboration',
  'supported by description': 'Description supported',
};
const PAGE_SIZES = [25, 50, 100];
const FORMAT = new Intl.NumberFormat('en-IN');
const COMPACT = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const num = value => value == null ? '—' : FORMAT.format(value);
const audience = value => value == null ? '—' : COMPACT.format(value);
const readable = value => value ? value.replaceAll('_', ' ') : '—';
const tierName = value => TIERS[value] || readable(value);
const date = value => value ? new Date(value + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '—';
const matchesPlatform = (row, platform) => platform === PLATFORMS[0] || row.platform === platform;

function prepareDirectory(snapshot) {
  const CREATORS = searchable(unpack(snapshot.creators), ['name', 'account', 'category', 'row', 'platform']);
  const POSTS = searchable(unpack(snapshot.posts), ['name', 'title', 'brand', 'sector', 'url', 'tier']);
  const BRANDS = searchable(unpack(snapshot.brands).map(classifyBrand), ['name', 'sector', 'category', 'platform']);
  return { CREATORS, POSTS, BRANDS,
    tierOptions: [...new Set(POSTS.map(row => row.tier))].sort((a, b) => tierName(a).localeCompare(tierName(b))),
    categoryOptions: [...new Set(CREATORS.map(row => row.category).filter(Boolean))].sort(),
    sectorOptions: [...new Set(BRANDS.map(row => row.sector).filter(Boolean))].sort(),
  };
}
const brandMatches = (row, brand) => row.brand.split(';').some(name => name.trim().toLowerCase() === brand.toLowerCase());

function initialFilters(tab) {
  return { query: '', status: '', category: '', grade: '', tier: '', identity: '', ranked: '', period: '', brand: '', creator: '',
    sort: tab === 'creators' ? 'workbookAudience' : tab === 'brands' ? 'accounts' : 'date', descending: true, page: 1, size: 25 };
}

function Platform({ name }) {
  return <span className={`r-platform ${name === 'Instagram' ? 'r-ig' : 'r-yt'}`}>
    <Icon name={name === 'Instagram' ? 'ig' : 'yt'} />{name === 'Instagram' ? 'IG' : 'YT'}
  </span>;
}

function Grade({ value }) {
  return <span className={`r-grade r-grade-${value.toLowerCase()}`}>{GRADES[value] || value}</span>;
}

function Status({ value }) {
  return <span className={`r-status ${value === 'Scanned' ? 'r-good' : value === 'Unavailable' ? 'r-muted-status' : 'r-warn'}`}>
    <span />{value}
  </span>;
}

function Metric({ label, value, detail, tone }) {
  return <div className="r-metric">
    <div className="r-metric-label">{label}</div>
    <div className={`r-metric-value ${tone || ''}`}>{num(value)}</div>
    <div className="r-metric-detail">{detail}</div>
  </div>;
}

function Overview({ creators, posts, brands }) {
  const summary = useMemo(() => {
    const accounts = new Set();
    const scanned = new Set();
    const coverage = { Instagram: 0, YouTube: 0 };
    for (const row of creators) {
      if (row.row) coverage[row.platform]++;
      accounts.add(row.accountKey);
      if (row.scanned > 0) scanned.add(row.accountKey);
    }
    const counts = { A: 0, B: 0, C: 0, Review: 0 };
    for (const post of posts) counts[post.grade]++;
    return { coverage, accounts: accounts.size, scanned: scanned.size, counts };
  }, [creators, posts]);

  return <>
    <div className="r-metrics">
      <Metric label="Workbook rows" value={summary.coverage.Instagram + summary.coverage.YouTube}
        detail={`${num(summary.coverage.Instagram)} IG · ${num(summary.coverage.YouTube)} YT`} />
      <Metric label="Accounts scanned" value={summary.scanned} detail={`of ${num(summary.accounts)} account references · incl. companions`} />
      <Metric label="Posts / videos inspected" value={posts.length} detail="IG account–post pairs + YT unique videos" />
      <Metric label="Brand leads" value={brands.filter(row => row.thirdParty > 0).length} detail="Third-party platform brand labels" tone="r-accent-value" />
    </div>
    <div className="r-breakdown">
      <span className="r-breakdown-label">Audit classification</span>
      <div className="r-breakdown-bar" aria-label="Distribution of audit classifications">
        {Object.entries(summary.counts).map(([g, count]) => count > 0 &&
          <span key={g} className={`r-bar-${g.toLowerCase()}`} style={{ flexGrow: count }}
            title={`${GRADES[g]}: ${num(count)}`} />)}
      </div>
      <div className="r-breakdown-legend">
        {Object.entries(summary.counts).filter(([g]) => g !== 'C').map(([g, count]) =>
          <span key={g}><i className={`r-bar-${g.toLowerCase()}`} />{GRADES[g]} <b>{num(count)}</b></span>)}
        <span><i className="r-bar-c" />No signal <b>{num(summary.counts.C)}</b></span>
      </div>
    </div>
  </>;
}

function Select({ label, value, onChange, options, empty }) {
  return <label className="r-field">
    <span className="sr">{label}</span>
    <select value={value} onChange={e => onChange(e.target.value)} aria-label={label}>
      <option value="">{empty || label}</option>
      {options.map(option => {
        const [id, name] = Array.isArray(option) ? option : [option, option];
        return <option key={id} value={id}>{name}</option>;
      })}
    </select>
  </label>;
}

function ExternalLink({ href, label = 'Open source' }) {
  return href && /^https?:\/\//i.test(href) ? <a className="r-external" href={href} target="_blank" rel="noreferrer" title={label} aria-label={label}>
    <Icon name="ext" />
  </a> : null;
}

function exportRows(tab, rows) {
  if (!rows.length) return;
  const fields = Object.keys(rows[0]).filter(field => field !== 'search');
  const escape = value => {
    let text = String(value ?? '');
    if (typeof value === 'string' && /^[=+@-]/.test(text.trimStart())) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  const csv = [fields.join(','), ...rows.map(row => fields.map(field => escape(row[field])).join(','))].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `opraah-${tab}-${readResearch().generated.slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function Pagination({ count, page, size, onPage, onSize }) {
  const totalPages = Math.max(1, Math.ceil(count / size));
  return <div className="r-pagination">
    <span>{count ? `${num((page - 1) * size + 1)}–${num(Math.min(count, page * size))} of ${num(count)}` : '0 results'}</span>
    <div className="r-page-controls">
      <label>Rows <select value={size} onChange={e => onSize(Number(e.target.value))}>
        {PAGE_SIZES.map(n => <option value={n} key={n}>{n}</option>)}
      </select></label>
      <button disabled={page === 1} onClick={() => onPage(page - 1)} aria-label="Previous page">‹</button>
      <span>Page {page} of {totalPages}</span>
      <button disabled={page === totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">›</button>
    </div>
  </div>;
}

function Header({ label, field, filters, onSort, numeric }) {
  const active = filters.sort === field;
  return <th className={numeric ? 'r-number' : undefined} scope="col"
    aria-sort={active ? (filters.descending ? 'descending' : 'ascending') : undefined}>
    {field ? <button type="button" onClick={() => onSort(field)}>{label}<span>{active ? (filters.descending ? '↓' : '↑') : '↕'}</span></button> : label}
  </th>;
}

function CreatorRows({ rows, filters, onSort, onCreator }) {
  const columns = [['Creator', 'name'], ['Platform', 'platform'], ['Category / channel', 'category'], ['Sheet audience', 'workbookAudience', true],
    ['API audience', 'currentAudience', true], ['Coverage', 'status'], ['Audited', 'scanned', true], ['Third-party', 'a', true], ['Own brand', 'b', true], ['Review', 'review', true]];
  return <table className="r-table r-creator-table">
    <thead><tr>{columns.map(([label, field, numeric]) => <Header key={field} {...{ label, field, numeric, filters, onSort }} />)}<th scope="col">Profile</th></tr></thead>
    <tbody>{rows.map(row => <tr key={`${row.platform}-${row.row || row.accountKey}`}>
      <td><button className="r-link r-cell-title" onClick={() => onCreator(row)} title={row.name}>{row.name}</button>
        <span className="r-cell-muted">{row.platform === 'Instagram' && row.account ? '@' : ''}{row.account || 'Unresolved reference'}{row.row ? ` · row ${row.row}` : ` · ${row.role || 'companion'}`}</span></td>
      <td><Platform name={row.platform} /></td>
      <td className="r-cell-muted">{row.category || (row.role ? readable(row.role) : '—')}</td>
      <td className="r-number" title={num(row.workbookAudience)}>{audience(row.workbookAudience)}</td>
      <td className="r-number" title={num(row.currentAudience)}>{audience(row.currentAudience)}
        {row.workbookAudience > 0 && row.currentAudience > 0 &&
          Math.max(row.workbookAudience, row.currentAudience) >= 2 * Math.min(row.workbookAudience, row.currentAudience) &&
          <span className="r-review-text r-identity">Provisional · verify before pitching</span>}
      </td>
      <td><Status value={row.status} />{row.identity && <span className="r-cell-muted r-identity" title={row.method}>{row.identity}</span>}</td>
      <td className="r-number">{num(row.scanned)}</td>
      <td className="r-number r-a-text">{num(row.a)}</td>
      <td className="r-number">{num(row.b)}</td>
      <td className="r-number r-review-text">{num(row.review)}</td>
      <td><ExternalLink href={row.url} label={`Open ${row.name}'s profile`} /></td>
    </tr>)}</tbody>
  </table>;
}

function BrandRows({ rows, filters, onSort, onBrand }) {
  const columns = [['Brand', 'name'], ['Platform', 'platform'], ['Industry', 'sector'], ['Accounts', 'accounts', true],
    ['Posts', 'posts', true], ['Third-party', 'thirdParty', true], ['Own brand', 'own', true], ['Caption verified', 'captionVerified', true],
    ['Content explicit', 'explicit', true], ['Content inferred', 'inferred', true], ['Latest', 'latest']];
  return <table className="r-table r-brand-table">
    <thead><tr>{columns.map(([label, field, numeric]) => <Header key={field} {...{ label, field, numeric, filters, onSort }} />)}<th scope="col">Source</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.platform + row.name}>
      <td><button className="r-link r-cell-title" onClick={() => onBrand(row)}>{row.name}</button>{row.category && <span className="r-cell-muted">{row.category}</span>}</td>
      <td><Platform name={row.platform} /></td><td className="r-cell-muted">{row.sector || '—'}</td>
      <td className="r-number">{num(row.accounts)}</td><td className="r-number">{num(row.posts)}</td>
      <td className="r-number r-a-text">{num(row.thirdParty)}</td><td className="r-number">{num(row.own)}</td>
      <td className="r-number">{num(row.captionVerified)}</td><td className="r-number">{num(row.explicit)}</td><td className="r-number r-review-text">{num(row.inferred)}</td>
      <td className="r-nowrap">{date(row.latest)}</td><td><ExternalLink href={row.sample} label={`Open ${row.name} evidence`} /></td>
    </tr>)}</tbody>
  </table>;
}

function PostRows({ rows, filters, onSort, onEvidence }) {
  const columns = [['Date', 'date'], ['Creator / post', 'name'], ['Platform', 'platform'], ['Classification', 'grade'], ['Brand / candidate', 'brand'],
    ['Evidence tier', 'tier'], ['Identity', 'identity'], ['Likes / views', 'metric', true], ['Source', 'source']];
  return <table className="r-table r-post-table">
    <thead><tr>{columns.map(([label, field, numeric]) => <Header key={field} {...{ label, field, numeric, filters, onSort }} />)}<th scope="col">Post</th></tr></thead>
    <tbody>{rows.map((row, index) => <tr key={`${row.accountKey}-${row.url}-${index}`}>
      <td className="r-nowrap">{date(row.date)}</td>
      <td><button type="button" className="r-link r-post-preview" aria-label={`Preview ${row.platform} post by ${row.name}`} onClick={() => onEvidence(rows, index)}>
        <PostPreviewThumbnail post={row} />
        <span className="r-post-label"><span className="r-cell-title">{row.name}</span><span className="r-cell-muted r-truncate" title={row.title}>{row.title}</span></span>
      </button></td>
      <td><Platform name={row.platform} /></td>
      <td><Grade value={row.grade} /></td><td>{row.brand || '—'}</td>
      <td>{tierName(row.tier)}{row.ranked && <span className="r-cell-muted">Included in leads</span>}</td>
      <td><span className={row.identity === 'Verified' ? 'r-cell-muted' : 'r-review-text'}>{row.identity}</span></td>
      <td className="r-number" title={num(row.metric)}>{audience(row.metric)} {row.metric == null ? '' : row.platform === 'Instagram' ? 'likes' : 'views'}</td><td className="r-cell-muted">{row.source}</td>
      <td><ExternalLink href={row.url} label="Open original post" /></td>
    </tr>)}</tbody>
  </table>;
}

function EvidenceDialog({ dialog, preview, onStep, onDismiss }) {
  const post = preview?.list[preview.index];
  const close = () => dialog.current.close();
  return <dialog className="r-dialog r-preview-dialog" aria-label="Post evidence" ref={dialog}
    onClick={event => { if (event.target === dialog.current) close(); }}
    onCancel={event => { event.preventDefault(); close(); }}
    onClose={onDismiss}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        onStep(event.key === 'ArrowLeft' ? -1 : 1);
      }
    }}>
    {post && <div className="r-preview-frame">
      <div className="r-preview-header">
        <button type="button" className="r-preview-icon" onClick={close} aria-label="Back to posts"><Icon name="chevL" /></button>
        <Platform name={post.platform} />
        <span className="r-preview-spacer" />
        <span className="r-preview-counter" aria-live="polite">{preview.index + 1} of {preview.list.length}</span>
        <button type="button" className="r-preview-icon" onClick={() => onStep(-1)} disabled={preview.index === 0} aria-label="Previous post"><Icon name="chevL" /></button>
        <button type="button" className="r-preview-icon" onClick={() => onStep(1)} disabled={preview.index === preview.list.length - 1} aria-label="Next post"><Icon name="chev" /></button>
        <button type="button" className="r-preview-icon" onClick={close} aria-label="Close evidence"><Icon name="x" /></button>
      </div>
      <div className="r-preview-layout">
        <ResearchMediaPreview key={post.url} post={post} />
        <div className="r-dialog-content">
          <h2>{post.name}</h2><p>{post.title} · {date(post.date)}</p>
          {post.rosterCollaboration ? <>
            <div className="r-dialog-pills"><span className="r-grade r-grade-a">Disclosed promotion</span><span>Opraah roster collaboration</span></div>
            <dl>
              <dt>Brand</dt><dd>{post.brand}</dd>
              <dt>Source</dt><dd>Opraah roster sponsorship records</dd>
            </dl>
          </> : <>
            <div className="r-dialog-pills"><Grade value={post.grade} /><span>{tierName(post.tier)}</span></div>
            <dl>
              <dt>Brand / candidate</dt><dd>{post.brand || '—'}</dd>
              <dt>Identity</dt><dd>{post.identity}</dd>
              <dt>Source</dt><dd>{post.source}</dd>
              <dt>Ranking</dt><dd>{post.tier === 'disclosed collaboration' ? 'Included in brand ad posts' : post.ranked ? 'Included in source lead report' : 'Excluded from source lead report'}</dd>
              <dt>{post.platform === 'Instagram' ? 'Likes' : 'Views'}</dt><dd>{num(post.metric)}</dd>
              <dt>Comments</dt><dd>{num(post.comments)}</dd>
            </dl>
            {post.evidence && <><h3>{post.platform === 'Instagram' && post.tier !== 'disclosed collaboration' ? 'Caption excerpt' : 'Evidence excerpt'}</h3><blockquote>{post.evidence}</blockquote></>}
            {post.detail && <><h3>Content analysis excerpt</h3><blockquote>{post.detail}</blockquote></>}
            {post.reason && <p className="r-dialog-note">{readable(post.reason)}</p>}
            {post.identity !== 'Verified' && <p className="r-dialog-note r-review-text">Confirm the creator identity before outreach.</p>}
          </>}
          <a className="r-primary" target="_blank" rel="noreferrer" href={/^https?:\/\//i.test(post.url) ? post.url : undefined}>Open original post <Icon name="ext" /></a>
        </div>
      </div>
    </div>}
  </dialog>;
}

function Method() {
  return <div className="r-method">
    <h2>Research scope</h2>
    <p>Filtered Top 1000 Creator IG &amp; YT workbook excluding Opraah exclusive creators. The research snapshot includes duplicate sheet rows and additional YouTube companion channels. Workbook followers and subscribers appear alongside direct API counts where available.</p>
    <h3>Instagram</h3>
    <p>Latest public feed posts and reels, reconciled from the Meta AI post audit and direct Business Discovery API matches. The brand lead report covers the 2026 reporting period. Shared posts can appear under several accounts in the audit, while the brand report uses unique qualifying posts. Caption evidence, explicit content analysis, and inferred content analysis represent different evidence tiers. Inferred findings and review rows require manual checks.</p>
    <h3>YouTube</h3>
    <p>Recent uploads scanned through the YouTube Data API, including Shorts where returned by the channel's uploads feed. Brand leads include reviewed named promotions, description-supported promotions and corroborated historical evidence. The latest-upload sample may include videos from before 2026. Provisional channel matches need identity verification. Pending retry indicates an API quota-limited lookup. Candidate brand names may appear in review rows.</p>
    <h3>Classification</h3>
    <dl>{Object.entries(GRADES).map(([g, label]) => <div key={g}><dt><Grade value={g} /></dt><dd>{{
      A: 'Third-party brand promotion found in inspected material.',
      B: 'Own-brand or self-promotion identified.',
      C: 'No qualifying promotional signal found in inspected material.',
      Review: 'Evidence or attribution is incomplete and requires review.',
    }[g]}</dd></div>)}</dl>
    <p>Audit classifications describe observed promotion signals. The source material may be incomplete. A classification or lead alone does not establish a paid commercial agreement.</p>
    <a className="r-link" href="https://docs.google.com/spreadsheets/d/1-4T07Q_4_Z3y-KzUD0wC4JWmgS6RT7tELhi6wEzFlKw/edit?usp=sharing" target="_blank" rel="noreferrer">Open original creator list ↗</a>
    <p className="r-cell-muted">Snapshot imported {new Date(readResearch().generated).toLocaleString('en-GB')}.</p>
  </div>;
}

function currentView() {
  const view = window.location.hash.slice(1);
  return ['directory', 'shortlist', 'research'].includes(view) ? view : 'opportunities';
}

export default function ResearchApp() {
  const snapshot = readResearch();
  const { CREATORS, POSTS, BRANDS, tierOptions, categoryOptions, sectorOptions } = useMemo(() => prepareDirectory(snapshot), [snapshot]);
  const [view, setView] = useState(currentView);
  const outreach = useOutreach();
  useEffect(() => {
    function navigate() {
      setView(currentView());
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    window.addEventListener('hashchange', navigate);
    return () => window.removeEventListener('hashchange', navigate);
  }, []);
  function showEvidence(list, index) {
    setPreview({ list, index });
    if (!dialog.current.open) dialog.current.showModal();
  }
  function stepPreview(delta) {
    setPreview(current => {
      if (!current) return current;
      const index = Math.max(0, Math.min(current.list.length - 1, current.index + delta));
      return index === current.index ? current : { ...current, index };
    });
  }
  const [tab, setTab] = useState('creators');
  const [platform, setPlatform] = useState(PLATFORMS[0]);
  const [filters, setFilters] = useState(() => initialFilters('creators'));
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme);
  const [preview, setPreview] = useState(null);
  const dialog = useRef(null);
  const deferredQuery = useDeferredValue(filters.query);
  const creators = useMemo(() => CREATORS.filter(row => matchesPlatform(row, platform)), [platform]);
  const posts = useMemo(() => POSTS.filter(row => matchesPlatform(row, platform)), [platform]);
  const brands = useMemo(() => BRANDS.filter(row => matchesPlatform(row, platform)), [platform]);
  const update = patch => setFilters(previous => ({ ...previous, page: 1, ...patch }));
  const switchTab = value => { setTab(value); setFilters(initialFilters(value)); };
  const sortBy = field => update({ sort: field, descending: filters.sort === field ? !filters.descending : true });
  const openCreator = row => {
    setPlatform(row.platform);
    setTab('audit');
    setFilters({ ...initialFilters('audit'), creator: row.accountKey, query: '' });
  };
  const openBrand = row => {
    setPlatform(row.platform);
    setTab('audit');
    setFilters({ ...initialFilters('audit'), brand: row.name, ranked: 'yes' });
  };

  const result = useMemo(() => {
    const query = deferredQuery.trim().toLocaleLowerCase();
    const list = (tab === 'creators' ? creators : tab === 'brands' ? brands : posts).filter(row => {
      if (query && !row.search.includes(query)) return false;
      if (tab === 'creators') {
        if (filters.status === 'Provisional') return row.identity === 'Provisional' && (!filters.category || row.category === filters.category);
        return (!filters.status || row.status === filters.status) && (!filters.category || row.category === filters.category);
      }
      if (tab === 'brands') {
        return (!filters.category || row.sector === filters.category) && (!filters.grade || (filters.grade === 'A' ? row.thirdParty > 0 : row.own > 0));
      }
      return (!filters.grade || row.grade === filters.grade) && (!filters.tier || row.tier === filters.tier)
        && (!filters.identity || row.identity === filters.identity) && (!filters.ranked || row.ranked === (filters.ranked === 'yes'))
        && (!filters.period || row.period === (filters.period === '2026')) && (!filters.creator || row.accountKey === filters.creator) && (!filters.brand || brandMatches(row, filters.brand));
    });
    const { sort, descending } = filters;
    return list.sort((a, b) => {
      const x = a[sort], y = b[sort];
      if (x == null || x === '') return y == null || y === '' ? 0 : 1;
      if (y == null || y === '') return -1;
      const comparison = typeof x === 'number' ? x - y : String(x).localeCompare(String(y));
      return descending ? -comparison : comparison;
    });
  }, [tab, creators, posts, brands, deferredQuery, filters.status, filters.category, filters.grade, filters.tier, filters.identity, filters.ranked, filters.period, filters.creator, filters.brand, filters.sort, filters.descending]);
  const page = Math.min(filters.page, Math.max(1, Math.ceil(result.length / filters.size)));
  const rows = result.slice((page - 1) * filters.size, page * filters.size);
  const focusedCreator = filters.creator ? CREATORS.find(row => row.accountKey === filters.creator) : null;

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setTheme(next);
    try { localStorage.setItem('opraah-theme', next); } catch { /* storage unavailable */ }
  }

  return <div className="research-app">
    <a className="skip" href="#research-main" onClick={event => {
      event.preventDefault();
      document.getElementById('research-main').focus();
    }}>Skip to content</a>
    <header className="r-top">
      <div className="op-nav">
        <a href="#opportunities" aria-label="Opraah home"><Logo /></a>
        <nav aria-label="Main">
          <a href="#opportunities" aria-current={view === 'opportunities' || view === 'directory' ? 'page' : undefined}>Opportunities</a>
          <a href="#shortlist" aria-current={view === 'shortlist' ? 'page' : undefined}>Saved brands{outreach.saved > 0 && <span>{outreach.saved}</span>}</a>
          <a href="#research" aria-current={view === 'research' ? 'page' : undefined}>Research</a>
        </nav>
        <a href="?view=workspace" className="r-history">Workspace</a>
        <a href="?view=historical" className="r-history">50-creator archive <Icon name="ext" /></a>
        <button className="r-theme" type="button" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}><Icon name={theme === 'dark' ? 'sun' : 'moon'} /></button>
      </div>
    </header>
    {view !== 'research' ? <Opportunities {...{ view, outreach, Pagination, Header, tierName }}
      posts={POSTS} brands={BRANDS} rosterEvidence={snapshot.rosterEvidence} onExport={exportRows} onEvidence={showEvidence} /> :
    <main className="r-wrap r-main" id="research-main" tabIndex={-1}>
      <div className="r-heading">
        <div><h1>Creator &amp; brand dashboard</h1>
          <p>Filtered creator roster · sponsorship evidence · brand discovery</p></div>
        <div className="r-snapshot"><span /> Imported {date(snapshot.generated.slice(0, 10))}<small>Research snapshot</small></div>
      </div>
      <div className="r-platform-select" role="group" aria-label="Platform">
        {PLATFORMS.map(name => <button key={name} aria-pressed={platform === name} onClick={() => { setPlatform(name); setFilters(initialFilters(tab)); }}>
          {name === 'All platforms' ? <Icon name="layers" /> : <Icon name={name === 'Instagram' ? 'ig' : 'yt'} />}{name}
        </button>)}
      </div>
      <Overview creators={creators} posts={posts} brands={brands} />
      <section className="r-panel" aria-label="Research data">
        <div className="r-tabs" role="navigation" aria-label="Research views">
          {TABS.map(([id, label]) => <button className={tab === id ? 'r-tab-active' : ''} key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => switchTab(id)}>{label}
            {id !== 'method' && <span>{num(({ creators: creators.length, brands: brands.length, audit: posts.length })[id])}</span>}</button>)}
        </div>
        {tab === 'method' ? <Method /> : <>
          <div className="r-panel-heading"><div><h2>{TABS.find(([id]) => id === tab)[1]}</h2>
            <p>{tab === 'creators' ? 'Sheet rows and companion channels with API coverage.' : tab === 'brands' ? 'Platform-specific lead reports · click a brand to inspect qualifying evidence.' : 'All inspected media, including review and no-signal rows.'}</p></div>
            <span className="r-result-count" aria-live="polite">{num(result.length)} of {num((tab === 'brands' ? brands : tab === 'creators' ? creators : posts).length)} {tab === 'brands' ? 'brands' : tab === 'creators' ? 'roster rows' : 'posts'}</span></div>
          <div className="r-tools">
            <label className="r-search"><Icon name="search" /><span className="sr">Search {tab}</span><input value={filters.query} type="search" placeholder={tab === 'creators' ? 'Search creators, handles, categories…' : tab === 'brands' ? 'Search brands, industries…' : 'Search creator, brand, video…'} onChange={e => update({ query: e.target.value })} /></label>
            {tab === 'creators' && <>
              <Select label="Coverage status" empty="All coverage" value={filters.status} onChange={status => update({ status })} options={['Scanned', 'Pending retry', 'Unavailable', 'Identity review', 'Provisional']} />
              {platform !== 'Instagram' && <Select label="Category" empty="All categories" value={filters.category} onChange={category => update({ category })} options={categoryOptions} />}
            </>}
            {tab === 'brands' && <>
              <Select label="Industry" empty="All industries" value={filters.category} onChange={category => update({ category })} options={sectorOptions} />
              <Select label="Promotion type" empty="All promotion types" value={filters.grade} onChange={grade => update({ grade })} options={[['A', 'Third-party'], ['B', 'Own brand']]} />
            </>}
            {tab === 'audit' && <>
              <Select label="Classification" empty="All classifications" value={filters.grade} onChange={grade => update({ grade })} options={Object.entries(GRADES)} />
              <Select label="Evidence tier" empty="All evidence tiers" value={filters.tier} onChange={tier => update({ tier })} options={tierOptions.map(t => [t, tierName(t)])} />
              <Select label="Identity status" empty="All identities" value={filters.identity} onChange={identity => update({ identity })} options={['Verified', 'Provisional', 'Review']} />
              <Select label="Reporting period" empty="All dates" value={filters.period} onChange={period => update({ period })} options={[['2026', '2026 only'], ['other', 'Outside 2026']]} />
              <Select label="Brand ranking" empty="All ranking statuses" value={filters.ranked} onChange={ranked => update({ ranked })} options={[['yes', 'Included in leads'], ['no', 'Excluded from leads']]} />
            </>}
            <button className="r-reset" onClick={() => setFilters(initialFilters(tab))}>Reset</button>
            <button className="r-export" disabled={!result.length} onClick={() => exportRows(tab, result)}><Icon name="download" /> Export CSV</button>
          </div>
          {(filters.brand || focusedCreator) && <div className="r-selection"><span>{filters.brand ? `Brand: ${filters.brand}` : `Account: ${focusedCreator.name}`}</span><button onClick={() => update({ creator: '', brand: '' })} aria-label="Clear selected account or brand"><Icon name="x" /></button></div>}
          {tab === 'audit' && <div className="r-audit-note">Evidence tiers and provisional identities are retained from the source reports. Instagram rankings use the 2026 period; YouTube includes the sampled uploads.</div>}
          <div className="r-table-scroll" tabIndex={0} aria-label="Scrollable research table">
            {rows.length ? tab === 'creators' ? <CreatorRows {...{ rows, filters, onSort: sortBy, onCreator: openCreator }} />
              : tab === 'brands' ? <BrandRows {...{ rows, filters, onSort: sortBy, onBrand: openBrand }} />
                : <PostRows {...{ rows, filters, onSort: sortBy }} onEvidence={(_, index) => showEvidence(result, (page - 1) * filters.size + index)} />
              : <div className="r-empty">No matching records. Try resetting the filters.</div>}
          </div>
          <Pagination count={result.length} page={page} size={filters.size} onPage={page => update({ page })} onSize={size => update({ size })} />
        </>}
      </section>
      <div className="r-bottom"><span>Internal research · Verify identity and evidence before outreach</span><button onClick={() => switchTab('method')}>Data guide ↗</button></div>
    </main>}
    <EvidenceDialog dialog={dialog} preview={preview} onStep={stepPreview} onDismiss={() => {
      if (!dialog.current.open) {
        if (tab === 'audit' && preview?.list === result) {
          const index = preview.index;
          update({ page: Math.floor(index / filters.size) + 1 });
          requestAnimationFrame(() => document.querySelectorAll('.r-table-scroll tbody tr')[index % filters.size]?.querySelector('button')?.focus());
        }
        setPreview(null);
      }
    }} />
  </div>;
}
