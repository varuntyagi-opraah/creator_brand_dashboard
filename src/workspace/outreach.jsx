import { canSell, esc, face, refresh, dateLabel, consumeFail, logo, uid } from './core.jsx';
import { PostPreviewThumbnail } from '../components/ResearchPreview.jsx';
import {
  demo,
  S,
  B,
  logDeal,
  save,
  D,
  K,
  today,
  plus,
  brands,
  owners,
  C,
  pitchIdea,
  conflict,
  defaultDays,
  periodLabel,
} from './data.js';
import {
  elements,
  flags,
  ic,
  closeModal,
  toast,
  updateSection,
  icons,
  drawer,
  modal,
  Select,
  asset,
} from './ui.jsx';
import { openDeal } from './pipeline.jsx';
import { editRoster, newDeal } from './roster.jsx';
const {
  contactsHTML,
  openContacts,
  compose,
  inboxPage,
  thread,
  planMeeting,
  followUp,
  findContacts,
  profileContact,
  Out,
} = (() => {
  const $ = (id) => document.getElementById('out-' + id);
  const open = (d) => d && !['Won', 'Lost'].includes(d.stage);
  const writable = (d) => canSell() && open(d);
  const contacts = (d) => S.contacts.filter((k) => k.brand === d.brand);
  const messages = (d, k) => S.messages.filter((m) => m.deal === d.id && (!k || m.contact === k.id));
  const drafts = () => S.drafts || [];
  const draft = (d, k) => drafts().find((x) => x.deal === d.id && x.contact === k.id);
  const first = (k) => k.name.trim().split(/\s+/)[0];
  const status = (k) => k.status || (k.verified ? 'Verified' : 'Unverified');
  const blocked = (k) => !!k && ['Bounced', 'Opted out'].includes(status(k));
  const ok = (k) =>
    k &&
    status(k) === 'Verified' &&
    k.email &&
    !S.contacts.some((other) => blocked(other) && other.email.toLowerCase() === k.email.toLowerCase());
  const selected = (v, w) => (v === w ? ' selected' : '');
  const options = (a, v) => elements(a.map((w) => <option {...flags(selected(v, w))}>{esc(w)}</option>));
  const tag = (k) => (
    <span className={'tag ' + (ok(k) ? 'good' : blocked(k) ? 'bad' : 'warn') + ''}>{esc(status(k))}</span>
  );
  const role = (k) =>
    k.responsibility ||
    (/director|chief|VP/i.test(k.role)
      ? k.type === 'Agency'
        ? 'Agency lead'
        : 'Budget approver'
      : 'Brief owner');
  const employer = (k) =>
    k.company || (k.type === 'Agency' ? k.role.split(' · ')[1] || 'Agency' : B(k.brand).name);
  const position = (k) => k.role.split(' · ')[0] + ' · ' + employer(k);
  const avatar = (k, size) =>
    Number.isInteger(k.face) ? (
      face(k.face, size)
    ) : (
      <span
        className={'out-initial'}
        style={{
          width: '' + size + 'px',
          height: '' + size + 'px',
        }}
      >
        {esc(
          k.name
            .split(' ')
            .map((v) => v[0])
            .join('')
            .slice(0, 2),
        )}
      </span>
    );
  const picker = (d, k) => (
    <div className={'row'}>
      {avatar(k, 44)}
      <div>
        <b>{esc(k.name)}</b>
        <div className={'small muted'}>{esc(position(k))}</div>
      </div>
    </div>
  );
  const last = (items) => items[items.length - 1];
  const lastSent = (d, k) => last(messages(d, k).filter(m => !m.incoming));
  const active = (d, k) =>
    S.deals.filter((x) => x.id !== d.id && open(x) && (x.contact === k.id || messages(x, k).length));
  const collision = (d, k) =>
    elements(
      active(d, k).map((x) => (
        <div className={'out-callout out-caution'}>
          {ic('triangle-alert', 16)}
          <div>
            {esc(x.owner)}
            {' owns another open opportunity with '}
            {esc(first(k))}
            {' · '}
            {esc(x.title)}
            {'. Check with them before outreach.'}
            {lastSent(x, k) && <p>Last email · {dateLabel(lastSent(x, k).date)}</p>}
            <button type="button" className="link" onClick={() => {
              if ($('subject')) writeDraft(d.id, k.id);
              thread(x.id, k.id);
            }}>Open related thread</button>
          </div>
        </div>
      )),
    );
  const reason = (k) =>
    status(k) === 'Opted out'
      ? 'This contact opted out of outreach.'
      : status(k) === 'Bounced'
        ? 'Delivery failed. Update the address before outreach.'
        : 'Verify the work email before outreach.';
  const openContacts = (id) => openDeal(id, 'contacts');
  const saveAction = (d, text, msg) => {
    logDeal(d, text);
    save();
    closeModal();
    refresh();
    if (msg) toast(msg);
  };
  function contactsHTML(d, choice) {
    const people = contacts(d);
    const k = people.find((p) => p.id === (choice || d.contact)) || people[0];
    const brandCount = people.filter((p) => p.type !== 'Agency').length;
    return (
      <div id={'out-contacts'} className={'out-contacts'}>
        {'\n      '}
        <section>
          {'\n        '}
          <div className={'between wrap'}>
            <div>
              <h2>{'Find decision-makers'}</h2>
              <p className={'muted out-sub'}>
                {brandCount}
                {' at the brand · '}
                {people.length - brandCount}
                {' at its agency'}
              </p>
            </div>
            {'\n          '}
            {writable(d) ? (
              <button
                className={'btn'}
                onClick={(event) => {
                  findContacts(d.id);
                }}
              >
                {ic('search', 16)}
                {demo ? ' Find more' : ' Add decision-maker'}
              </button>
            ) : (
              ''
            )}
            {'\n        '}
          </div>
          {'\n        '}
          <div className={'out-people'}>
            {elements(
              people.map((p) => (
                <button
                  className={'out-person ' + (k.id === p.id ? 'chosen' : '') + ''}
                  onClick={(event) => {
                    Out.pick(d.id, p.id);
                  }}
                  aria-pressed={k.id === p.id}
                >
                  {'\n          '}
                  {avatar(p, 74)}
                  <span className={'out-grow'}>
                    <span className={'row wrap'}>
                      <strong>{esc(p.name)}</strong>
                      {p.id === d.contact ? <span className={'tag'}>{blocked(p) ? 'Primary · Unavailable' : 'Primary'}</span> : ''}
                    </span>
                    {'\n          '}
                    <span>{esc(position(p))}</span>
                    {'\n          '}
                    <span className={'row small ' + (p.intro ? 'out-warm' : 'muted') + ''}>
                      {!ok(p) ? (
                        tag(p)
                      ) : p.intro ? (
                        <>
                          {
                            <>
                              {ic('users', 15)}
                              {' Warm introduction via '}
                            </>
                          }
                          {esc(p.intro)}
                        </>
                      ) : (
                        <>
                          {<>{ic('link', 14)} </>}
                          {esc(p.source)}
                        </>
                      )}
                    </span>
                  </span>
                  {ic('chevron-right', 18)}
                </button>
              )),
            ) || <div className={'empty'}>{'Find a brand or agency contact to start the conversation.'}</div>}
          </div>
          {'\n        '}
          {writable(d) ? (
            <button
              className={'btn ghost'}
              onClick={(event) => {
                Out.edit(d.id);
              }}
            >
              {ic('user-plus', 16)}
              {' Add contact'}
            </button>
          ) : (
            ''
          )}
          {'\n      '}
        </section>
        {'\n      '}
        <section id={'out-detail'}>
          {k ? detail(d, k) : <div className={'empty'}>{'No contacts added yet'}</div>}
        </section>
        {'\n    '}
      </div>
    );
  }
  function detail(d, k) {
    const history = messages(d, k),
      intro = d.intros?.[k.id];
    return (
      <div className={'stack'}>
        {'\n      '}
        <div className={'row'}>
          {avatar(k, 84)}
          <div className={'out-grow'}>
            <h2>{esc(k.name)}</h2>
            <p className={'out-sub'}>{esc(k.role)}</p>
          </div>
          {'\n      '}
          {writable(d) ? (
            <button
              className={'btn sm'}
              aria-label={'Edit contact'}
              onClick={(event) => {
                Out.edit(d.id, k.id);
              }}
            >
              {ic('pencil', 15)}
            </button>
          ) : (
            ''
          )}
        </div>
        {'\n      '}
        <dl className={'out-meta'}>
          <dt>{'Role in deal'}</dt>
          <dd>{esc(role(k))}</dd>
          <dt>{'Work email'}</dt>
          <dd>{canSell() ? esc(k.email) : 'Sales only'}</dd>
          <dt>{'Source'}</dt>
          <dd>{esc(k.source)}</dd>
          <dt>{'Last verified'}</dt>
          <dd className={'row wrap'}>
            {k.verified ? dateLabel(k.verified) + ' ' + k.verified.slice(0, 4) : '—'} {tag(k)}
          </dd>
        </dl>
        {'\n      '}
        {!ok(k) ? (
          <div className={'out-callout out-caution'}>
            {ic('shield-alert', 16)}
            <div>
              {reason(k)}{' '}
              {writable(d) && !blocked(k) ? (
                <button
                  className={'link'}
                  onClick={(event) => {
                    Out.verify(d.id, k.id);
                  }}
                >
                  {demo ? 'Simulate check' : 'Confirm verified'}
                </button>
              ) : (
                ''
              )}
            </div>
          </div>
        ) : (
          ''
        )}
        {'\n      '}
        {writable(d) && k.id !== d.contact && !blocked(k) ? (
          <div>
            <button
              className={'link'}
              onClick={(event) => {
                Out.primary(d.id, k.id);
              }}
            >
              {'Make primary contact'}
            </button>
          </div>
        ) : (
          ''
        )}
        {'\n      '}
        <div className={'out-break'}></div>
        <h3>{'Team history'}</h3>
        {'\n      '}
        {k.intro ? (
          <div className={'row'}>
            {k.intro === 'Meera' ? face(6, 38) : ic('users', 22)}
            <div>
              {esc(
                k.context ||
                  (k.id === 'k1' && k.brand === 'boat' && k.intro === 'Meera'
                    ? 'Meera spoke with ' + first(k) + ' at a creator event on 10 Dec.'
                    : k.intro + ' knows ' + first(k) + ' and can introduce you.'),
              )}
            </div>
          </div>
        ) : (
          ''
        )}
        {'\n      '}
        {intro ? (
          <div className={'out-callout'}>
            {ic('users', 16)}
            <div>
              {'Intro requested from '}
              {esc(intro.owner)}
              {' · '}
              {dateLabel(intro.date)}
              <p className={'out-sub'}>{esc(intro.body)}</p>
            </div>
          </div>
        ) : (
          ''
        )}
        {'\n      '}
        {collision(d, k)}
        {'\n      '}
        <div className={'between wrap out-rule'}>
          <span className={'row muted small'}>
            {ic('mail', 16)}
            {history.length
              ? history.length +
                ' message' +
                (history.length === 1 ? '' : 's') +
                ' · ' +
                dateLabel(last(history).date)
              : 'No email history on this deal'}
          </span>
          {'\n      '}
          {history.length && canSell() ? (
            <button
              className={'link'}
              onClick={(event) => {
                thread(d.id, k.id);
              }}
            >
              {'View thread'}
            </button>
          ) : (
            ''
          )}
        </div>
        {'\n      '}
        {writable(d) ? (
          <div className={'row wrap'}>
            <button
              className={'btn primary out-grow'}
              {...flags(!ok(k) ? 'disabled' : '')}
              onClick={(event) => {
                compose(d.id, k.id);
              }}
            >
              {ic('mail', 17)} {draft(d, k) ? 'Resume draft' : history.length ? 'Write email' : 'Draft pitch'}
            </button>
            {'\n      '}
            {k.intro && !intro && !blocked(k) ? (
              <button
                className={'btn ghost'}
                onClick={(event) => {
                  Out.intro(d.id, k.id);
                }}
              >
                {'Ask for an intro'}
              </button>
            ) : (
              ''
            )}
          </div>
        ) : (
          ''
        )}
        {'\n    '}
      </div>
    );
  }
  function pick(id, kid) {
    if (!$('contacts')) return profileContact(id, kid);
    updateSection('contacts', contactsHTML(D(id), kid));
    icons();
    const detailPanel = $('detail'),
      listPanel = detailPanel.previousElementSibling;
    if (detailPanel.getBoundingClientRect().top >= listPanel.getBoundingClientRect().bottom) {
      detailPanel.scrollIntoView({
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ? 'instant' : 'smooth',
        block: 'start',
      });
    }
  }
  function profileContact(id, kid) {
    const d = D(id),
      k = K(kid);
    if (!d || !k) return;
    drawer(
      'Contact profile',
      <>
        {detail(d, k)}
        {writable(d) ? (
          <div className={'actions'}>
            <button
              className={'btn'}
              onClick={(event) => {
                findContacts(id);
              }}
            >
              {ic('search', 16)}
              {demo ? ' Find more' : ' Add decision-maker'}
            </button>
            <button
              className={'btn'}
              onClick={(event) => {
                closeModal();
                openContacts(id);
              }}
            >
              {'View all contacts'}
            </button>
          </div>
        ) : (
          ''
        )}
      </>,
      520,
    );
  }
  function primary(id, kid) {
    const d = D(id);
    if (!writable(d)) return;
    d.contact = kid;
    saveAction(d, K(kid).name + ' set as primary contact', 'Primary contact updated');
  }
  function intro(id, kid) {
    const d = D(id),
      k = K(kid);
    if (!writable(d) || blocked(k)) return;
    modal(
      'Ask for a warm introduction',
      <form
        className={'stack'}
        onSubmit={(event) => {
          Out.saveIntro(event, id, kid);
        }}
      >
        {'\n      '}
        {picker(d, k)}
        <label className={'field'}>
          {'Message to '}
          {esc(k.intro)}
          <textarea
            rows={'5'}
            required={true}
            id={'out-intro'}
            defaultValue={esc(
              'Hi ' +
                k.intro +
                ', could you introduce me to ' +
                k.name +
                '? I’d like to share creator ideas for ' +
                B(d.brand).name +
                ' and learn what the team needs for ' +
                d.title +
                '.',
            )}
          />
        </label>
        {'\n      '}
        <p className={'muted small'}>
          {demo
            ? 'This logs an internal request in the demo. No message leaves Opraah.'
            : 'Record the introduction request in this workspace.'}
        </p>
        {'\n      '}
        <div className={'actions'}>
          <button className={'btn primary'}>
            {ic('users', 16)}
            {' Log intro request'}
          </button>
        </div>
      </form>,
    );
  }
  function saveIntro(event, id, kid) {
    event.preventDefault();
    const d = D(id),
      k = K(kid),
      body = $('intro').value.trim();
    if (!writable(d) || !body) return;
    d.intros = {
      ...d.intros,
      [kid]: {
        owner: k.intro,
        date: today,
        body,
      },
    };
    d.next = 'Check with ' + k.intro + ' about the introduction to ' + first(k);
    d.due = plus(2);
    saveAction(
      d,
      'Introduction to ' + k.name + ' requested via ' + k.intro + ' · ' + body,
      'Intro request logged',
    );
    if ($('contacts')) pick(id, kid);
  }
  const pool = [
    [
      'Tanvi Kapoor',
      'Influencer Marketing Lead',
      'Brand',
      13,
      'Verified',
      'Company directory',
      'Meera',
      'Brief owner',
    ],
    [
      'Vikram Shah',
      'Brand Marketing Director',
      'Brand',
      14,
      'Unverified',
      'Event directory',
      '',
      'Budget approver',
    ],
    ['Neil Khanna', 'Account Lead', 'Agency', 15, 'Verified', 'Agency roster', 'Rohan', 'Agency lead'],
    ['Tara Rao', 'Partnerships Manager', 'Brand', 17, 'Bounced', 'Past campaign', '', 'Campaign manager'],
    ['Devika Singh', 'Media Buyer', 'Agency', null, 'Opted out', 'Past campaign', '', 'Media buyer'],
  ];
  function suggestions(d) {
    const offset = Math.max(
      0,
      brands.findIndex((b) => b.id === d.brand),
    );
    const names = [
      ['Kavya', 'Naina', 'Anika', 'Gauri', 'Amrita', 'Vani', 'Siya', 'Uma'],
      ['Varun', 'Rishabh', 'Arjun', 'Ayush', 'Rohit', 'Mohit', 'Sameer', 'Tahir'],
      ['Aman', 'Karan', 'Mukul', 'Arvind', 'Kabir', 'Anuj', 'Amit', 'Manav'],
      ['Sanaya', 'Ishita', 'Preeti', 'Amita', 'Leena', 'Sheena', 'Maya', 'Aditi'],
      ['Reshma', 'Neha', 'Asha', 'Anu', 'Avani', 'Esha', 'Smita', 'Sanya'],
    ];
    return pool.map(([name, role, type, face, status, source, intro, responsibility], i) => {
      if (offset) name = names[i][(offset - 1) % 8] + ' ' + name.split(' ')[1];
      return {
        name,
        role,
        type,
        face,
        status,
        source,
        intro,
        responsibility,
        brand: d.brand,
        company: type === 'Agency' ? 'North Agency' : B(d.brand).name,
        email: name.toLowerCase().replace(' ', '.') + '.' + d.brand + '@example.com',
        verified: status === 'Verified' ? plus(-5) : '',
      };
    });
  }
  function findContacts(id) {
    if (!demo) return Out.edit(id);
    const d = D(id);
    if (!writable(d)) return;
    if (consumeFail('lookup'))
      return modal(
        'Directory unavailable',
        <div className={'stack'}>
          <p>{'A simulated connection failure stopped the lookup. Existing contacts are still available.'}</p>
          <div className={'actions'}>
            <button
              className={'btn'}
              onClick={(event) => {
                Out.edit(id);
              }}
            >
              {'Add manually'}
            </button>
            <button
              className={'btn primary'}
              onClick={(event) => {
                findContacts(id);
              }}
            >
              {'Try again'}
            </button>
          </div>
        </div>,
        470,
      );
    drawer(
      'Find decision-makers',
      <div className={'stack'}>
        {'\n      '}
        <div className={'row'}>
          {logo(d.brand, 44)}
          <div>
            <h3>{esc(B(d.brand).name)}</h3>
            <div className={'muted small'}>{'Sample directory · Brand and agency contacts'}</div>
          </div>
        </div>
        {'\n      '}
        <div className={'row'}>
          <input
            id={'out-query'}
            type={'search'}
            placeholder={'Name or job title'}
            aria-label={'Search contacts'}
            onInput={(event) => {
              Out.filterPeople();
            }}
          />
          <Select
            aria-label={'Employer'}
            id={'out-type'}
            style={{
              maxWidth: '130px',
            }}
            onChange={(event) => {
              Out.filterPeople();
            }}
          >
            <option value={''}>{'All teams'}</option>
            <option>{'Brand'}</option>
            <option>{'Agency'}</option>
          </Select>
        </div>
        {'\n      '}
        <div>
          {elements(
            suggestions(d).map((k, i) => {
              const saved = S.contacts.find((p) => p.email.toLowerCase() === k.email);
              return (
                <div className={'out-result'} data-kind={k.type}>
                  <div className={'between wrap'}>
                    {picker(d, k)}
                    {saved ? (
                      <span className={'tag'}>{'Added'}</span>
                    ) : (
                      <button
                        className={'btn sm'}
                        onClick={(event) => {
                          Out.add(id, i);
                        }}
                      >
                        {ic('plus', 15)}
                        {' Add'}
                      </button>
                    )}
                  </div>
                  <div className={'row wrap muted small'}>
                    {tag(saved || k)}
                    {esc(k.source)}
                    {k.intro ? ' · Intro via ' + esc(k.intro) : ''}
                  </div>
                </div>
              );
            }),
          )}
          <div id={'out-noresults'} hidden={true} className={'empty'}>
            {'No matching contacts. Try another title or add a contact.'}
          </div>
        </div>
        {'\n      '}
        <div className={'between wrap'}>
          <p className={'muted small'}>{'Fictional people and email addresses'}</p>
          <button
            className={'btn'}
            onClick={(event) => {
              Out.edit(id);
            }}
          >
            {ic('user-plus', 16)}
            {' Add manually'}
          </button>
        </div>
        {'\n    '}
      </div>,
      600,
    );
  }
  function filterPeople() {
    const q = $('query').value.toLowerCase().trim(),
      type = $('type').value;
    let count = 0;
    document.querySelectorAll('.out-result').forEach((el) => {
      el.hidden = (type && el.dataset.kind !== type) || !el.textContent.toLowerCase().includes(q);
      if (!el.hidden) count++;
    });
    $('noresults').hidden = count > 0;
  }
  function add(id, i) {
    const d = D(id),
      k = {
        ...suggestions(d)[i],
        id: uid(),
      };
    if (!writable(d) || S.contacts.some((p) => p.email.toLowerCase() === k.email)) return;
    S.contacts.push(k);
    if ((!d.contact || blocked(K(d.contact))) && ok(k)) d.contact = k.id;
    saveAction(d, 'Added ' + k.name + ' from ' + k.source, 'Contact added');
    pick(id, k.id);
  }
  function verify(id, kid) {
    const d = D(id),
      k = K(kid);
    if (!writable(d) || blocked(k)) return;
    k.status = 'Verified';
    k.verified = today;
    saveAction(
      d,
      (demo ? 'Email check simulated for ' : 'Verification recorded for ') + k.name,
      demo ? 'Sample email marked verified' : 'Email marked verified',
    );
    pick(id, kid);
  }
  function edit(id, kid = '', brand = '') {
    const d = D(id),
      k = (kid && K(kid)) || {
        type: 'Brand',
        source: 'Sales team',
        status: 'Unverified',
        responsibility: 'Brief owner',
      };
    if (brand ? !canSell() || !B(brand) || (kid && k.brand !== brand) : !writable(d)) return;
    const input = (key, label, required = true) => (
      <label className={'field'}>
        {label}
        <input
          name={key}
          type={key === 'email' ? 'email' : 'text'}
          maxLength={'110'}
          {...flags(required ? 'required' : '')}
          defaultValue={esc(k[key] || '')}
        />
      </label>
    );
    modal(
      kid ? 'Edit contact' : 'Add contact',
      <form
        className={'stack'}
        onSubmit={(event) => {
          Out.saveContact(event, id, kid, brand);
        }}
      >
        {'\n      '}
        <div className={'out-pair'}>
          {input('name', 'Full name')}
          {input('role', 'Job title')}
        </div>
        {'\n      '}
        <div className={'out-pair'}>
          <label className={'field'}>
            {'Team'}
            <Select name={'type'}>{options(['Brand', 'Agency'], k.type)}</Select>
          </label>
          {input('company', 'Company (optional)', false)}
        </div>
        {'\n      '}
        {input('email', 'Work email')}
        {'\n      '}
        <div className={'out-pair'}>
          <label className={'field'}>
            {'Role in deal'}
            <Select name={'responsibility'}>
              {options(
                ['Brief owner', 'Agency lead', 'Budget approver', 'Media buyer', 'Campaign manager', 'Other'],
                role(k),
              )}
            </Select>
          </label>
          {'\n      '}
          <label className={'field'}>
            {'Intro via'}
            <Select name={'intro'}>
              <option value={''}>{'No introduction'}</option>
              {options(owners, k.intro)}
            </Select>
          </label>
        </div>
        {'\n      '}
        <div className={'out-pair'}>
          {input('source', 'Source')}
          <label className={'field'}>
            {'Email status'}
            <Select name={'status'}>
              {options(
                status(k) === 'Opted out'
                  ? ['Opted out']
                  : ['Unverified', 'Verified', 'Bounced', 'Opted out'],
                status(k),
              )}
            </Select>
          </label>
        </div>
        {'\n      '}
        <div className={'small muted'}>
          {demo
            ? 'Use sample addresses only. Opted-out contacts are suppressed for all opportunities.'
            : 'Only mark a work address verified after checking it. Opt-outs apply to all opportunities.'}
        </div>
        {'\n      '}
        <div id={'out-error'} className={'out-error'} role={'alert'}></div>
        <div className={'actions'}>
          <button className={'btn primary'}>{'Save contact'}</button>
        </div>
      </form>,
      590,
    );
  }
  function saveContact(event, id, kid, brand = '') {
    event.preventDefault();
    const d = D(id),
      k = kid
        ? K(kid)
        : {
            id: uid(),
            brand: brand || d.brand,
          },
      data = Object.fromEntries(new FormData(event.target));
    if (brand ? !canSell() || !B(brand) || k.brand !== brand : !writable(d)) return;
    Object.keys(data).forEach((key) => (data[key] = data[key].trim()));
    data.email = data.email.toLowerCase();
    if (!data.name || !data.source || !data.role)
      return ($('error').textContent = 'Enter a name, job title and source.');
    const duplicate = S.contacts.find((x) => x.id !== kid && x.email.toLowerCase() === data.email);
    if (duplicate)
      return ($('error').textContent =
        'This email belongs to ' +
        duplicate.name +
        ' at ' +
        B(duplicate.brand).name +
        '. Contact already on file.');
    if (kid && k.status === 'Opted out' && k.email !== data.email)
      return ($('error').textContent = 'This address is suppressed. Keep the original email on this record.');
    if (
      kid &&
      k.status === 'Bounced' &&
      k.email === data.email &&
      data.status !== 'Bounced' &&
      data.status !== 'Opted out'
    )
      return ($('error').textContent = 'Correct the bounced email before changing its status.');
    data.verified =
      data.status === 'Verified'
        ? k.status === 'Verified' && k.email === data.email
          ? k.verified
          : today
        : '';
    if (k.intro !== data.intro) delete k.context;
    Object.assign(k, data);
    if (k.status === 'Opted out') S.drafts = drafts().filter((x) => x.contact !== kid);
    if (!kid) S.contacts.push(k);
    if (brand) {
      closeModal();
      refresh();
      return toast('Contact saved');
    }
    if ((!d.contact || blocked(K(d.contact))) && ok(k)) d.contact = k.id;
    saveAction(d, (kid ? 'Updated ' : 'Added ') + k.name + ' · ' + k.status, 'Contact saved');
    pick(id, k.id);
  }

  // A draft belongs to a contact and an opportunity, never to an entire brand.
  const roster = (d) => d.creators.map((id) => C(id)).filter(Boolean);
  function initialDraft(d, k) {
    const b = B(d.brand),
      list = roster(d),
      previous = last(messages(d, k)),
      signoff = '\n\nBest,\n' + d.owner + '\nOpraah';
    let subject, body;
    if (previous) {
      subject = 'Re: ' + previous.subject.replace(/^Re:\s*/i, '');
      body =
        'Hi ' +
        first(k) +
        ',\n\n' +
        (previous.incoming
          ? 'Thanks for getting back to me. Could we align on the campaign objective, deliverables and target dates on a quick call?'
          : 'Just following up on ' +
            d.title +
            '. Would it help if I shared more detail on the creators or a proposed timeline?') +
        signoff;
    } else {
      const intro =
        b.id === 'boat' && /headphone|earbud|audio/i.test(d.title)
          ? 'How would boAt headphones hold up on a noisy metro ride?'
          : 'I’m reaching out from Opraah with an idea for ' + b.name + ' around ' + d.title + '.';
      const ideas = list.map(
        (c) =>
          c.name +
          ' (' +
          [c.platform, c.language].filter(Boolean).join(', ') +
          ') — ' +
          (b.id === 'boat' && c.id === 'c0'
            ? 'A metro commute test of noise cancellation'
            : b.id === 'boat' && c.id === 'c1'
              ? 'A side-by-side mic comparison in a busy café'
              : pitchIdea(d.brand, c)
          ).replace(/\.$/, '') +
          '.',
      );
      subject =
        (list.length
          ? list.length + ' creator idea' + (list.length === 1 ? '' : 's')
          : 'Creator partnerships') +
        ' for ' +
        b.name +
        ' · ' +
        d.title;
      body =
        'Hi ' +
        first(k) +
        ',\n\n' +
        intro +
        (list.length
          ? ' Here’s who we’d suggest.\n\n' + ideas.join('\n\n')
          : ' Could you tell me a little about the audience and format you’re considering?') +
        '\n\nWould you be open to a short call this week?' +
        signoff;
    }
    return {
      deal: d.id,
      contact: k.id,
      subject,
      body,
      attach: !!list.length && !previous,
      date: today,
      roster: [...d.creators],
      email: k.email,
    };
  }
  function writeDraft(id, kid) {
    const d = D(id),
      k = K(kid);
    if (!writable(d) || !$('subject')) return;
    const changed = {
      deal: id,
      contact: kid,
      subject: $('subject').value,
      body: $('body').value,
      attach: !!$('attach')?.checked,
      date: today,
      roster: [...d.creators],
      email: k.email,
    };
    S.drafts = [...drafts().filter((x) => x.deal !== id || x.contact !== kid), changed];
    save();
    if ($('saved')) $('saved').textContent = 'Draft saved';
    if ($('profiles')) $('profiles').hidden = !changed.attach;
    if ($('mailrows')) refresh();
    return changed;
  }
  function drop(id, kid) {
    S.drafts = drafts().filter((x) => x.deal !== id || x.contact !== kid);
  }
  function removeDraft(id, kid) {
    if (!writable(D(id))) return;
    drop(id, kid);
    closeModal();
    refresh();
    toast('Draft discarded');
  }
  function saveClose(id, kid) {
    writeDraft(id, kid);
    closeModal();
    refresh();
    toast('Draft saved in Inbox');
  }
  function clientProfiles(d, ids) {
    return (
      <details className={'out-file'}>
        <summary>
          {ic('file-text', 17)}
          <span className={'out-grow'}>
            {esc(B(d.brand).name)}
            {' · Creator profiles ('}
            {ids.length}
            {')'}
          </span>
          <span className={'small bold'}>{'Preview'}</span>
          {ic('chevron-down', 15)}
        </summary>
        {'\n      '}
        <div className={'out-profile-list'}>
          {'\n        '}
          <div className={'between'}>
            <h3>
              {'Opraah'}
              <span className={'out-orange'}>{'.'}</span>
            </h3>
            <span className={'small muted'}>
              {'Prepared for '}
              {esc(B(d.brand).name)}
            </span>
          </div>
          {'\n        '}
          {elements(
            ids
              .map((id) => C(id))
              .filter(Boolean)
              .map((c) => (
                <div className={'row out-rule'}>
                  {face(c.face, 48)}
                  <div>
                    <b>{esc(c.name)}</b>
                    {'\n          '}
                    <p className={'small'}>
                      {esc([c.niche, c.language, c.platform].filter(Boolean).join(' · '))}
                    </p>
                    {'\n          '}
                    {demo && (
                      <p className="small muted">
                        {c.followers} followers · {c.views} avg. views · {c.engagement} engagement
                      </p>
                    )}
                  </div>
                </div>
              )),
          )}
          {'\n        '}
          <p className={'small muted'}>{'Creator availability is subject to confirmation.'}</p>
          {'\n      '}
        </div>
      </details>
    );
  }
  function internal(d, k) {
    const b = B(d.brand),
      history = messages(d, k);
    return (
      <aside className={'out-internal stack'}>
        {'\n      '}
        <div className={'row'}>
          {ic('lock-keyhole', 20)}
          <div>
            <h3>{'Internal notes'}</h3>
            <p className={'small muted'}>{demo ? 'Only visible to your team' : 'Saved in this browser'}</p>
          </div>
        </div>
        {'\n      '}
        <div>
          <div className={'between'}>
            <b>{'Shortlisted creators'}</b>
            <button
              className={'link'}
              onClick={(event) => {
                Out.rosterEdit(d.id, k.id);
              }}
            >
              {'Edit'}
            </button>
          </div>
          {'\n        '}
          {elements(
            roster(d).map((c) => (
              <div className={'row out-creator'}>
                {face(c.face, 45)}
                <div>
                  <b>{esc(c.name)}</b>
                  <p className={'small'}>{[c.language, c.niche, c.platform].filter(Boolean).join(' · ')}</p>
                </div>
              </div>
            )),
          ) || <p className={'muted out-sub'}>{'Select creators to include their profiles.'}</p>}
        </div>
        {'\n      '}
        <div>
          <b>{'Recent brand activity'}</b>
          <div className={'out-images'}>
            {!demo
              ? b.posts.slice(0, 2).map((post) => <PostPreviewThumbnail key={post.url} post={post} />)
              : elements(
                  (b.id === 'boat' ? [1, 2] : b.photos.slice(0, 2)).map((p) => (
                    <img src={asset('post' + p + '.webp')} alt={'Sample ' + esc(b.name) + ' collaboration'} />
                  )),
                )}
          </div>
          {'\n      '}
          <p className={'out-sub'}>
            {demo
              ? b.posts + ' observed posts from ' + b.count + ' creators in 30 days'
              : b.posts.filter((post) => post.ago < defaultDays).length + ' observed posts · ' + periodLabel(defaultDays)}
          </p>
        </div>
        {'\n      '}
        <div className={'out-rule stack'}>
          {'\n        '}
          {collision(d, k) || (
            <p className={'row small'}>
              {ic('circle-check', 16)}
              {' No other open deal with '}
              {esc(first(k))}
            </p>
          )}
          {'\n        '}
          <p className={'row small'}>
            {ic('badge-check', 16)}{' '}
            {k.verified ? 'Contact checked ' + dateLabel(k.verified) : 'Verified contact'}
          </p>
          {'\n        '}
          {history.length ? (
            <details>
              <summary className={'small bold'}>
                {'Last '}
                {last(history).incoming ? 'reply' : 'email'}
                {' · '}
                {dateLabel(last(history).date)}
              </summary>
              <p className={'out-body small'}>{esc(last(history).body)}</p>
            </details>
          ) : (
            ''
          )}
          {'\n      '}
        </div>
        {'\n    '}
      </aside>
    );
  }
  function rosterEdit(id, kid) {
    writeDraft(id, kid);
    editRoster(id);
  }
  function compose(id, kid = '', reset = false) {
    const d = D(id);
    if (!writable(d)) return toast('Outreach is available to Sales and VP on open deals.');
    const k = contacts(d).find((p) => p.id === (kid || d.contact)) || contacts(d).find(ok) || contacts(d)[0];
    if (!k) return findContacts(id);
    if (!ok(k)) return profileContact(id, k.id);
    const x = (!reset && draft(d, k)) || initialDraft(d, k);
    const stale = x.roster?.join(',') !== d.creators.join(',') || x.email !== k.email;
    modal(
      messages(d, k).length ? 'Write email' : 'Draft pitch',
      <div className={'out-compose'}>
        {'\n      '}
        <section>
          {'\n        '}
          <div className={'between wrap out-mailtop'}>
            <span className={'row'}>
              {logo(d.brand, 28)}
              <b>
                {esc(B(d.brand).name)}
                {' · '}
                {esc(d.title)}
              </b>
            </span>
            <span className={'row muted small'}>
              {ic('cloud-check', 16)}
              <span id={'out-saved'}>
                {draft(d, k) ? 'Draft saved' : demo ? 'Local demo' : 'Local draft'}
              </span>
            </span>
          </div>
          {'\n        '}
          <div className={'out-line'}>
            <span>{'From'}</span>
            <b>
              {esc(d.owner)}
              {' · Opraah'}
            </b>
          </div>
          {'\n        '}
          <label className={'out-line'}>
            <span>{'To'}</span>
            <Select
              aria-label={'Recipient'}
              onChange={(event) => {
                Out.writeDraft(id, k.id);
                compose(id, event.currentTarget.value);
              }}
            >
              {'\n        '}
              {elements(
                contacts(d).map((p) => (
                  <option value={p.id} {...flags(selected(p.id, k.id))} {...flags(!ok(p) ? 'disabled' : '')}>
                    {esc(p.name)}
                    {' <'}
                    {esc(p.email)}
                    {'> '}
                    {!ok(p) ? ' · ' + esc(status(p)) : ''}
                  </option>
                )),
              )}
            </Select>
          </label>
          {'\n        '}
          {collision(d, k)}
          <label className={'out-line'}>
            <span>{'Subject'}</span>
            <input
              maxLength={'220'}
              id={'out-subject'}
              defaultValue={esc(x.subject)}
              onInput={(event) => {
                Out.writeDraft(id, k.id);
              }}
            />
          </label>
          {'\n        '}
          {stale ? (
            <div className={'out-callout out-caution'}>
              {'The contact or shortlist has changed. Check your draft or '}
              <button
                className={'link'}
                onClick={(event) => {
                  compose(id, k.id, true);
                }}
              >
                {'regenerate it'}
              </button>
              {'.'}
            </div>
          ) : (
            ''
          )}
          {'\n        '}
          <textarea
            id={'out-body'}
            aria-label={'Email body'}
            rows={'13'}
            className={'out-editor'}
            onInput={(event) => {
              Out.writeDraft(id, k.id);
            }}
            defaultValue={esc(x.body)}
          />
          {'\n        '}
          {d.creators.length ? (
            <>
              <label className={'out-check'}>
                <input
                  id={'out-attach'}
                  type={'checkbox'}
                  {...flags(x.attach ? 'checked' : '')}
                  onChange={(event) => {
                    Out.writeDraft(id, k.id);
                  }}
                />
                {'Attach creator profiles'}
              </label>
              <div id={'out-profiles'} {...flags(x.attach ? '' : 'hidden')}>
                {clientProfiles(d, d.creators)}
              </div>
            </>
          ) : (
            ''
          )}
          {'\n        '}
          <div id={'out-error'} className={'out-error'} role={'alert'}></div>
          {'\n        '}
          <div className={'between wrap out-buttons'}>
            <button
              className={'btn ghost danger'}
              onClick={(event) => {
                Out.removeDraft(id, k.id);
              }}
              aria-label={'Discard draft'}
              title={'Discard draft'}
            >
              {ic('trash-2', 16)}
            </button>
            <div className={'row wrap'}>
              <button
                className={'btn'}
                onClick={(event) => {
                  Out.saveClose(id, k.id);
                }}
              >
                {'Save draft'}
              </button>
              <button
                className={'btn primary'}
                onClick={(event) => {
                  Out.review(id, k.id);
                }}
              >
                {demo ? 'Review & send ' : 'Review email '}
                {ic('arrow-right', 16)}
              </button>
            </div>
          </div>
          {'\n      '}
        </section>
        {internal(d, k)}
        {'\n    '}
      </div>,
      1020,
    );
  }
  function review(id, kid) {
    const d = D(id),
      k = K(kid),
      x = writeDraft(id, kid);
    if (!x || !ok(k)) return;
    if (!x.subject.trim() || !x.body.trim())
      return ($('error').textContent = 'Enter a subject and message before reviewing.');
    const restricted = d.creators.filter((cid) => conflict(d.brand, cid));
    if (restricted.length)
      return ($('error').textContent =
        'Update the shortlist first. ' +
        restricted.map((cid) => C(cid).name + ' · ' + conflict(d.brand, cid)).join(' · '));
    const hasConflict = active(d, k).length > 0;
    modal(
      'Review email',
      <div className={'stack'}>
        <div className={'out-callout'}>
          {ic('flask-conical', 17)}
          <div>
            {demo
              ? 'Demo only. This records the email in your pipeline without sending it externally.'
              : 'Log this email only after sending it from your mailbox.'}
          </div>
        </div>
        {'\n      '}
        {collision(d, k)}
        {hasConflict ? (
          <label className={'out-check'}>
            <input type={'checkbox'} id={'out-ack'} />
            {'I’ve checked with the other deal owner.'}
          </label>
        ) : (
          ''
        )}
        {'\n      '}
        <div className={'panel stack'}>
          <div className={'between wrap'}>
            <b>
              {esc(d.owner)}
              {' · Opraah'}
            </b>
            <span className={'small muted'}>
              {'To '}
              {esc(k.name)}
              {' <'}
              {esc(k.email)}
              {'>'}
            </span>
          </div>
          {'\n      '}
          <div className={'out-rule'}>
            <h3>{esc(x.subject)}</h3>
            <div className={'out-body'}>{esc(x.body)}</div>
          </div>
          {x.attach ? clientProfiles(d, d.creators) : ''}
        </div>
        {'\n      '}
        <div id={'out-error'} role={'alert'} className={'out-error'}></div>
        <div className={'between wrap'}>
          <button
            className={'btn'}
            onClick={(event) => {
              compose(id, kid);
            }}
          >
            {ic('arrow-left', 16)}
            {' Edit draft'}
          </button>
          <button
            className={'btn primary'}
            onClick={(event) => {
              Out.send(id, kid);
            }}
          >
            {ic('send', 16)}
            {demo ? ' Simulate send' : ' Log sent email'}
          </button>
        </div>
      </div>,
      690,
    );
  }
  function send(id, kid) {
    const d = D(id),
      k = K(kid),
      x = draft(d, k);
    if (!writable(d) || !ok(k) || !x || d.creators.some((cid) => conflict(d.brand, cid))) return;
    if (active(d, k).length && !$('ack')?.checked)
      return ($('error').textContent = 'Confirm you checked the other opportunity before proceeding.');
    if (consumeFail('send'))
      return ($('error').textContent =
        'Simulated delivery failure. Your draft was saved and the stage is unchanged. Try Simulate send again.');
    S.messages.push({
      ...x,
      id: uid(),
      from: d.owner,
      date: today,
      incoming: false,
      profiles: x.attach ? [...d.creators] : [],
    });
    drop(id, kid);
    d.contact = kid;
    if (d.stage === 'Qualified') d.stage = 'Contacted';
    if (!d.meeting || d.meeting.date < today) {
      d.next = 'Follow up with ' + k.name;
      d.due = plus(3);
    }
    saveAction(
      d,
      (demo ? 'Demo email to ' : 'Email to ') + k.name + ' · ' + x.subject,
      demo ? 'Email recorded in demo' : 'Email logged',
    );
    thread(id, kid);
  }

  // Inbox groups messages by opportunity and contact, preserving separate agency conversations.
  let box = 'All',
    query = '';
  function groups() {
    const result = new Map();
    for (const x of [...S.messages, ...drafts()]) {
      const d = D(x.deal),
        k = K(x.contact);
      if (!d || !k) continue;
      const key = d.id + '|' + k.id;
      const history = messages(d, k);
      const latest = last(history);
      const item = open(d) ? draft(d, k) : null;
      if (!item && !latest) continue;
      result.set(key, {
        d,
        k,
        latest,
        item,
        unread: history.some((v) => v.unread),
        waiting: latest && !latest.incoming && open(d) && ok(k),
        index: S.messages.lastIndexOf(latest),
        date: item?.date || latest?.date || today,
      });
    }
    return [...result.values()].sort((a, b) => b.date.localeCompare(a.date) || b.index - a.index);
  }
  function rows() {
    const visible = groups()
      .filter(
        (x) =>
          box === 'All' ||
          (box === 'Unread' && x.unread) ||
          (box === 'Drafts' && x.item) ||
          (box === 'Awaiting reply' && x.waiting),
      )
      .filter(({ d, k, item, latest }) =>
        [B(d.brand).name, d.title, d.owner, k.name, k.email, item?.subject, latest?.subject, latest?.body]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase().trim()),
      );
    return (
      elements(
        visible.map(({ d, k, item, latest, unread, date }) => {
          const showDraft = item && (box === 'Drafts' || !latest || (box === 'All' && !unread));
          const m = showDraft ? item : latest;
          return (
            <button
              className={'out-mailrow ' + (unread ? 'out-unread' : '') + ''}
              onClick={(event) => {
                (showDraft && writable(d) ? compose : thread)(d.id, k.id);
              }}
            >
              {'\n        '}
              {avatar(k, 46)}
              {'\n        '}
              <span className={'out-mailname'}>
                <b>{esc(k.name)}</b>
                <span className={'small muted'}>
                  {esc(B(d.brand).name)}
                  {' · '}
                  {esc(d.title)} · {d.owner}
                  {open(d) && d.due && (' · ' + (d.due < today ? 'Overdue ' : 'Due ') + dateLabel(d.due))}
                </span>
              </span>
              {'\n        '}
              <span className={'out-subject'}>
                <b>
                  {showDraft ? <span className={'out-draft'}>{'Draft · '}</span> : ''}
                  {esc(m.subject || '(No subject)')}
                </b>
                <span className={'muted'}>
                  {!showDraft && !m.incoming ? 'You · ' : ''}
                  {esc(m.body || 'Empty message')}
                </span>
              </span>
              {'\n        '}
              <span className={'tag ' + (unread ? 'good' : showDraft ? 'warn' : '') + ''}>
                {showDraft
                  ? 'Draft'
                  : m.incoming
                    ? open(d) ? 'Needs our reply' : d.stage
                      : open(d)
                        ? ok(k)
                          ? 'Waiting on brand'
                          : esc(status(k))
                        : esc(d.stage)}
              </span>
              {'\n        '}
              <span className={'small muted'}>{dateLabel(m.date || date)}</span>
            </button>
          );
        }),
      ) || (
        <div className={'empty'}>
          <h3>{query ? 'No matches' : 'No conversations here'}</h3>
          <p className={'muted out-sub'}>
            {query
              ? 'Try a different name or subject.'
              : S.deals.length ? 'Emails and drafts from your pipeline will appear here.' : 'Create an opportunity and add a contact before logging an email.'}
          </p>
        </div>
      )
    );
  }
  function inboxPage() {
    if (!canSell())
      return (
        <>
          <div className={'pagehead'}>
            <h1>{'Inbox'}</h1>
          </div>
          <div className={'panel empty'}>{'Customer conversations are available to Sales and VP.'}</div>
        </>
      );
    const all = groups(),
      counts = {
        All: all.length,
        Unread: all.filter((v) => v.unread).length,
        'Awaiting reply': all.filter((v) => v.waiting).length,
        Drafts: all.filter((v) => v.item).length,
      };
    return (
      <>
        <div className={'pagehead'}>
          <div>
            <h1>{'Inbox'}</h1>
            <p className={'muted out-sub'}>{!demo && !all.length ? 'No records in this browser' : 'Brand and agency conversations across your pipeline'}</p>
          </div>
          <button
            className={'btn primary'}
            onClick={(event) => {
              if (S.deals.length) Out.startMail();
              else newDeal();
            }}
          >
            {ic('square-pen', 17)}
            {S.deals.length ? ' Log email manually' : ' Create first opportunity'}
          </button>
        </div>
        {'\n      '}
        <div className={'out-mailtools between wrap'}>
          {'\n        '}
          <nav className={'tabs'} aria-label={'Filter conversations'}>
            {elements(
              Object.keys(counts).map((v) => (
                <button
                  className={v === box ? 'active' : ''}
                  onClick={(event) => {
                    Out.switchBox(v);
                  }}
                >
                  {v} <span className={'small muted'}>{counts[v]}</span>
                </button>
              )),
            )}
          </nav>
          {'\n        '}
          <label className={'out-search'}>
            {ic('search', 17)}
            <input
              aria-label={'Search inbox'}
              type={'search'}
              placeholder={'Search conversations'}
              defaultValue={esc(query)}
              onInput={(event) => {
                Out.search(event.currentTarget.value);
              }}
            />
          </label>
          {'\n      '}
        </div>
        {'\n      '}
        <div id={'out-mailrows'} className={'out-mailrows'}>
          {rows()}
        </div>
        {'\n      '}
        <div className={'row muted small out-foot'}>
          {ic('flask-conical', 15)}
          {demo
            ? ' Simulated email · No external mailbox connected'
            : ' Local inbox · Log email activity manually'}
        </div>
      </>
    );
  }
  function switchBox(v) {
    box = v;
    refresh();
  }
  function search(v) {
    query = v;
    refresh();
  }
  function startMail() {
    if (!canSell()) return;
    const current = S.deals.filter(open);
    modal(
      'Choose an opportunity',
      <div className={'stack'}>
        <p className={'muted'}>{'Keep the email, shortlist and next steps together.'}</p>
        <div>
          {elements(
            current.map((d) => (
              <button
                className={'out-choose'}
                onClick={(event) => {
                  compose(d.id);
                }}
              >
                {logo(d.brand, 38)}
                <span className={'out-grow'}>
                  <b>
                    {esc(B(d.brand).name)}
                    {' · '}
                    {esc(d.title)}
                  </b>
                  <span className={'small muted'}>
                    {esc(K(d.contact)?.name || 'Find a contact')}
                    {' · '}
                    {esc(d.owner)}
                  </span>
                </span>
                {ic('chevron-right', 16)}
              </button>
            )),
          ) || <p>{'No open deals yet.'}</p>}
        </div>
        <button
          className={'btn'}
          onClick={(event) => {
            newDeal();
          }}
        >
          {ic('plus', 16)}
          {' New opportunity'}
        </button>
      </div>,
    );
  }
  function thread(id, kid = '') {
    const d = D(id);
    if (!canSell()) return toast('Conversations are available to Sales and VP.');
    const k = K(kid || last(messages(d))?.contact || d.contact) || contacts(d)[0];
    if (!k) return open(d) ? findContacts(id) : toast('No conversation recorded');
    const history = messages(d, k),
      previous = last(history),
      x = draft(d, k);
    if (history.some((m) => m.unread)) {
      history.forEach((m) => (m.unread = false));
      refresh();
    }
    const others = contacts(d).filter((p) => messages(d, p).length || p.id === k.id || draft(d, p));
    drawer(
      'Conversation',
      <div className={'stack'}>
        {'\n      '}
        <div className={'between wrap'}>
          <div className={'row'}>
            {logo(d.brand, 40)}
            <div>
              <h3>
                {esc(B(d.brand).name)}
                {' · '}
                {esc(d.title)}
              </h3>
              <p className={'small muted'}>
                {esc(d.stage)}
                {' · Owner '}
                {esc(d.owner)}
              </p>
            </div>
          </div>
          <button
            className={'btn sm'}
            onClick={(event) => {
              closeModal();
              openDeal(id);
            }}
          >
            {'View deal '}
            {ic('arrow-up-right', 16)}
          </button>
        </div>
        {'\n      '}
        {others.length > 1 ? (
          <Select
            aria-label={'Conversation contact'}
            onChange={(event) => {
              thread(id, event.currentTarget.value);
            }}
          >
            {elements(
              others.map((p) => (
                <option value={p.id} {...flags(selected(p.id, k.id))}>
                  {esc(p.name)}
                  {' · '}
                  {esc(p.email)}
                </option>
              )),
            )}
          </Select>
        ) : (
          <div className={'between wrap'}>
            {picker(d, k)}
            {tag(k)}
          </div>
        )}
        {'\n      '}
        {writable(d) ? (
          <div className={'row wrap'}>
            <button
              className={'btn primary'}
              {...flags(!ok(k) ? 'disabled' : '')}
              onClick={(event) => {
                compose(id, k.id);
              }}
            >
              {ic(previous ? 'reply' : 'mail', 16)}{' '}
              {x ? 'Resume draft' : previous ? (previous.incoming ? 'Reply' : 'Follow up') : 'Draft email'}
            </button>
            {'\n        '}
            <button
              className={'btn'}
              onClick={(event) => {
                planMeeting(id, k.id);
              }}
            >
              {ic('calendar-days', 16)} {d.meeting ? 'Edit meeting' : 'Meeting'}
            </button>
            <button
              className={'btn'}
              onClick={(event) => {
                followUp(id, k.id);
              }}
            >
              {ic('bell', 16)}
              {' Reminder'}
            </button>
          </div>
        ) : (
          ''
        )}
        {'\n      '}
        {!ok(k) ? (
          <div className={'out-callout out-caution'}>
            {reason(k)}{' '}
            <button
              className={'link'}
              onClick={(event) => {
                profileContact(id, k.id);
              }}
            >
              {'Contact details'}
            </button>
          </div>
        ) : (
          ''
        )}
        {'\n      '}
        {d.next && open(d) ? (
          <div className={'out-callout'}>
            {ic('clock-3', 16)}
            <div>
              {esc(d.next)}
              {d.due ? ' · ' + dateLabel(d.due) : ''}
            </div>
          </div>
        ) : (
          ''
        )}
        {'\n      '}
        {previous && writable(d) && ok(k) ? (
          <div className={'between wrap'}>
            <span className={'row small muted'}>
              {ic('flask-conical', 16)}
              {demo ? ' Demo mailbox' : ' Local inbox'}
            </span>
            <button
              className={'btn sm'}
              onClick={(event) => {
                Out.inbound(id, k.id);
              }}
            >
              {demo ? 'Simulate reply ' : 'Log reply '}
              {ic('mail-plus', 16)}
            </button>
          </div>
        ) : (
          ''
        )}
        {'\n      '}
        {elements(
          history
            .slice()
            .reverse()
            .map((m, i) => (
              <details className={'out-message'} {...flags(i === 0 ? 'open' : '')}>
                <summary>
                  <span className={'row'}>
                    {m.incoming ? avatar(k, 34) : <span className={'out-sender'}>{ic('send', 16)}</span>}
                    <span className={'out-grow'}>
                      <b>{esc(m.incoming ? k.name : m.from || d.owner)}</b>
                      <span className={'small muted'}>
                        {'To '}
                        {esc(m.incoming ? 'Opraah' : m.email || k.email)}
                      </span>
                    </span>
                    <span className={'small muted'}>{dateLabel(m.date)}</span>
                    {ic('chevron-down', 16)}
                  </span>
                  <strong>{esc(m.subject)}</strong>
                </summary>
                {'\n      '}
                <p className={'out-body'}>{esc(m.body)}</p>
                {m.profiles?.length ? clientProfiles(d, m.profiles) : ''}
              </details>
            )),
        ) || <div className={'empty'}>{'No email sent yet.'}</div>}
        {'\n    '}
      </div>,
      640,
    );
  }
  const responses = [
    'Thanks for sharing these ideas. Could we set up a call this week to discuss creator availability and timelines?',
    'Please share a proposal for two short videos and one YouTube integration. We’re targeting a January launch. Can you include usage rights separately?',
    'Our calendar is full for this quarter. Please reach out again in March.',
    'Please remove me from your outreach list.',
  ];
  function inbound(id, kid) {
    const d = D(id),
      k = K(kid);
    if (!writable(d) || !ok(k)) return;
    modal(
      demo ? 'Simulate a reply' : 'Log a reply',
      <form
        className={'stack'}
        onSubmit={(event) => {
          Out.receive(event, id, kid);
        }}
      >
        {'\n      '}
        {picker(d, k)}
        {'\n      '}
        <label className={'field'}>
          {demo ? 'Sample response' : 'Response type'}
          <Select
            id={'out-scenario'}
            onChange={(event) => {
              Out.scenario(event.currentTarget.selectedIndex);
            }}
          >
            <option>{'Interested in a call'}</option>
            <option>{'Shares a brief'}</option>
            <option>{'Follow up later'}</option>
            <option>{'Opts out'}</option>
          </Select>
        </label>
        {'\n      '}
        <label className={'field'}>
          {'Incoming email'}
          <textarea rows={'6'} id={'out-reply'} required={true} defaultValue={demo ? responses[0] : ''} />
        </label>
        {'\n      '}
        <p className={'muted small'}>
          {demo
            ? 'This adds a fictional reply to the demo inbox.'
            : 'Paste the received message to record it in the local inbox.'}
        </p>
        {'\n      '}
        <div className={'between wrap'}>
          <button
            type={'button'}
            className={'btn'}
            onClick={(event) => {
              thread(id, kid);
            }}
          >
            {'Back'}
          </button>
          <button className={'btn primary'}>{demo ? 'Receive reply' : 'Save reply'}</button>
        </div>
      </form>,
    );
  }
  function scenario(i) {
    if (!demo) return;
    $('reply').value = responses[i];
    $('reply').readOnly = i === 3;
  }
  function receive(event, id, kid) {
    event.preventDefault();
    const d = D(id),
      k = K(kid),
      body = $('reply').value.trim(),
      i = $('scenario').selectedIndex;
    if (!writable(d) || !ok(k) || !body) return;
    const prior = last(messages(d, k));
    S.messages.push({
      id: uid(),
      deal: id,
      contact: kid,
      subject: 'Re: ' + prior.subject.replace(/^Re:\s*/i, ''),
      body,
      date: today,
      incoming: true,
      unread: true,
    });
    if (i === 3) {
      k.status = 'Opted out';
      k.verified = '';
      S.drafts = drafts().filter((x) => x.contact !== kid);
    } else if (d.stage === 'Contacted') d.stage = 'In discussion';
    d.next = [
      'Schedule a call with ' + first(k),
      'Review brief from ' + first(k),
      'Revisit ' + B(d.brand).name + (demo ? ' in March' : ' in 30 days'),
      'Review contact preferences',
    ][i];
    d.due = i === 2 ? (demo ? '2027-03-01' : plus(30)) : today;
    saveAction(
      d,
      (demo ? 'Demo reply from ' : 'Reply from ') + k.name + ' · ' + body,
      demo ? 'Sample reply received' : 'Reply recorded',
    );
    thread(id, kid);
  }
  function planMeeting(id, kid = '') {
    const d = D(id),
      m = d.meeting;
    if (!writable(d)) return;
    const k = m?.contact ?? (kid || d.contact);
    modal(
      m ? 'Edit meeting' : 'Schedule meeting',
      <form
        className={'stack'}
        onSubmit={(event) => {
          Out.recordMeeting(event, id);
        }}
      >
        {'\n      '}
        <label className={'field'}>
          {'Meeting title'}
          <input
            maxLength={'120'}
            name={'title'}
            defaultValue={esc(m?.title || B(d.brand).name + ' × Opraah · ' + d.title)}
            required={true}
          />
        </label>
        {'\n      '}
        <label className={'field'}>
          {'Contact'}
          <Select name={'contact'}>
            <option value={''}>{'Internal discussion'}</option>
            {elements(
              contacts(d)
                .filter((p) => !blocked(p))
                .map((p) => (
                  <option value={p.id} {...flags(selected(k, p.id))}>
                    {esc(p.name)}
                    {' · '}
                    {esc(p.role)}
                  </option>
                )),
            )}
          </Select>
        </label>
        {'\n      '}
        <div className={'out-pair'}>
          <label className={'field'}>
            {'Date'}
            <input
              type={'date'}
              name={'date'}
              min={today}
              required={true}
              defaultValue={m?.date || plus(1)}
            />
          </label>
          <label className={'field'}>
            {'Time (IST)'}
            <input type={'time'} name={'time'} required={true} defaultValue={m?.time || '11:00'} />
          </label>
        </div>
        {'\n      '}
        <label className={'field'}>
          {'Agenda'}
          <textarea
            rows={'3'}
            name={'notes'}
            maxLength={'1500'}
            defaultValue={esc(m?.notes || 'Discuss campaign objectives, creator fit and timelines.')}
          />
        </label>
        {'\n      '}
        <p className={'small muted'}>
          {'Saves to the deal and updates its next step. No calendar invitation will be sent.'}
        </p>
        {'\n      '}
        <div className={'between wrap'}>
          {m ? (
            <button
              type={'button'}
              className={'btn danger'}
              onClick={(event) => {
                Out.cancelMeeting(id);
              }}
            >
              {'Cancel meeting'}
            </button>
          ) : (
            <span></span>
          )}
          <button className={'btn primary'}>
            {ic('calendar-days', 16)}
            {' Save meeting'}
          </button>
        </div>
      </form>,
    );
  }
  function recordMeeting(event, id) {
    event.preventDefault();
    const d = D(id),
      m = Object.fromEntries(new FormData(event.target));
    if (!writable(d) || !m.title.trim()) return;
    const update = !!d.meeting;
    d.meeting = m;
    d.next = 'Meeting · ' + m.time + ' IST';
    d.due = m.date;
    saveAction(
      d,
      (update ? 'Meeting updated' : 'Meeting scheduled') +
        ' · ' +
        m.title +
        (m.contact ? ' with ' + K(m.contact).name : '') +
        ' · ' +
        dateLabel(m.date) +
        ' at ' +
        m.time +
        ' IST · ' +
        m.notes,
      'Meeting saved on deal',
    );
  }
  function cancelMeeting(id) {
    const d = D(id);
    if (!writable(d) || !d.meeting) return;
    const m = d.meeting;
    delete d.meeting;
    if (d.next === 'Meeting · ' + m.time + ' IST') {
      d.next = 'Reschedule meeting';
      d.due = today;
    }
    saveAction(d, 'Meeting cancelled · ' + m.title, 'Meeting cancelled');
  }
  function followUp(id, kid = '') {
    const d = D(id),
      k = K(kid || d.contact);
    if (!writable(d)) return;
    modal(
      'Set a follow-up',
      <form
        className={'stack'}
        onSubmit={(event) => {
          Out.recordReminder(event, id);
        }}
      >
        {'\n      '}
        <label className={'field'}>
          {'Next step'}
          <input
            name={'next'}
            maxLength={'160'}
            required={true}
            defaultValue={esc(
              k && !blocked(k) ? 'Follow up with ' + k.name : 'Review contacts for ' + B(d.brand).name,
            )}
          />
        </label>
        {'\n      '}
        <label className={'field'}>
          {'Due date'}
          <input name={'due'} type={'date'} min={today} required={true} defaultValue={plus(3)} />
        </label>
        {'\n      '}
        <p className={'small muted'}>
          {'Updates the next step for '}
          {esc(d.owner)}
          {' on this deal. No email is scheduled.'}
        </p>
        {'\n      '}
        <div className={'actions'}>
          <button className={'btn primary'}>
            {ic('bell', 16)}
            {' Save reminder'}
          </button>
        </div>
      </form>,
    );
  }
  function recordReminder(event, id) {
    event.preventDefault();
    const d = D(id),
      data = Object.fromEntries(new FormData(event.target));
    if (!writable(d) || !data.next.trim()) return;
    d.next = data.next;
    d.due = data.due;
    saveAction(d, 'Reminder · ' + d.next + ' · ' + dateLabel(d.due), 'Reminder added to deal');
  }
  return {
    contactsHTML,
    openContacts,
    compose,
    inboxPage,
    thread,
    planMeeting,
    followUp,
    findContacts,
    profileContact,
    Out: {
      pick,
      edit,
      primary,
      verify,
      add,
      intro,
      saveIntro,
      saveContact,
      filterPeople,
      saveClose,
      writeDraft,
      review,
      removeDraft,
      send,
      rosterEdit,
      search,
      switchBox,
      startMail,
      inbound,
      scenario,
      receive,
      recordMeeting,
      cancelMeeting,
      recordReminder,
    },
  };
})();
export {
  contactsHTML,
  openContacts,
  compose,
  inboxPage,
  thread,
  planMeeting,
  followUp,
  findContacts,
  profileContact,
  Out,
};
