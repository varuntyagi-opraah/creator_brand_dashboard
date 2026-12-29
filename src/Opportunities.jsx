import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from 'react';
import { FitScore, Icon } from './components/ui.jsx';
import { PostPreviewThumbnail } from './components/ResearchPreview.jsx';
import { outreachRequest, useOutreachServices } from './lib/outreach-services.js';
import { dateRange, draftFor, groupPromotions, indexPromotions, needsBrandReview, roster, rosterId, researchStart } from './lib/opportunities.js';
import { brandMarkCredit, brandMarkFor } from './lib/brand-marks.js';
import portraits from './data/creator-portraits.json';


const formatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const displayName = name => name.replace(/(^|\s)\p{Ll}/gu, letter => letter.toUpperCase());
const day = value => formatter.format(new Date(value + 'T00:00:00Z'));
const plural = (count, noun) => count.toLocaleString('en-IN') + ' ' + noun + (count === 1 ? '' : 's');
const paths = {
  calendar: 'M6 2v4m12-4v4M3 9h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  bookmark: 'M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5-7 5Z',
  partner: 'M3 12a9 9 0 0 1 15-6l2 2m0-5v5h-5M21 12a9 9 0 0 1-15 6l-2-2m0 5v-5h5M9 12l2 2 4-4',
  send: 'M21 3 3 10l8 3 3 8 7-18Zm0 0L11 13',
};

function SymbolIcon({ name, filled }) {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={paths[name]} />
  </svg>;
}

function BrandMark({ brand }) {
  const initials = brand.name.split(/\s+/).slice(0, 2).map(word => word[0]).join('').toUpperCase();
  const icon = brandMarkFor(brand.name);
  return <span aria-hidden="true" className="op-mark" data-brand={brand.id} title={icon ? brandMarkCredit(brand.name) : 'Brand logo unavailable'}>
    {icon ? <img src={icon} alt="" width="52" height="52" /> : <b>{initials}</b>}
  </span>;
}

const rosterByName = new Map(roster.map(person => [person.name, person]));
const instagramHandle = person => person?.instagram
  ? new URL(person.instagram).pathname.split('/').filter(Boolean)[0] : '';

function CreatorIdentity({ name, match, compact = false }) {
  const person = rosterByName.get(name);
  const handle = instagramHandle(person);
  const portrait = portraits[handle.toLowerCase()];
  const [failed, setFailed] = useState(false);
  const initials = name.split(/\s+/).slice(0, 2).map(word => word[0] || '').join('').toUpperCase();
  return <span className={'op-creator-identity' + (compact ? ' is-compact' : '')}>
    <span className="op-creator-avatar" title={portrait && !failed ? portrait.kind : 'Profile photo unavailable'}>
      {portrait && !failed
        ? <img src={portrait.image} alt="" width={48} height={48} onError={() => setFailed(true)} />
        : <span aria-hidden="true">{initials || '?'}</span>}
    </span>
    <span className="op-creator-text">
      <strong>{displayName(name)}<FitScore match={match} /></strong>
      {handle && <span className="op-creator-handle">@{handle}</span>}
      {match?.label && <span className="op-creator-reason">{match.label}</span>}
    </span>
  </span>;
}

function CreatorPicker({ creator, suggestions, retainedSelection, disabled, onSelect }) {
  const [expanded, setExpanded] = useState(false);
  const trigger = useRef(null);
  const id = useId();
  const options = retainedSelection
    ? [{ name: creator, label: 'Previously selected' }, ...suggestions]
    : suggestions;
  const selected = options.find(option => option.name === creator);
  const close = () => {
    setExpanded(false);
    trigger.current?.focus();
  };
  useEffect(() => {
    if (disabled) setExpanded(false);
  }, [disabled]);
  return <div className="op-creator-picker" onKeyDown={event => {
    if (expanded && event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }}>
    <span className="op-label" id={id + '-label'}>Creator to pitch</span>
    <button type="button" ref={trigger} className="op-creator-trigger"
      aria-labelledby={id + '-label ' + id + '-value'} aria-expanded={expanded}
      aria-controls={expanded ? id + '-options' : undefined} disabled={disabled || !options.length}
      onClick={() => setExpanded(value => !value)}>
      <span id={id + '-value'} className="op-creator-trigger-value">
        {creator ? <CreatorIdentity key={creator} name={creator} match={selected} />
          : <span className="op-creator-placeholder">{options.length ? 'Choose a creator…' : 'No close creator matches found'}</span>}
      </span>
      <Icon name="chev" />
    </button>
    {expanded && <div className="op-creator-options" id={id + '-options'} role="group" aria-label="Suggested creators">
      {options.map(item => <button type="button" key={item.name} className="op-creator-option"
        aria-pressed={creator === item.name} onClick={() => { onSelect(item.name); close(); }}>
        <CreatorIdentity name={item.name} match={item} />
        {creator === item.name && <span className="op-creator-selected"><Icon name="check" /></span>}
      </button>)}
    </div>}
  </div>;
}

function SaveButton({ brand, saved, onToggle }) {
  const label = saved ? 'Remove ' + brand.name + ' from shortlist' : 'Save ' + brand.name + ' to shortlist';
  return <button className="op-icon" type="button" title={label} aria-label={label}
    aria-pressed={saved} onClick={onToggle}><SymbolIcon name="bookmark" filled={saved} /></button>;
}

function Sheet({ label, onClose, onBack, children, narrow }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  const dismiss = onBack || onClose;
  const className = 'op-sheet' + (narrow ? ' op-narrow' : '') + (onBack ? ' op-evidence-sheet' : '');
  return <dialog className={className} aria-label={label} ref={dialog}
    onCancel={event => { event.preventDefault(); dismiss(); }}
    onClick={event => { if (event.target === dialog.current) dismiss(); }}>
    <div className="op-sheet-content">
      <div className="op-sheet-head">
        <div className="op-sheet-heading">
          {onBack && <button className="op-icon" type="button" aria-label="Back to brand" onClick={onBack}><Icon name="chevL" /></button>}
          <h2>{label}</h2>
        </div>
        <button className="op-icon" aria-label="Close" onClick={onClose}><Icon name="x" /></button>
      </div>
      {children}
    </div>
  </dialog>;
}

function PeriodPicker({ first, last, range, onApply, onClose }) {
  const [[from, to], setDates] = useState(range);
  return <Sheet label="Activity dates" onClose={onClose} narrow>
    <div className="op-presets">
      <button onClick={() => setDates([researchStart, last])}>Since {day(researchStart)}</button>
      {[30, 90, 365].map(days =>
      <button key={days} onClick={() => setDates(dateRange(last, days))}>{days} days</button>)}
      <button onClick={() => setDates([first, last])}>All dates</button></div>
    <form onSubmit={event => { event.preventDefault(); onApply([from, to]); }}>
      <div className="op-date-fields">
        <label>From<input name="from" type="date" required min={first} max={last} value={from} onChange={event => setDates([event.target.value, to])} /></label>
        <label>Through<input name="through" type="date" required min={from || first} max={last} value={to} onChange={event => setDates([from, event.target.value])} /></label>
      </div>
      <p>Dates run through the latest audited promotion on {day(last)}.</p>
      <button className="op-primary">Apply dates <Icon name="arrow" /></button>
    </form>
  </Sheet>;
}

function OpportunityColumn({ past, items, actions, onBrowse }) {
  return <section className={'op-column ' + (past ? 'op-return' : 'op-new')}>
    <header>
      <SymbolIcon name={past ? 'partner' : 'send'} />
      <h2>{past ? 'Past collaborations' : 'New prospects'}</h2>
      <button className="op-more" onClick={onBrowse}>View all {items.length} <Icon name="arrow" /></button>
    </header>
    <p className="op-column-description">
      {past
        ? 'Brands with disclosed past promotions by Opraah’s exclusive or super-exclusive creators. Direct agency relationships need confirmation.'
        : 'Brands working with other creators, with no past collaboration found with Opraah’s exclusive or super-exclusive creators.'}
    </p>
    {items.length ? items.slice(0, 5).map((brand, index) => {
      const { record, toggle, open } = actions(brand);
      return <article key={brand.id} className="op-item">
        <BrandMark brand={brand} />
        <div className="op-info">
          <button className="op-detail" onClick={open}>{brand.name}</button>
          <dl>
            <dt>Department</dt><dd>{brand.contact}</dd>
            <dt>Pitch</dt><dd>{(record.creator ?? brand.pitch)
              ? <CreatorIdentity key={record.creator ?? brand.pitch} name={record.creator ?? brand.pitch} compact />
              : 'No close match'}</dd>
          </dl>
          {index === 0 && <button className="op-primary" onClick={open}>
            {record.done ? 'Review outreach' : past ? 'Draft intro request' : 'Draft brand pitch'} <Icon name="arrow" />
          </button>}
        </div>
        <div className="op-numbers">
          <strong>{plural(brand.accounts, 'creator')}</strong><span>{plural(brand.count, 'post')}</span>
          {record.done && <small>{past ? 'Intro requested' : 'Contacted'}</small>}
        </div>
        <SaveButton brand={brand} saved={!!record.saved} onToggle={toggle} />
      </article>;
    }) : <p className="op-empty">No matching brands. Try a wider date range or another platform.</p>}
  </section>;
}

function PromotionEvidenceSheet({ brand, summary, onBack, onClose, onEvidence, tierName }) {
  return <Sheet label="Promotion evidence" {...{ onBack, onClose }}>
    <div className="op-identity">
      <BrandMark brand={brand} />
      <div><h3>{brand.name}</h3><span>{[brand.sector, ...brand.platforms].filter(Boolean).join(' · ')}</span></div>
    </div>
    <p className="op-evidence-summary">{summary}</p>
    <div className="op-proof-list" role="list" aria-label="Promotion posts">
      {brand.posts.map((post, index) => <div key={post.accountKey + post.url} role="listitem">
        <button type="button" aria-label={`Preview ${post.platform} post by ${post.name}`} onClick={() => onEvidence(brand.posts, index)}>
          <PostPreviewThumbnail post={post} />
          <span className="op-proof-label">{post.name}<small>{tierName(post.tier)}{post.identity === 'Provisional' ? ' · Provisional channel, verify identity' : post.identity !== 'Verified' && ' · Check identity'}</small></span>
          <time>{day(post.date)}</time><Icon name="chev" />
        </button>
      </div>)}
    </div>
  </Sheet>;
}

function CollaborationList({ brand, limit, onEvidence }) {
  const posts = brand.history.map(item => {
    const instagram = item.url.includes('instagram.com/');
    return {
      ...item, name: displayName(item.name), brand: brand.name,
      platform: instagram ? 'Instagram' : 'YouTube',
      title: instagram ? (item.url.includes('/reel/') ? 'Instagram Reel' : 'Instagram post')
        : item.url.includes('/shorts/') ? 'YouTube Short' : 'YouTube video',
      rosterCollaboration: true,
    };
  });
  return <ul className="op-history-list">
    {posts.slice(0, limit ?? posts.length).map((post, index) => <li key={post.url + post.name}>
      <button type="button" className="op-history-preview" onClick={() => onEvidence(posts, index)}
        aria-label={`Preview ${post.platform} collaboration by ${post.name}`}>
        <PostPreviewThumbnail post={post} />
        <Icon name={post.platform === 'Instagram' ? 'ig' : 'yt'} />
        <span className="op-history-name">{post.name}</span>
        <time dateTime={post.date}>{day(post.date)}</time>
      </button>
      <a className="op-history-external" href={post.url} target="_blank" rel="noreferrer"
        title="Open original post" aria-label={`Open original ${post.platform} post by ${post.name}`}>
        <Icon name="ext" />
      </a>
    </li>)}
  </ul>;
}

function CollaborationSheet({ brand, onBack, onClose, onEvidence }) {
  return <Sheet label="Past collaborations" {...{ onBack, onClose }}>
    <div className="op-identity">
      <BrandMark brand={brand} />
      <div><h3>{brand.name}</h3><span>{plural(brand.history.length, 'Opraah creator')}</span></div>
    </div>
    <div className="op-history-expanded">
      <CollaborationList brand={brand} onEvidence={onEvidence} />
    </div>
  </Sheet>;
}

function BrandSheet({ brand, record, update, onClose, onEvidence, tierName }) {
  const creator = record.creator ?? brand.pitch ?? '';
  const person = roster.find(item => item.name === creator);
  const recommendation = brand.recommendations.find(item => item.name === creator);
  const retainedSelection = person && !recommendation && !brand.selectedCreators;
  const suggestions = brand.selectedCreators ?? brand.recommendations;
  const awaitingChoice = !!brand.selectedCreators && !creator;
  const defaultDraft = awaitingChoice ? '' : draftFor(brand, displayName(creator));
  const draft = record.draft ?? defaultDraft;
  const [feedback, setFeedback] = useState('');
  const [evidenceOpen, setEvidenceOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const services = useOutreachServices();
  const [generating, setGenerating] = useState(false);
  const [savingGmail, setSavingGmail] = useState(false);
  const defaultSubject = brand.past ? 'Introduction request for ' + brand.name : 'Creator partnership with ' + brand.name;
  const subject = awaitingChoice ? '' : record.subject ?? defaultSubject;
  const recipient = record.recipient ?? '';
  const gmailDraft = record.gmailDraft?.email === services.status?.email ? record.gmailDraft : null;

  async function generatePitch() {
    setGenerating(true);
    setFeedback('');
    try {
      const result = await outreachRequest('generate', {
        brand: brand.name, creator, niche: recommendation?.target || brand.category || brand.sector,
        platforms: [...brand.platforms], proofUrls: recommendation?.proofs.map(item => item.url) || [],
      });
      update({ subject: result.subject, draft: result.body });
      setFeedback('AI draft generated. Review and edit before using it.');
    } catch (error) { setFeedback(error.message); }
    finally { setGenerating(false); }
  }

  async function saveGmailDraft() {
    setSavingGmail(true);
    setFeedback('');
    try {
      const result = await outreachRequest('gmail/draft', {
        brand: brand.name, to: recipient, subject, body: draft, draftId: gmailDraft?.id, draftEmail: gmailDraft?.email,
      });
      update({ gmailDraft: { id: result.id, email: result.email, url: result.url } });
      setFeedback(result.updated ? 'Gmail draft updated. Review it in Gmail.' : 'Draft created in Gmail. Review it in Gmail.');
    } catch (error) {
      if (error.status === 404) update({ gmailDraft: null });
      setFeedback(error.message); await services.refresh();
    } finally { setSavingGmail(false); }
  }
  const evidenceSummary = `${plural(brand.accounts, 'creator account')} · ${plural(brand.count, 'unique post')} · ${day(brand.latest)} latest`;
  const text = useRef(null);
  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setFeedback('Draft copied.');
    } catch {
      text.current.select();
      setFeedback('Draft selected. Use Copy on your device.');
    }
  }
  const contact = brand.past ? 'Intro requested' : 'Contacted';
  return <>
    <Sheet label={brand.past ? 'Request an introduction' : 'Pitch a new brand'} onClose={onClose}>
      <div className="op-identity">
        <BrandMark brand={brand} />
        <div><h3>{brand.name}</h3><span>{[brand.sector, ...brand.platforms].filter(Boolean).join(' · ')}</span></div>
        <SaveButton brand={brand} saved={!!record.saved} onToggle={() => update({ saved: !record.saved })} />
      </div>
      <div className="op-contact"><b>Suggested department</b> {brand.contact} · Verify a recipient before outreach.</div>
      {brand.history.length > 0 && <section className="op-history" aria-label="Past collaborations with Opraah creators">
        <div className="op-history-heading">
          <h3>Past collaborations with Opraah creators</h3>
          <span>{plural(brand.history.length, 'creator')}</span>
        </div>
        <CollaborationList brand={brand} limit={3} onEvidence={onEvidence} />
        {brand.history.length > 3 && <button type="button" className="op-history-more" aria-haspopup="dialog" onClick={() => setHistoryOpen(true)}>
          View all {brand.history.length} collaborations <Icon name="chev" />
        </button>}
      </section>}
      {awaitingChoice && <p className="op-match-note">Choose one of your selected creators to prepare a draft.</p>}
      <CreatorPicker {...{ creator, suggestions, retainedSelection }} disabled={generating || savingGmail} onSelect={name => {
        if (name === creator) return;
        const nextDraft = record.draft == null ? undefined : creator ? draft.replaceAll(displayName(creator), () => displayName(name)) : draft.replace('a creator from our roster', () => displayName(name));
        const nextSubject = record.subject == null ? undefined : creator ? subject.replaceAll(displayName(creator), () => displayName(name)) : subject;
        update({ creator: name, draft: nextDraft, subject: nextSubject });
        setFeedback('');
      }} />
      <p className="op-match-note">{suggestions.length
        ? `${suggestions.length} closest matches · ${suggestions[0].target || "Past brand work"}`
        : 'No relevant disclosed sponsorships or creator niches found for this brand.'}</p>
      {person && <div className="op-profile">
        <span>{recommendation?.reason || 'Previously selected'}{recommendation?.niche && ' · ' + recommendation.niche}</span>
        {person.instagram && <a href={person.instagram} target="_blank" rel="noreferrer">Instagram <Icon name="ext" /></a>}
        {person.youtube && <a href={person.youtube} target="_blank" rel="noreferrer">YouTube <Icon name="ext" /></a>}
      </div>}
      {recommendation?.proofs.length > 0 && <div className="op-match-proof">
        <b>Relevant sponsored brands</b>
        {recommendation.proofs.map(proof => <a key={proof.url + proof.brand} href={proof.url} target="_blank" rel="noreferrer">
          {proof.brand} · {day(proof.date)} <Icon name="ext" />
        </a>)}
      </div>}
      {!awaitingChoice && <>
      <div className="op-compose-fields">
        <label className="op-label">Recipient email
          <input type="email" name="recipient" placeholder="Optional — add in Gmail later" value={recipient} disabled={savingGmail}
            onChange={event => update({ recipient: event.target.value })} />
        </label>
        <label className="op-label">Subject
          <input type="text" name="subject" maxLength={160} value={subject} disabled={generating || savingGmail}
            onChange={event => update({ subject: event.target.value })} />
        </label>
      </div>
      <div className="op-draft-title"><label htmlFor="op-message">{brand.past ? 'Intro request' : 'Brand pitch'}</label>
        <div className="op-draft-tools">
          <button type="button" className="op-ai-button" disabled={!services.status?.aiAvailable || !creator || generating || savingGmail}
            onClick={generatePitch}>{generating ? 'Generating…' : 'Generate AI draft'}</button>
          <button disabled={generating || savingGmail || (draft === defaultDraft && subject === defaultSubject)}
            onClick={() => { update({ draft: undefined, subject: undefined }); setFeedback(''); }}>Reset draft</button>
        </div>
      </div>
      <textarea id="op-message" name="draft" ref={text} value={draft} rows="7" disabled={generating || savingGmail} onChange={event => {
        update({ draft: event.target.value }); setFeedback('');
      }} />
      <div className="op-actions">
        <button className="op-primary" onClick={copy} disabled={!draft.trim()}>Copy draft</button>
        <button className="op-secondary" aria-pressed={!!record.done} onClick={() => {
          update({ done: !record.done, saved: true }); setFeedback(record.done ? 'Returned to follow-up.' : contact + ' · saved in shortlist.');
        }}>{record.done ? 'Undo ' + contact.toLowerCase() : brand.past ? 'Mark intro requested' : 'Mark contacted'}</button>
      </div>
      <span className="op-feedback" role="status">{feedback || 'Drafts are saved in this browser. No email has been sent.'}</span>
      <section className="op-gmail" aria-label="Gmail connection">
        <div className="op-gmail-heading">
          <h3>Gmail</h3>
          {services.status?.connected && <button type="button" className="op-text" onClick={services.disconnect} disabled={savingGmail}>Disconnect</button>}
        </div>
        {services.status?.connected ? <>
          <p className="op-gmail-account"><span className="op-gmail-dot" /> Connected as {services.status.email}</p>
          <div className="op-actions">
            <button type="button" className="op-secondary" disabled={generating || savingGmail || !subject.trim() || !draft.trim()}
              onClick={saveGmailDraft}>{savingGmail ? 'Saving to Gmail…' : gmailDraft ? 'Update Gmail draft' : 'Create Gmail draft'} <Icon name="arrow" /></button>
            {gmailDraft && <a className="op-text" href={gmailDraft.url} target="_blank" rel="noreferrer">View Gmail drafts <Icon name="ext" /></a>}
          </div>
          <p className="op-match-note">Review and send the draft from Gmail.</p>
        </> : <>
          <p className="op-match-note">{services.status?.gmailSetup || 'Connect your Google mailbox to create drafts in Gmail.'}</p>
          <button type="button" className="op-secondary" disabled={!services.status?.gmailAvailable || services.connecting}
            onClick={services.connect}>{services.connecting ? 'Connecting…' : 'Connect Gmail'} <Icon name="arrow" /></button>
          {services.connectUrl && <a className="op-text" href={services.connectUrl} target="_blank" rel="noreferrer">Continue to Google <Icon name="ext" /></a>}
        </>}
        {services.error && <p className="op-feedback" role="alert">{services.error}</p>}
      </section>
      </>}
      <div className="op-proof">
        <h3>Promotion evidence</h3>
        <p>{evidenceSummary}</p>
        <button type="button" className="op-secondary op-proof-link" aria-haspopup="dialog" onClick={() => setEvidenceOpen(true)}>
          View promotion evidence <Icon name="chev" />
        </button>
      </div>
    </Sheet>
    {evidenceOpen && <PromotionEvidenceSheet brand={brand} summary={evidenceSummary}
      onBack={() => setEvidenceOpen(false)} {...{ onClose, onEvidence, tierName }} />}
    {historyOpen && <CollaborationSheet brand={brand} onBack={() => setHistoryOpen(false)} {...{ onClose, onEvidence }} />}
  </>;
}

function Directory({ items, shortlist, relationship, setRelationship, actions, onExport, Pagination, Header }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [filters, setFilters] = useState({ page: 1, size: 25, sort: 'accounts', descending: true });
  const text = useDeferredValue(query).trim().toLowerCase();
  const update = patch => setFilters(previous => ({ ...previous, page: 1, ...patch }));
  const result = items.filter(brand => {
    const { record } = actions(brand);
    if (shortlist && !record.saved) return false;
    if (relationship && (relationship === 'past') !== brand.past) return false;
    if (status && (status === 'done') !== !!record.done) return false;
    return !text || [brand.name, brand.sector, record.creator ?? brand.pitch].some(value => value.toLowerCase().includes(text));
  });
  const onSort = sort => update({ sort, descending: filters.sort === sort ? !filters.descending : sort !== 'name' });
  result.sort((a, b) => {
    const x = a[filters.sort], y = b[filters.sort];
    return (typeof x === 'number' ? x - y : x.localeCompare(y)) * (filters.descending ? -1 : 1);
  });
  const page = Math.min(filters.page, Math.max(1, Math.ceil(result.length / filters.size)));
  const start = (page - 1) * filters.size;
  const exportList = () => onExport(shortlist ? 'shortlist' : 'opportunities', result.map(brand => {
    const { record } = actions(brand);
    return {
      brand: brand.name, industry: brand.sector, platforms: [...brand.platforms].join(', '),
      contact: brand.contact, suggestedCreator: record.creator ?? brand.pitch,
      creatorAccounts: brand.accounts, uniquePosts: brand.count, latest: brand.latest,
      relationship: brand.past ? 'Past collaboration' : 'Prospect', saved: !!record.saved,
      outreach: record.done ? brand.past ? 'Intro requested' : 'Contacted' : 'To contact',
      evidence: brand.posts[0].url, priorCollaboration: brand.history[0]?.url || '',
    };
  }));
  return <section className="r-panel op-directory">
    <p className="op-relationship-guide">
      <strong>Past collaborations</strong> have disclosed promotions with Opraah’s exclusive or super-exclusive creators.{' '}
      <strong>New prospects</strong> have no such collaboration in our records. Direct agency relationships need confirmation.
    </p>
    <div className="r-tools">
      <label className="r-search"><Icon name="search" />
        <input aria-label="Search opportunities" name="opportunities" autoComplete="off" type="search"
          placeholder="Search brands, industries or creators…" value={query} onChange={event => { setQuery(event.target.value); update({}); }} />
      </label>
      <label className="r-field"><select aria-label="Relationship" name="relationship" value={relationship} onChange={event => {
        setRelationship(event.target.value); update({});
      }}><option value="">All relationships</option><option value="past">Past collaborations</option><option value="new">New prospects</option></select></label>
      <label className="r-field"><select aria-label="Outreach" name="outreach" value={status} onChange={event => {
        setStatus(event.target.value); update({});
      }}><option value="">All stages</option><option value="todo">To contact</option><option value="done">Contacted or intro requested</option></select></label>
      <button className="r-reset" onClick={() => { setQuery(''); setRelationship(''); setStatus(''); update({}); }}>Reset</button>
      <button className="r-export" disabled={!result.length} onClick={exportList}><Icon name="download" />Export CSV</button>
    </div>
    {result.length ? <div className="r-table-scroll" key={page} tabIndex={0} aria-label="Brand opportunities">
      <table className="r-table op-table">
        <thead><tr>
          <Header label="Brand" field="name" {...{ filters, onSort }} />
          <th>Suggested contact</th><th>Creator to pitch</th>
          <Header label="Creators" field="accounts" numeric {...{ filters, onSort }} />
          <Header label="Posts" field="count" numeric {...{ filters, onSort }} />
          <Header label="Last active" field="latest" {...{ filters, onSort }} />
          <th>Next step</th><th>Save</th>
        </tr></thead>
        <tbody>{result.slice(start, start + filters.size).map(brand => {
          const { record, open, toggle } = actions(brand);
          return <tr key={brand.id}>
            <td><button className="op-table-brand" onClick={open}><BrandMark brand={brand} /><span>{brand.name}<small>{brand.sector}</small></span></button></td>
            <td>{brand.contact}</td><td>{(record.creator ?? brand.pitch)
              ? <CreatorIdentity key={record.creator ?? brand.pitch} name={record.creator ?? brand.pitch} compact />
              : 'No close match'}</td>
            <td className="r-number">{brand.accounts}</td><td className="r-number">{brand.count}</td><td>{day(brand.latest)}</td>
            <td><button className="op-text" onClick={open}>{record.done ? brand.past ? 'Intro requested' : 'Contacted' : brand.past ? 'Draft intro' : 'Draft pitch'} <Icon name="chev" /></button></td>
            <td><SaveButton saved={!!record.saved} brand={brand} onToggle={toggle} /></td>
          </tr>;
        })}</tbody>
      </table>
    </div> : <p className="op-empty">{shortlist ? 'Save brands from Opportunities or widen your filters to see them here.' : 'No matching opportunities. Try another search or date range.'}</p>}
    <Pagination count={result.length} page={page} size={filters.size} onPage={page => update({ page })} onSize={size => update({ size })} />
  </section>;
}

export function useOutreach() {
  const [records, setRecords] = useState(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('opraah:outreach:v1'));
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch { /* Browser storage may be disabled. */ }
    return {};
  });
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    try { localStorage.setItem('opraah:outreach:v1', JSON.stringify(records)); }
    catch { setTemporary(true); }
  }, [records]);
  const updateRecord = (id, patch) => setRecords(previous => ({ ...previous, [id]: { ...previous[id], ...patch } }));
  return { records, temporary, updateRecord, saved: Object.entries(records).filter(([key, item]) => !key.startsWith('[') && item.saved).length };
}

export function Opportunities({ view, outreach, posts, brands, rosterEvidence, onEvidence, onExport, Pagination, Header, tierName }) {
  const promotions = useMemo(() => indexPromotions(posts, brands, rosterEvidence), [posts, brands, rosterEvidence]);
  const last = promotions[0].post.date;
  const first = promotions[promotions.length - 1].post.date;
  const [incoming] = useState(() => new URLSearchParams(location.search));
  const [range, setRange] = useState(() => {
    const days = Number(incoming.get('days'));
    return [7, 30, 90].includes(days) ? dateRange(last, days) : [researchStart, last];
  });
  const [platform, setPlatform] = useState(() => {
    const value = incoming.get('platform');
    return ['Instagram', 'YouTube'].includes(value) ? value : '';
  });
  const { records, saved, updateRecord, temporary } = outreach;
  const [relationship, setRelationship] = useState('');
  const [from, to] = range;
  const items = useMemo(() => groupPromotions(promotions, from, to, platform), [promotions, from, to, platform]);
  const past = items.filter(item => item.past);
  const prospects = items.filter(item => !item.past);
  const multiple = items.filter(item => item.accounts > 1).length;
  const home = view === 'opportunities';
  const shortlist = view === 'shortlist';
  const review = [...new Map(rosterEvidence.filter(item => needsBrandReview(item.brand) && item.date >= from && item.date <= to
    && (!platform || item.platform === platform)).map(item => [item.url, item])).values()];
  const hidden = saved - items.filter(item => records[item.id]?.saved).length;
  const browse = filter => {
    setRelationship(filter);
    window.location.hash = 'directory';
  };
  const [modal, setModal] = useState(() => {
    const id = incoming.get('brand');
    if (view !== 'directory' || !id) return null;
    const brand = items.find(item => item.id === id)
      || groupPromotions(promotions, first, last, '').find(item => item.id === id);
    if (!brand) return null;
    const ids = [...new Set(incoming.getAll('creatorId'))];
    if (ids.length) {
      const selectedCreators = ids.map(cid => {
        const person = roster.find(item => rosterId(item) === cid);
        if (!person) return null;
        return brand.recommendations.find(match => match.name === person.name)
          || { name: person.name, label: 'Selected in brand review' };
      });
      if (selectedCreators.some(item => !item)) return null;
      const pitch = selectedCreators.length === 1 ? selectedCreators[0].name : '';
      return { ...brand, pitch, selectedCreators, draftKey: JSON.stringify([id, ...ids.sort()]) };
    }
    const creator = incoming.get('creator');
    const pitch = brand.recommendations.some(match => match.name === creator) ? creator : brand.pitch;
    return { ...brand, pitch };
  });
  const previousView = useRef(view);
  useEffect(() => {
    if (previousView.current === view) return;
    previousView.current = view;
    setModal(null);
    if (view !== 'directory') setRelationship('');
  }, [view]);
  // Persist the displayed creator with each outreach change, even as filters reorder suggestions.
  const remember = (brand, patch) => {
    const key = brand.draftKey ?? brand.id;
    if (brand.draftKey && 'saved' in patch) updateRecord(brand.id, { saved: patch.saved });
    updateRecord(key, { creator: records[key]?.creator ?? brand.pitch, ...patch });
  };
  const actions = brand => {
    const record = records[brand.id] || {};
    return {
      record,
      toggle: () => remember(brand, { saved: !record.saved }),
      open: () => setModal(brand),
    };
  };

  return <main className="op-main" id="research-main" tabIndex={-1}>
    {incoming.has('brand') && <a className="op-back" href={`?days=${incoming.get('days')}&platform=${incoming.get('platform') || ''}#/brand/${encodeURIComponent(incoming.get('brand'))}`}>← Back to brand review</a>}
    {!home && <a className="op-back" href="#opportunities"><Icon name="chevL" /> Opportunities</a>}
    <div className="op-title">
      <div>
        <h1>{home ? 'Who to contact' : shortlist ? 'Saved brands' : 'All brands'}</h1>
        <p>{shortlist ? plural(saved, 'brand') + ' saved in this browser' : plural(multiple, 'brand') + ' featured across multiple creator accounts.'}</p>
      </div>
      <div className="op-controls">
        <select name="platform" aria-label="Platform" value={platform} onChange={event => setPlatform(event.target.value)}>
          <option value="">All platforms</option><option>Instagram</option><option>YouTube</option>
        </select>
        <button className="op-dates" onClick={() => setModal('dates')}>
          <SymbolIcon name="calendar" />{formatter.formatRange(new Date(from), new Date(to))}
        </button>
        {home && <button className="op-all" onClick={() => browse('')}>All {items.length} brands <Icon name="arrow" /></button>}
      </div>
    </div>
    <p className="op-match-note">Latest audited post {day(last)}</p>
    {temporary && <p role="alert">Storage unavailable. Keep this tab open to retain your changes.</p>}
    {shortlist && hidden > 0 && <div className="op-hidden">{plural(hidden, 'saved brand')} outside these filters.
      <button className="op-text" onClick={() => { setPlatform(''); setRange([first, last]); }}>Show all dates and platforms</button>
    </div>}
    {home ? <div className="op-columns">
      <OpportunityColumn past items={past} actions={actions} onBrowse={() => browse('past')} />
      <OpportunityColumn items={prospects} actions={actions} onBrowse={() => browse('new')} />
    </div> : <Directory key={view} {...{ items, actions, shortlist, relationship, setRelationship, onExport, Pagination, Header }} />}
    {review.length > 0 && <details className="op-match-note">
      <summary>Brand review · {review.length} source records</summary>
      {review.map((item, i) => <p key={i}>
        <a className="op-text" href={item.url} target="_blank" rel="noreferrer">{item.brand} · {day(item.date)} <Icon name="ext" /></a>
      </p>)}
    </details>}
    <footer className="op-footer">
      <span>Counts use distinct creator accounts and unique posts.</span>
      <a href="#research">Explore research <Icon name="arrow" /></a>
    </footer>
    {modal === 'dates' ? <PeriodPicker {...{ first, last, range }} onClose={() => setModal(null)}
      onApply={value => { setRange(value); setModal(null); }} /> : modal &&
      <BrandSheet brand={modal} record={{ ...records[modal.draftKey ?? modal.id], saved: records[modal.id]?.saved }} update={patch => remember(modal, patch)}
        onClose={() => setModal(null)} {...{ onEvidence, tierName }} />}
  </main>;
}
