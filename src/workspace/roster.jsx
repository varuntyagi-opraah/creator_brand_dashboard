import { useRef, useState } from 'react';
import { FitScore } from '../components/ui.jsx';
import { F, compared, options, openBrand, picks, selection, liveDeals } from './discover.jsx';
import { CreatorEmails } from './creator-emails.jsx';
import {
  flags,
  ic,
  Select,
  elements,
  toast,
  drawer,
  closeModal,
  modal,
} from './ui.jsx';
import { periodRange, R, dateLabel, esc, refresh, face, money, logo, canList, uid, canSell, go, render } from './core.jsx';
import {
  demo,
  creators,
  C,
  brands,
  pitchIdea,
  conflict,
  B,
  S,
  save,
  D,
  K,
  logDeal,
  owners,
  today,
  plus,
} from './data.js';
import { openDeal } from './pipeline.jsx';
const roleFilters = new Map();
let creatorFilter;
function creatorPage() {
  if (!roleFilters.has(S.role)) roleFilters.set(S.role, { q: '', cat: 'All niches', net: 'All platforms' });
  creatorFilter = roleFilters.get(S.role);
  const target = B(R.id);
  return (
    <>
      <div className={'pagehead'}>
        <div>
          <h1>Exclusive creators</h1>
          <p>{S.role} · {creatorFilter.q || 'All creators'} · {creatorFilter.cat} · {creatorFilter.net}</p>
          {target && <button className="link" onClick={() => openBrand(target.id)}>
            Back to {target.name} · {periodRange(F.days)}
          </button>}
          <p>
            {demo
              ? 'Explore the sample roster and compare up to three creators.'
              : 'Compare up to three Opraah creators by niche and past partnerships.'}
          </p>
        </div>
        <button
          className={'btn dark'}
          id={'compareBtn'}
          onClick={(event) => {
            compareCreators(compared);
          }}
          {...flags(compared.length < 2 ? 'disabled' : '')}
        >
          {ic('columns-2')}
          {' Compare ('}
          {compared.length}
          {')'}
        </button>
      </div>
      <div
        className={'d-filter'}
        style={{
          maxWidth: '780px',
          marginBottom: '20px',
        }}
      >
        <label className={'searchbox'}>
          {ic('search')}
          <input
            type={'search'}
            placeholder={demo ? 'Search by name or language' : 'Search by name or niche'}
            aria-label={demo ? 'Search by name or language' : 'Search by name or niche'}
            key={S.role}
            defaultValue={esc(creatorFilter.q)}
            onInput={(event) => {
              creatorFilter.q = event.currentTarget.value;
              refresh();
            }}
          />
        </label>
        <Select
          aria-label={'Niche'}
          onChange={(event) => {
            creatorFilter.cat = event.currentTarget.value;
            refresh();
          }}
        >
          {options(['All niches', ...new Set(creators.map((c) => c.niche))], creatorFilter.cat)}
        </Select>
        <Select
          aria-label={'Platform'}
          onChange={(event) => {
            creatorFilter.net = event.currentTarget.value;
            refresh();
          }}
        >
          {options(['All platforms', 'Instagram', 'YouTube'], creatorFilter.net)}
        </Select>
      </div>
      <div id={'directory'}>{directory()}</div>
    </>
  );
}
function directory() {
  let a = creators.filter(
    (c) =>
      (c.name + ' ' + c.language + ' ' + c.city + ' ' + c.focus)
        .toLowerCase()
        .includes(creatorFilter.q.toLowerCase().trim()) &&
      (creatorFilter.cat === 'All niches' || c.niche === creatorFilter.cat) &&
      (creatorFilter.net === 'All platforms' ||
        (c.platforms ? c.platforms.includes(creatorFilter.net) : c.platform === creatorFilter.net)),
  );
  return a.length ? (
    <div className={'grid3'}>
      {elements(
        a.map((c) => (
          <article className={'panel'}>
            <div className={'between'}>
              <button
                onClick={(event) => {
                  openCreator(c.id, R.id);
                }}
                className={'row'}
              >
                {face(c.face, 50)}
                <div>
                  <h3>{c.name}</h3>
                  <p className={'smallish muted'}>{[c.niche, c.language].filter(Boolean).join(' · ')}</p>
                </div>
              </button>
              <input
                type={'checkbox'}
                aria-label={'Compare ' + c.name + ''}
                {...flags(compared.includes(c.id) ? 'checked' : '')}
                onChange={(event) => {
                  checkCompare(c.id, event.currentTarget);
                }}
              />
            </div>
            <p className={'cdesc'}>{c.idea}</p>
            <div className={'stats3'}>{creatorStats(c)}</div>
            <div className={'between'}>
              <span className="smallish">{demo ? c.platform : c.past[0] ? 'Past partner · ' + c.past[0] : 'No past partners listed'}</span>
              <button
                className={'btn sm'}
                onClick={(event) => {
                  openCreator(c.id, R.id);
                }}
              >
                {'View profile'}
              </button>
            </div>
          </article>
        )),
      )}
    </div>
  ) : (
    <div className={'empty'}>
      {'No matches. '}
      <button
        className={'link'}
        onClick={(event) => {
          Object.assign(creatorFilter, { q: '', cat: 'All niches', net: 'All platforms' });
          document.querySelector('.d-filter input').value = '';
          refresh();
        }}
      >
        {'Reset filters'}
      </button>
    </div>
  );
}
function checkCompare(id, node) {
  if (compared.length === 3 && node.checked) {
    node.checked = false;
    return toast('Choose up to three creators.');
  }
  if (node.checked) compared.push(id);
  else compared.splice(compared.indexOf(id), 1);
  refresh();
}
function creatorStats(c) {
  if (!demo)
    return (
      <>
        <div>
          <h3>{new Set(c.past).size}</h3>
          <p className="muted small">Past brands</p>
        </div>
        {c.platforms.map((platform) => (
          <a key={platform} href={c[platform.toLowerCase()]} target="_blank" rel="noopener noreferrer">
            {ic(platform.toLowerCase(), 20)}
            <p className="small">{platform}</p>
          </a>
        ))}
      </>
    );
  return elements(
    [
      ['Followers', c.followers],
      ['Avg. views', c.views],
      ['Engagement', c.engagement],
    ].map(([n, v]) => (
      <div>
        <h3>{v}</h3>
        <p className={'muted small'}>{n}</p>
      </div>
    )),
  );
}
function BrandOpportunities({ creator, targets, bid }) {
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(() => S.creatorOutreach?.[creator.id]?.selected ?? []);
  const choices = targets.filter((brand) => selected.includes(brand.id));
  const canPitch = !demo && canSell();

  function toggle(id) {
    const next = selected.includes(id) ? selected.filter((item) => item !== id) : [...selected, id];
    S.creatorOutreach ??= {};
    S.creatorOutreach[creator.id] = { ...S.creatorOutreach[creator.id], selected: next };
    save();
    setSelected(next);
  }

  return (
    <>
      <h3 id="creator-brands">Brand opportunities</h3>
      {canPitch && choices.length > 0 && <div className="row wrap selected-brands" aria-label="Selected brands">
        {choices.map(brand => <button key={brand.id} className="tag" onClick={() => toggle(brand.id)}
          aria-label={'Remove ' + brand.name}>{brand.name} {ic('x', 12)}</button>)}
      </div>}
      {canPitch && targets.length > 0 && (
        <p className="muted smallish">Select brands to draft emails. Use the arrow to open a brand page.</p>
      )}
      {targets.length > 5 && <input type="search" aria-label="Search brand opportunities" placeholder="Search brands…"
        value={search} onChange={event => setSearch(event.target.value)} />}
      <div className="pitch-list" role="region" aria-labelledby="creator-brands" tabIndex={0}>
        {targets.filter(brand => brand.name.toLowerCase().includes(search.trim().toLowerCase())).map((brand) => {
          const restriction = conflict(brand.id, creator.id);
          const checked = selected.includes(brand.id);
          const match = brand.recommendations?.get(creator.id);
          const details = (
            <>
              {logo(brand.id)}
              <span className="grow">
                <b>{brand.name}</b><FitScore match={match} />
                <br />
                <span className={'smallish ' + (restriction ? 'danger' : 'muted')}>
                  {restriction || match?.label || brand.angle}
                </span>
              </span>
            </>
          );
          if (!canPitch) {
            return (
              <button key={brand.id} className="chooser row" onClick={() => openBrand(brand.id)}>
                {details}
                {ic('chevron-right')}
              </button>
            );
          }
          return (
            <div key={brand.id} className={'chooser row pitch-choice' + (checked ? ' current' : '')}>
              <label className="row grow">
                {details}
                <input
                  type="checkbox"
                  aria-label={'Select ' + brand.name}
                  checked={checked}
                  onChange={() => toggle(brand.id)}
                />
              </label>
              <button
                className="iconbtn"
                aria-label={'Open ' + brand.name + ' brand page'}
                title={'Open ' + brand.name}
                onClick={() => openBrand(brand.id)}
              >
                {ic('arrow-up-right', 20)}
              </button>
            </div>
          );
        })}
      </div>
      {canPitch && targets.length > 0 && (
        <button
          className="btn primary"
          disabled={!choices.length}
          onClick={() => drawer('Email drafts', (
            <CreatorEmails creator={creator} brands={choices} onBack={() => openCreator(creator.id, bid)} />
          ), 510)}
        >
          {ic('mail')} Draft emails ({choices.length})
        </button>
      )}
    </>
  );
}

function PastPartners({ partners }) {
  const [expanded, setExpanded] = useState(false);
  const names = [...new Set(partners)];
  const previewCount = 4;

  return (
    <section className="past-partners" aria-labelledby="past-partners-heading">
      <h3 id="past-partners-heading">Past partners</h3>
      {names.length ? (
        <ul id="past-partners-list" role="list">
          {(expanded ? names : names.slice(0, previewCount)).map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      ) : <p className="muted smallish">None listed</p>}
      {names.length > previewCount && (
        <button
          type="button"
          className="past-partners-toggle"
          aria-expanded={expanded}
          aria-controls="past-partners-list"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? 'Show fewer' : `Show all ${names.length}`}
        </button>
      )}
    </section>
  );
}

function openCreator(id, bid = '') {
  const c = C(id);
  if (!c) return;
  const targets = brands
    .filter((brand) => demo ? brand.ids.includes(id) : brand.recommendations.has(id))
    .sort((a, b) => {
      if (demo) return Number(b.id === bid) - Number(a.id === bid);
      const first = a.recommendations.get(id);
      const second = b.recommendations.get(id);
      return second.score - first.score || second.strength - first.strength
        || second.recent.localeCompare(first.recent) || a.name.localeCompare(b.name);
    });
  drawer(
    'Creator profile',
    <div className="creator-profile">
      <div className="row">
        {face(c.face, 54)}
        <div>
          <h2>{c.name}</h2>
          <p>{[c.platform, c.language, c.city].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      <div className="creator-details" role="region" aria-label="Creator details" tabIndex={0}>
        <div className="stats3">{creatorStats(c)}</div>
        <div>
          <h3>{demo || bid ? 'Pitch angle' : 'Content focus'}</h3>
          <p>{bid ? pitchIdea(bid, c) : c.idea}</p>
        </div>
        <div className="between">
          <span className="muted">Category</span>
          <b>{c.focus}</b>
        </div>
        {bid && !demo && B(bid).recommendations.get(c.id)?.proofs.slice(0, 1).map(proof =>
          <a className="link" key={proof.url} href={proof.url} target="_blank" rel="noreferrer">
            {proof.brand} · {dateLabel(proof.date)} {ic('external-link', 14)}
          </a>)}
        <PastPartners key={c.id} partners={c.past} />
        <div className="between">
          <span className="muted">Indicative rate · internal</span>
          <b>{c.rate ? money(c.rate) : 'Unknown'}</b>
        </div>
        {!demo && <p className="smallish muted">Audience and availability unknown · Verify with Talent</p>}
      </div>
      <BrandOpportunities creator={c} targets={targets} bid={bid} />
      {bid && canList() && !conflict(bid, id) ? (
        <button
          className={!demo && canSell() && targets.length ? 'btn' : 'btn primary'}
          onClick={(event) => {
            picks[bid] = [...new Set([...selection(bid), id])];
            closeModal();
            if (R.page === 'creators' && R.id === bid) return openBrand(bid);
            refresh();
            saveList(bid);
          }}
        >
          {R.page === 'creators' && R.id === bid ? 'Select for ' : 'Shortlist for '}
          {B(bid).name}
        </button>
      ) : (
        ''
      )}
    </div>,
    510,
  );
}
function compareCreators(ids, bid = '') {
  let a = ids.map(C).filter(Boolean);
  if (a.length < 2 || a.length > 3) return toast('Select two or three creators to compare.');
  modal(
    'Compare creators',
    <>
      <div className={'tablewrap'}>
        <table className={'table comparetable'}>
          <thead>
            <tr>
              <th>{demo ? 'Sample profiles' : 'Creator profiles'}</th>
              {elements(
                a.map((c) => (
                  <th>
                    {face(c.face, 56)}
                    <h3
                      style={{
                        color: '#111',
                        marginTop: '10px',
                      }}
                    >
                      {c.name}
                    </h3>
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {elements(
              Object.entries({
                focus: 'Content',
                ...(!demo && { past: 'Past brands' }),
                platform: 'Platform',
                language: 'Language',
                city: 'Based in',
                followers: 'Followers',
                views: 'Avg. views',
                engagement: 'Engagement',
                rate: 'Internal rate',
                idea: 'Pitch angle',
              }).map(([k, v]) => (
                <tr>
                  <th scope="row" className="muted">{v}</th>
                  {elements(
                    a.map((c) => (
                      <td data-attribute={v} data-creator={c.name}>
                        {k === 'rate'
                          ? c[k]
                            ? money(c[k])
                            : '—'
                          : bid && k === 'idea'
                            ? pitchIdea(bid, c)
                            : k === 'past'
                              ? c.past.join(' · ')
                              : c[k] || '—'}
                      </td>
                    )),
                  )}
                </tr>
              )),
            )}
            <tr>
              <td></td>
              {elements(
                a.map((c) => (
                  <td data-creator={c.name}>
                    <button
                      className={'link'}
                      onClick={(event) => {
                        openCreator(c.id, bid);
                      }}
                    >
                      {'View profile'}
                    </button>
                  </td>
                )),
              )}
            </tr>
          </tbody>
        </table>
      </div>
      {bid && canList() ? (
        <div className={'actions'}>
          <button
            className={'btn primary'}
            onClick={(event) => {
              saveList(bid);
            }}
          >
            {'Build shortlist'}
          </button>
        </div>
      ) : (
        ''
      )}
    </>,
    850,
  );
}
function RosterChoices({ bid, ids }) {
  const brand = B(bid);
  const [selected, setSelected] = useState(() => ids.filter((id) => !conflict(bid, id)));
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const rows = useRef(null);
  const search = query.trim().toLowerCase().replace(/^@/, '');
  const candidates = new Set([...brand.ids, ...selected]);
  if (showAll || search) {
    for (const creator of creators) candidates.add(creator.id);
  }
  const visible = Array.from(candidates, C).filter((creator) =>
    !search || [creator.name, creator.focus, creator.platform, creator.language, creator.id]
      .some((value) => value?.toLowerCase().includes(search))
  );

  function toggle(id, checked) {
    setSelected((current) => checked ? [...current, id] : current.filter((item) => item !== id));
  }

  return (
    <div>
      <div className="between">
        <b>Creators{selected.length > 0 && ' (' + selected.length + ' selected)'}</b>
        <button
          type="button"
          className="link smallish"
          onClick={() => {
            setQuery('');
            setShowAll(!showAll || !!search);
            rows.current.scrollTop = 0;
          }}
        >
          {showAll && !search ? 'Show suggested' : 'See full roster'}
        </button>
      </div>
      <label className="searchbox roster-search">
        {ic('search')}
        <input
          type="search"
          aria-label="Search creators"
          placeholder="Search by name, handle or niche"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            rows.current.scrollTop = 0;
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault();
          }}
        />
      </label>
      <div ref={rows} className="checkrows" id="pickrows">
        {visible.map((creator) => {
          const restriction = conflict(bid, creator.id);
          return (
            <label key={creator.id} className="row roster-row">
              {face(creator.face, 34)}
              <span className="grow">
                <b>{creator.name}</b>
                <br />
                <span className={'small ' + (restriction ? 'danger' : 'muted')}>
                  {restriction ||
                    [creator.platform, creator.niche, creator.language].filter(Boolean).join(' · ') +
                    (brand.ids.includes(creator.id) ? ' · Suggested' : '')}
                </span>
              </span>
              <input
                type="checkbox"
                name="roster"
                value={creator.id}
                disabled={!!restriction}
                checked={selected.includes(creator.id)}
                onChange={(event) => toggle(creator.id, event.target.checked)}
              />
            </label>
          );
        })}
        {!visible.length && (
          <p className="muted" role="status">
            {search ? 'No creators match your search.' : 'No suggested matches. Search the full roster.'}
          </p>
        )}
      </div>
      {selected.filter((id) => !visible.some((creator) => creator.id === id)).map((id) => (
        <input key={id} type="hidden" name="roster" value={id} />
      ))}
    </div>
  );
}
function saveList(bid, lid = '') {
  if (!canList()) return;
  const list = S.lists.find((l) => l.id === lid);
  modal(
    list ? 'Edit shortlist' : 'Save shortlist',
    <form
      className={'stack'}
      onSubmit={(event) => {
        commitList(event, bid, lid);
      }}
    >
      <div className={'row'}>
        {logo(bid)}
        <h3>{B(bid).name}</h3>
      </div>
      <label className={'field'}>
        {'Shortlist name'}
        <input
          required={true}
          maxLength={'70'}
          name={'title'}
          defaultValue={esc(list?.title || B(bid).product)}
        />
      </label>
      <RosterChoices bid={bid} ids={list?.creators || selection(bid)} />
      <div
        className={'actions'}
        style={{
          marginTop: '0',
        }}
      >
        <button
          type={'button'}
          className={'btn'}
          onClick={(event) => {
            closeModal();
          }}
        >
          {'Cancel'}
        </button>
        <button className={'btn primary'}>{'Save shortlist'}</button>
      </div>
    </form>,
  );
}
function sameCreators(a, b) {
  return a.length === b.length && a.every((id) => b.includes(id));
}

function shortlistDeal(list) {
  const linked = S.deals.find((deal) => deal.brand === list.brand && deal.shortlistId === list.id);
  if (linked) return linked;

  // Older workspaces saved the campaign and creators but no shortlist ID.
  const existing = liveDeals(list.brand).filter((deal) => !deal.shortlistId);
  const named = existing.find((deal) => deal.title.trim().toLowerCase() === list.title.trim().toLowerCase());
  if (named) return named;
  const matching = existing.filter((deal) => sameCreators(deal.creators, list.creators));
  const otherList = S.lists.some((other) =>
    other.id !== list.id && other.brand === list.brand && sameCreators(other.creators, list.creators)
  );
  return matching.length === 1 && !otherList ? matching[0] : null;
}

function ShortlistActions({ list, compact = false }) {
  if (!canSell()) return null;
  const deal = shortlistDeal(list);
  const active = liveDeals(list.brand);
  const primary = compact ? 'btn sm primary' : 'btn primary';
  if (deal) {
    return (
      <>
        <button className={primary} onClick={() => openDeal(deal.id)}>
          View opportunity
        </button>
        {active.includes(deal) && !sameCreators(deal.creators, list.creators) && (
          <button className={compact ? 'link smallish' : 'btn'} onClick={() => editRoster(deal.id, list.id)}>
            Apply changes
          </button>
        )}
      </>
    );
  }
  return (
    <>
      <button className={primary} onClick={() => dealFromList(list.id)}>
        {!compact && ic('plus')} Create opportunity
      </button>
      {active.length > 0 && (
        <button className={compact ? 'link smallish' : 'btn'} onClick={() => attachList(list.id)}>
          {compact ? 'Apply to existing' : 'Use in an existing opportunity'}
        </button>
      )}
    </>
  );
}

function commitList(e, bid, lid) {
  e.preventDefault();
  if (!canList()) return;
  const fd = new FormData(e.target),
    ids = fd.getAll('roster'),
    title = fd.get('title').trim();
  if (!ids.length || !title) return toast('Name the shortlist and select at least one eligible creator.');
  let l = S.lists.find((x) => x.id === lid);
  if (l) {
    const deal = shortlistDeal(l);
    if (deal) deal.shortlistId = l.id;
  } else {
    l = {
      id: uid(),
      brand: bid,
    };
    S.lists.unshift(l);
  }
  Object.assign(l, {
    title,
    creators: ids,
  });
  picks[bid] = ids.slice();
  refresh();
  modal(
    'Shortlist saved',
    <div className={'stack'}>
      <div className={'row'}>
        {logo(bid)}
        <div>
          <h3>{esc(title)}</h3>
          <p className={'muted'}>
            {B(bid).name}
            {' · '}
            {ids.length}
            {' selected'}
          </p>
        </div>
      </div>
      {elements(
        ids.map((id) => (
          <div className={'row'}>
            {face(C(id).face)}
            <b>{C(id).name}</b>
          </div>
        )),
      )}
      <ShortlistActions list={l} />
      <button
        className={'link'}
        onClick={(event) => {
          go('lists');
        }}
      >
        {'View all shortlists'}
      </button>
    </div>,
    460,
  );
}
function attachList(lid) {
  let l = S.lists.find((x) => x.id === lid);
  modal(
    'Apply shortlist',
    <>
      <p className={'muted'}>
        {
          'Choose an opportunity to review and replace its current creator selection. Sent pitches keep their original profiles.'
        }
      </p>
      {elements(
        liveDeals(l.brand).map((d) => (
          <button
            className={'chooser between'}
            onClick={(event) => {
              editRoster(d.id, lid);
            }}
          >
            <b>{esc(d.title)}</b>
            <span>
              {d.owner}
              {' · '}
              {d.stage}
            </span>
          </button>
        )),
      )}
    </>,
  );
}
function editRoster(id, lid = '') {
  let d = D(id);
  if (!canSell() || !d || ['Won', 'Lost'].includes(d.stage)) return;
  modal(
    'Edit opportunity shortlist',
    <form
      onSubmit={(event) => {
        updateRoster(event, d.id, lid);
      }}
    >
      <p
        className={'muted'}
        style={{
          marginBottom: '15px',
        }}
      >
        {B(d.brand).name}
        {' · '}
        {esc(d.title)}
        {'. Review the changes before saving.'}
      </p>
      <RosterChoices bid={d.brand} ids={lid ? S.lists.find((l) => l.id === lid).creators : d.creators} />
      <div className={'actions'}>
        <button className={'btn primary'}>{'Update creators'}</button>
      </div>
    </form>,
  );
}
function updateRoster(e, id, lid = '') {
  e.preventDefault();
  let d = D(id),
    a = new FormData(e.target).getAll('roster');
  if (!a.length) return toast('Select at least one creator.');
  const list = S.lists.find((item) => item.id === lid);
  const linkList = () => {
    if (list && list.brand === d.brand && sameCreators(a, list.creators)) d.shortlistId = list.id;
  };
  if (sameCreators(a, d.creators)) {
    linkList();
    save();
    closeModal();
    toast('Shortlist unchanged');
    return;
  }
  const drafts = S.drafts.filter(x => x.deal === id);
  const names = ids => ids.map(cid => C(cid)?.name || cid).join(', ') || 'None';
  const apply = () => {
    linkList();
    d.creators = a;
    S.drafts = S.drafts.filter(x => x.deal !== id);
    logDeal(d, 'Shortlist updated · ' + names(a));
    openDeal(id, 'shortlist');
    toast('Creators updated');
  };
  if (!drafts.length) return apply();
  const copy = drafts.map(x => [K(x.contact)?.name, x.email, x.subject, x.body, names(x.roster || [])].join('\n')).join('\n\n');
  modal('Review shortlist changes', <div className="stack">
    <p>Adding {names(a.filter(cid => !d.creators.includes(cid)))}</p>
    <p>Removing {names(d.creators.filter(cid => !a.includes(cid)))}</p>
    <p>Updating this shortlist will remove these unsent drafts.</p>
    {drafts.map(x => <p key={x.contact}>{K(x.contact)?.name || x.email} · {x.subject}</p>)}
    <div className="actions wrap">
      <button className="btn" onClick={closeModal}>Cancel</button>
      <a className="btn" download="opraah-drafts.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent(copy)}>Save a copy</a>
      <button className="btn primary" onClick={apply}>Update creators</button>
    </div>
  </div>);
}
function listsPage() {
  return (
    <>
      <div className={'pagehead'}>
        <div>
          <h1>{'Shortlists'}</h1>
          <p>{'Save a selection for each campaign and use it in a pitch.'}</p>
        </div>
        <button
          className={'btn dark'}
          onClick={(event) => {
            go('discover');
          }}
        >
          {ic('compass')}
          {' Discover brands'}
        </button>
      </div>
      {'\n '}
      {!S.lists.length ? (
        <div className={'empty'}>
          <h3>{'No saved shortlists'}</h3>
          {'Open a brand in Discover and select creators to get started.'}
        </div>
      ) : (
        ''
      )}
      <div className={'grid3'}>
        {elements(
          S.lists.map((l) => {
            const deal = shortlistDeal(l);
            return (
            <div key={l.id} className={'panel stack'}>
              <div className={'row'}>
                {logo(l.brand, 44)}
                <div className={'min'}>
                  <h3
                    style={{
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {esc(l.title)}
                  </h3>
                  <p className={'muted'}>
                    {B(l.brand).name}
                    {' · '}
                    {l.creators.length}
                    {' creators'}
                  </p>
                </div>
              </div>
              {deal && <p className="smallish muted">
                {deal.title} · {deal.owner} · Updated {dateLabel(deal.log?.at(-1)?.date)}
              </p>}
              <div>
                {elements(
                  l.creators.map((id) => (
                    <button
                      className={'row roster-row'}
                      style={{
                        width: '100%',
                      }}
                      onClick={(event) => {
                        openCreator(id, l.brand);
                      }}
                    >
                      {face(C(id).face)}
                      <b className={'grow'}>{C(id).name}</b>
                      {ic('chevron-right', 15)}
                    </button>
                  )),
                )}
              </div>
              <div className={'row wrap'}>
                {canList() ? (
                  <>
                    <button
                      className={'btn sm'}
                      onClick={(event) => {
                        removeListPrompt(l.id);
                      }}
                      aria-label={'Delete shortlist'}
                    >
                      {ic('trash-2', 15)}
                    </button>
                    <button
                      className={'btn sm'}
                      onClick={(event) => {
                        saveList(l.brand, l.id);
                      }}
                    >
                      {'Edit'}
                    </button>
                  </>
                ) : (
                  ''
                )}
                <ShortlistActions list={l} compact />
              </div>
            </div>
            );
          }),
        )}
      </div>
    </>
  );
}
function dealFromList(lid) {
  const list = S.lists.find((item) => item.id === lid);
  if (!list) return;
  const deal = shortlistDeal(list);
  if (deal) return openDeal(deal.id);
  newDeal(list.brand, list.creators, list.title, { shortlistId: lid });
}
function switchDealBrand(select, bid) {
  const form = new FormData(select.form);
  const shared = {
    owner: form.get('owner'),
    value: form.get('value'),
    due: form.get('due'),
  };
  newDeal(bid, [], form.get('title'), shared);
}
function newDeal(bid = '', ids = [], title = '', shared = {}) {
  if (!canSell()) return;
  const brand = B(bid);
  const candidates = brands.slice().sort((a, b) => a.name.localeCompare(b.name));
  modal(
    'New opportunity',
    <form
      className="stack deal-form"
      onSubmit={(event) => {
        createDeal(event, shared.shortlistId, bid);
      }}
    >
      {'\n '}
      <div className={'twocol'}>
        <label className={'field'}>
          {'Brand'}
          <input type="search" list="deal-brands" name="brand" autoComplete="off" required
            placeholder="Search brands…" defaultValue={brand?.name ?? ''}
            onChange={event => {
              const match = candidates.find(b => b.name.toLowerCase() === event.target.value.trim().toLowerCase());
              if (match && match.id !== bid) switchDealBrand(event.currentTarget, match.id);
            }} />
          <datalist id="deal-brands">
            {candidates.map(b => <option key={b.id} value={b.name} />)}
          </datalist>
        </label>
        <label className={'field'}>
          {'Owner'}
          <Select name="owner" required>
            <option value="" selected={!shared.owner}>Choose owner</option>
            {options(owners, shared.owner)}
          </Select>
        </label>
      </div>
      {'\n '}
      <label className={'field'}>
        {'Campaign or product'}
        <input name={'title'} required={true} maxLength={'80'} defaultValue={esc(title)} placeholder="Name this campaign" />
      </label>
      {'\n '}
      {liveDeals(bid).length ? (
        <div className={'notice'}>
          {'Already open at '}
          {B(bid).name}{' '}
          {elements(
            liveDeals(bid).map((d) => (
              <button
                type={'button'}
                className={'link'}
                onClick={(event) => {
                  openDeal(d.id);
                }}
              >
                {esc(d.title)}
                {' · '}
                {d.owner}
              </button>
            )),
            ', ',
          )}
        </div>
      ) : (
        ''
      )}
      {'\n '}
      <div className={'twocol'}>
        <label className={'field'}>
          {'Expected value (₹)'}
          <input
            name={'value'}
            type={'number'}
            min={'0'}
            max={'10000000000'}
            defaultValue={esc(shared.value ?? '')}
            placeholder={'Optional'}
          />
        </label>
        <label className={'field'}>
          {'Next action due'}
          <input
            type={'date'}
            required={true}
            name={'due'}
            min={today}
            defaultValue={esc(shared.due ?? plus(1))}
          />
        </label>
      </div>
      {'\n '}
      {brand && <RosterChoices bid={bid} ids={ids} />}
      <p className={'muted smallish'}>{'You can add creators later. Next, find a decision-maker.'}</p>
      {'\n '}
      <div
        className={'actions'}
        style={{
          marginTop: '0',
        }}
      >
        <button
          type={'button'}
          className={'btn'}
          onClick={(event) => {
            closeModal();
          }}
        >
          {'Cancel'}
        </button>
        <button className={'btn primary'}>{'Create opportunity'}</button>
      </div>
    </form>,
    610,
  );
}
function createDeal(e, shortlistId, bid) {
  e.preventDefault();
  if (!canSell()) return;
  let f = new FormData(e.target),
    brand = brands.find(b => b.name.toLowerCase() === f.get('brand').trim().toLowerCase())?.id;
  if (brand !== bid || !brand || !f.get('owner')) return toast('Choose a listed brand and an owner.');
  const title = f.get('title').trim();
  if (!title) return toast('Enter a campaign or product.');
  const list = S.lists.find((item) => item.id === shortlistId && item.brand === brand);
  const existing = list && shortlistDeal(list);
  if (existing) return openDeal(existing.id);
  if (liveDeals(brand).some((d) => d.title.toLowerCase() === title.toLowerCase()))
    return toast('This opportunity is already open. Choose the existing deal or rename this one.');
  let d = {
    id: uid(),
    brand,
    ...(list && { shortlistId: list.id }),
    title,
    owner: f.get('owner'),
    value: f.get('value') === '' ? null : Number(f.get('value')),
    stage: 'Qualified',
    contact: '',
    creators: f.getAll('roster'),
    next: 'Choose a contact',
    due: f.get('due'),
    log: [],
  };
  S.deals.unshift(d);
  logDeal(d, 'Qualified · ' + d.owner + ' created the opportunity');
  openDeal(d.id, 'contacts');
  toast('Opportunity created');
}
function removeListPrompt(id) {
  if (!canList()) return;
  modal(
    'Delete this shortlist?',
    <>
      <p>{'Removing the saved list won’t change existing opportunities, messages or campaigns.'}</p>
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
            S.lists = S.lists.filter((l) => l.id !== id);
            render();
            toast('Shortlist deleted');
          }}
        >
          {'Delete shortlist'}
        </button>
      </div>
    </>,
    460,
  );
}
export {
  creatorFilter,
  creatorPage,
  directory,
  checkCompare,
  creatorStats,
  openCreator,
  compareCreators,
  saveList,
  commitList,
  attachList,
  editRoster,
  updateRoster,
  listsPage,
  dealFromList,
  switchDealBrand,
  newDeal,
  createDeal,
  removeListPrompt,
};
