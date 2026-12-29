import { useState } from 'react';
import { demo, today, C, stages, logDeal, save, S, B, K, owners, D, plus, conflict } from './data.js';
import { money, go, esc, refresh, canSell, dateLabel, logo, face, R, consumeFail, uid } from './core.jsx';
import { ic, elements, flags, closeModal, Select, modal, toast, drawer, SectionSlot } from './ui.jsx';
import { newDeal, editRoster, openCreator } from './roster.jsx';
import { compose, thread, planMeeting, contactsHTML, findContacts } from './outreach.jsx';
import { openBrand } from './discover.jsx';
const { pipelinePage, dealPage, openDeal, changeStage, pipe } = (() => {
  const closed = (d) => ['Won', 'Lost'].includes(d.stage);
  const overdue = (d) => !closed(d) && d.due && d.due < today;
  const moneyOrDash = (n) => (n == null || n === '' ? 'Unpriced' : money(Number(n)));
  const names = (d) => (d.creators || []).map(C).filter(Boolean);
  const job = (d) => d.next || (closed(d) ? d.stage : 'Add follow-up');
  const out = (d) => Object.entries(d.outcome || {});
  const conf = (d) => out(d).filter(([, a]) => a.status === 'Accepted');
  const handlers =
    (id, tab = 'overview') =>
    () =>
      openDeal(id, tab);
  const openDeal = (id, tab = 'overview') => go('deal', id, tab);
  const block = (text, icn = 'info') => (
    <div className={'p-note'}>
      {ic(icn, 17)}
      <span>{esc(text)}</span>
    </div>
  );
  const showOwner = (o = '') => (
    <span className={'p-owner'} title={esc(o)}>
      {esc(
        o
          .split(' ')
          .map((i) => i.charAt(0))
          .join('')
          .slice(0, 2),
      )}
    </span>
  );
  const opts = (a, cur) =>
    elements(
      a.map((s) => (
        <option value={esc(s)} {...flags(cur === s ? 'selected' : '')}>
          {esc(s)}
        </option>
      )),
    );
  const badge = (s) => <span className={'p-badge p-s' + stages.indexOf(s) + ''}>{esc(s)}</span>;
  const cta = (label, fn, kind = '', i = '') => (
    <button type={'button'} className={'btn ' + kind + ''} onClick={fn}>
      {i ? ic(i, 16) : ''}
      {esc(label)}
    </button>
  );
  const link = (label, fn) => (
    <button type={'button'} className={'link'} onClick={fn}>
      {esc(label)}
    </button>
  );
  const actions = (label) => (
    <div className={'actions'}>
      {cta('Cancel', (event) => {
        closeModal();
      })}
      <button className={'btn primary'} type={'submit'}>
        {esc(label)}
      </button>
    </div>
  );
  const input = (label, key, value = '', attrs = {}) => (
    <label className={'field'}>
      {label}
      <input name={key} defaultValue={esc(value ?? '')} {...attrs} />
    </label>
  );
  const textarea = (label, key, value = '', hint = '', required = true) => (
    <label className={'field'}>
      {label}
      <textarea
        name={key}
        rows={'3'}
        style={{
          height: '92px',
        }}
        maxLength={'1500'}
        placeholder={esc(hint)}
        {...flags(required ? 'required' : '')}
        defaultValue={esc(value || '')}
      />
    </label>
  );
  const choose = (label, key, list, cur) => (
    <label className={'field'}>
      {label}
      <Select name={key}>{opts(list, cur)}</Select>
    </label>
  );
  const form = (title, body, action, fn, w = 535) => {
    modal(
      title,
      <form id={'p-form'}>
        <div className={'stack'}>
          {body}
          <p id={'p-error'} role={'alert'} hidden={true}></p>
        </div>
        {action && actions(action)}
      </form>,
      w,
    );
    document.getElementById('p-form').onsubmit = (ev) => {
      ev.preventDefault();
      const data = Object.fromEntries(Array.from(new FormData(ev.target), ([k, v]) => [k, v.trim()]));
      const problem = (txt) => {
        const el = document.getElementById('p-error');
        el.hidden = false;
        el.textContent = txt;
        el.scrollIntoView({
          block: 'nearest',
        });
      };
      for (const el of ev.target.querySelectorAll('[required]'))
        if (!el.value.trim()) {
          problem('Complete the required fields before saving.');
          el.focus();
          return;
        }
      const err = fn(data);
      if (typeof err === 'string') problem(err);
    };
  };
  function update(d, entry, msg = entry) {
    logDeal(d, entry);
    save();
    closeModal();
    refresh();
    toast(msg);
  }
  const stageName = (s) =>
    s === 'Won'
      ? 'Confirm win'
      : s === 'Lost'
        ? 'Mark lost'
        : s === 'Nurturing'
          ? 'Move to nurturing'
          : `Move to ${s}`;
  const defaults = () => ({
    q: '',
    owner: 'All owners',
    scope: 'Active',
    due: false,
    task: '',
    view: 'Board',
    unpriced: false,
  });
  let filters = defaults();
  const group = () =>
    filters.scope === 'All stages'
      ? stages
      : filters.scope === 'Active'
        ? stages.slice(0, 6)
        : filters.scope === 'Closed'
          ? ['Won', 'Lost']
          : ['Nurturing'];
  function subset() {
    return S.deals.filter(
      (d) =>
        group().includes(d.stage) &&
        (filters.owner === 'All owners' || d.owner === filters.owner) &&
        (!filters.due || overdue(d)) &&
        (!filters.task || (filters.task === 'Due today' ? !closed(d) && d.due === today : !closed(d) && d.owner === owners[0])) &&
        [B(d.brand).name, d.title, K(d.contact)?.name, d.next, d.owner]
          .join(' ')
          .toLowerCase()
          .includes(filters.q.trim().toLowerCase()),
    );
  }
  function tools() {
    return (
      <div className={'p-toolbar between wrap'}>
        {'\n      '}
        <div className={'row wrap'}>
          {'\n        '}
          <label className={'p-search'}>
            {ic('search', 17)}
            <input
              aria-label={'Search opportunities'}
              placeholder={'Search opportunities'}
              defaultValue={esc(filters.q)}
              onInput={(event) => {
                pipe.search(event.currentTarget.value);
              }}
            />
          </label>
          {'\n        '}
          <Select
            aria-label={'Owner'}
            onChange={(event) => {
              pipe.set('owner', event.currentTarget.value);
            }}
          >
            {opts(['All owners', ...owners], filters.owner)}
          </Select>
          {'\n        '}
          <Select
            aria-label={'Pipeline status'}
            onChange={(event) => {
              pipe.set('scope', event.currentTarget.value);
            }}
          >
            {opts(['Active', 'Nurturing', 'Closed', 'All stages'], filters.scope)}
          </Select>
          {'\n        '}
          <Select aria-label="Task filter" onChange={event => pipe.set('task', event.target.value)}>
            <option value="" selected={!filters.task}>All tasks</option>
            {opts(['Due today', 'My tasks'], filters.task)}
          </Select>
          <label className={'row p-check'}>
            <input
              type={'checkbox'}
              {...flags(filters.due ? 'checked' : '')}
              onChange={(event) => {
                pipe.set('due', event.currentTarget.checked);
              }}
            />
            {'Overdue only'}
          </label>
          {'\n      '}
        </div>
        {'\n      '}
        <div className={'row'}>
          <div className={'p-view'}>
            {elements(
              ['Board', 'List'].map((v) => (
                <button
                  aria-pressed={filters.view === v}
                  onClick={(event) => {
                    pipe.set('view', v);
                  }}
                >
                  {ic(v === 'Board' ? 'columns-3' : 'list', 16)}
                  {v}
                </button>
              )),
            )}
          </div>
          {'\n      '}
          {filters.view === 'Board' && group().length > 1 ? (
            <div className={'row p-arrows'}>
              <button
                className={'btn sm'}
                aria-label={'Earlier stages'}
                onClick={(event) => {
                  pipe.pan(-1);
                }}
              >
                {ic('chevron-left', 16)}
              </button>
              <button
                className={'btn sm'}
                aria-label={'Later stages'}
                onClick={(event) => {
                  pipe.pan(1);
                }}
              >
                {ic('chevron-right', 16)}
              </button>
            </div>
          ) : (
            ''
          )}
        </div>
        {'\n    '}
      </div>
    );
  }
  function pipelinePage() {
    const pending = S.deals.filter(d => out(d).some(([, x]) => x.status === 'Pending'));
    return (
      <>
        <div className={'pagehead'}>
          <div>
            <h1>{'Sales pipeline'}</h1>
            <p className={'muted'} id={'p-total'}>
              {totals()}
            </p>
          </div>
          {canSell()
            ? cta(
                'New opportunity',
                (event) => {
                  newDeal();
                },
                'primary',
                'plus',
              )
            : ''}
        </div>
        {S.role === 'Talent' && <section className="panel stack">
          <h2>Pending creator decisions</h2>
          {pending.length ? pending.map(d => <button key={d.id} className="link" onClick={handlers(d.id)}>
            {B(d.brand).name} · {d.title} · {out(d).filter(([, x]) => x.status === 'Pending').map(([cid]) => C(cid).name).join(', ')}
          </button>) : <p>No pending decisions</p>}
        </section>}
        {S.role === 'VP' && <div className="row wrap">
          <button className="link" onClick={() => pipe.set('due', true)}>{S.deals.filter(overdue).length} overdue</button>
          <button className="link" onClick={() => {
            filters = { ...defaults(), view: 'List', unpriced: true };
            refresh();
          }}>{S.deals.filter(d => stages.slice(0, 6).includes(d.stage) && d.value == null).length} unpriced active deals</button>
        </div>}
        {tools()}
        <section id={'p-results'}>{results()}</section>
      </>
    );
  }
  function totals() {
    const a = subset();
    const priced = a.filter(d => d.value != null && d.value !== '');
    const total = priced.reduce((sum, d) => sum + Number(d.value), 0);
    const missing = a.length - priced.length;
    return <>
      {a.length} opportunities · {money(total)} across {priced.length} priced deals ·{' '}
      <button className="link" aria-pressed={filters.unpriced} onClick={() => {
        filters.unpriced = !filters.unpriced;
        filters.view = 'List';
        refresh();
      }}>{filters.unpriced ? 'Show all filtered deals' : missing + ' unpriced deals'}</button>
    </>;
  }
  function taskText(d) {
    return closed(d) ? (
      <span className={'p-trunc'}>
        {d.stage === 'Won' ? money(d.recognized || 0) + ' accepted' : esc(d.reason || 'Lost')}
      </span>
    ) : (
      <span className={'p-trunc ' + (overdue(d) ? 'p-late' : d.due === today ? 'p-today' : '') + ''}>
        {overdue(d) && 'Overdue · '}{esc(job(d))}
        {d.due ? ' · ' + dateLabel(d.due) : ''}
      </span>
    );
  }
  function dots(d) {
    return (
      <button
        className={'p-dots'}
        aria-label={'Actions for ' + esc(d.title) + ''}
        onClick={(event) => {
          event.stopPropagation();
          pipe.menu(d.id);
        }}
      >
        {ic('ellipsis', 17)}
      </button>
    );
  }
  function card(d) {
    const c = K(d.contact);
    return (
      <article
        className={'p-card'}
        tabIndex={'0'}
        role={'group'}
        aria-label={esc(B(d.brand).name + ' ' + d.title)}
        onClick={handlers(d.id)}
        onKeyDown={(event) => {
          if (event.target === event.currentTarget && event.key === 'Enter') {
            event.preventDefault();
            event.currentTarget.click();
          }
        }}
        {...(canSell() && !closed(d)
          ? {
              draggable: true,
              onDragStart: (event) => pipe.drag(event, d.id),
              onDragEnd: () => pipe.dragEnd(),
            }
          : {})}
      >
        {'\n      '}
        <div className={'between'}>
          <div className={'row'}>
            {logo(d.brand, 34)}
            <strong>{esc(B(d.brand).name)}</strong>
          </div>
          {dots(d)}
        </div>
        {'\n      '}
        <div className={'p-title'}>{esc(d.title)}</div>
        <p className="smallish muted">{d.owner} · {moneyOrDash(d.value)}</p>
        {'\n      '}
        <div className={'row p-contact'}>
          {ic('user-round', 15)}
          {esc(c?.name || 'Find a contact')}
        </div>
        {'\n      '}
        <div className={'between'}>
          <span className={'row ' + (overdue(d) ? 'p-late' : '') + ''}>
            {ic(closed(d) ? 'flag' : 'calendar-days', 15)}
            {taskText(d)}
          </span>
          {showOwner(d.owner)}
        </div>
        {'\n    '}
      </article>
    );
  }
  function results() {
    const a = subset().filter(d => !filters.unpriced || d.value == null || d.value === '');
    if (!a.length)
      return (
        <div className={'empty'}>
          <h3>{!demo && !S.deals.length ? 'No records in this browser' : 'No opportunities here'}</h3>
          <p
            style={{
              margin: '10px 0 20px',
            }}
          >
            {S.deals.length ? 'Try another stage or remove the filters.' : 'Create an opportunity to start tracking a campaign.'}
          </p>
          {S.deals.length ? cta('See all opportunities', pipe.clear) : canSell() && cta('Create first opportunity', () => newDeal())}
        </div>
      );
    if (filters.view === 'List')
      return (
        <div className={'tablewrap'}>
          <table className={'table p-list'}>
            <thead>
              <tr>
                {elements(
                  ['Opportunity', 'Stage', 'Owner', 'Contact', 'Value', 'Next action', ''].map((h) => (
                    <th>{h}</th>
                  )),
                )}
              </tr>
            </thead>
            <tbody>
              {elements(
                a.map((d) => (
                  <tr onClick={handlers(d.id)}>
                    <td>
                      <div className={'row'}>
                        {logo(d.brand, 34)}
                        <div>
                          {link(B(d.brand).name, handlers(d.id))}
                          <p>{esc(d.title)}</p>
                        </div>
                      </div>
                    </td>
                    <td>{badge(d.stage)}</td>
                    <td>{esc(d.owner)}</td>
                    <td>{esc(K(d.contact)?.name || 'Unassigned')}</td>
                    <td>{moneyOrDash(d.value)}</td>
                    <td>{taskText(d)}</td>
                    <td>{dots(d)}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        </div>
      );
    return (
      <div className={'p-board'}>
        {elements(
          group().map((s) => {
            const rows = a.filter((d) => d.stage === s);
            return (
              <section
                className={'p-lane p-s' + stages.indexOf(s) + ''}
                data-stage={s}
                onDragOver={(event) => {
                  pipe.over(event, event.currentTarget);
                }}
                onDrop={(event) => {
                  pipe.drop(event, event.currentTarget);
                }}
              >
                {'\n        '}
                <header>
                  <h3>{s}</h3>
                  <span>{rows.length}</span>
                </header>
                {'\n        '}
                {elements(rows.map(card)) || <div className={'p-vacant'}>{'No opportunities'}</div>}
                {'\n      '}
              </section>
            );
          }),
        )}
      </div>
    );
  }
  let dragging;
  function dragEnd() {
    dragging = null;
    document.querySelectorAll('.p-hot').forEach((e) => e.classList.remove('p-hot'));
  }
  const pipe = {
    reset() {
      filters = defaults();
    },
    clear() {
      filters = {
        ...defaults(),
        scope: 'All stages',
      };
      refresh();
    },
    set(key, value) {
      filters[key] = value;
      if ((key === 'due' || key === 'task') && value) {
        filters.scope = 'All stages';
        filters.view = 'List';
      }
      filters.unpriced = false;
      refresh();
    },
    search(value) {
      filters.q = value;
      filters.unpriced = false;
      refresh();
    },
    pan(dir) {
      const el = document.querySelector('.p-board');
      if (el)
        el.scrollBy({
          left: dir * (el.firstElementChild.offsetWidth + 16),
          behavior: 'smooth',
        });
    },
    drag(e, id) {
      dragging = id;
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', id);
    },
    dragEnd,
    over(e, el) {
      if (!dragging) return;
      e.preventDefault();
      document.querySelectorAll('.p-hot').forEach((x) => x.classList.remove('p-hot'));
      el.classList.add('p-hot');
    },
    drop(e, el) {
      e.preventDefault();
      if (!dragging) return;
      const id = dragging;
      dragEnd();
      changeStage(id, el.dataset.stage);
    },
    menu(id) {
      const d = D(id);
      modal(
        esc(B(d.brand).name + ' · ' + d.title),
        <div className={'stack'}>
          {'\n      '}
          {cta(
            'Open opportunity',
            () => {
              closeModal();
              handlers(id)();
            },
            '',
            'folder',
          )}
          {'\n      '}
          {canSell() && !closed(d) ? (
            <>
              {
                <>
                  {cta(
                    'Change stage',
                    (event) => {
                      pipe.pick(id);
                    },
                    '',
                    'columns-3',
                  )}
                  {cta(
                    'Next action',
                    (event) => {
                      pipe.task(id);
                    },
                    '',
                    'calendar',
                  )}
                </>
              }
              {cta(
                'Edit opportunity',
                (event) => {
                  pipe.edit(id);
                },
                '',
                'pencil',
              )}
            </>
          ) : (
            ''
          )}
          {'\n      '}
          {cta(
            'View activity',
            () => {
              closeModal();
              handlers(id, 'activity')();
            },
            '',
            'history',
          )}
        </div>,
        390,
      );
    },
    pick(id) {
      const d = D(id);
      modal(
        'Change stage',
        <div className={'p-stagechoose'}>
          {elements(
            stages.map((s) => (
              <button
                className={'btn'}
                {...flags(d.stage === s ? 'disabled' : '')}
                onClick={(event) => {
                  changeStage(id, s);
                }}
              >
                {badge(s)}
                {d.stage === s ? ic('check', 16) : ''}
              </button>
            )),
          )}
        </div>,
        480,
      );
    },
    edit,
    task,
    logActivity,
    decision,
    handoff,
    showCampaign,
    completeTask,
  };
  function task(id) {
    const d = D(id);
    if (!canSell() || closed(d)) return;
    form(
      'Next action',
      <>
        {
          <>
            {input('Task', 'next', d.next, {
              required: true,
              maxLength: '100',
              placeholder: 'Call the brief owner',
            })}
            {input('Due date', 'due', d.due && d.due >= today ? d.due : plus(1), {
              type: 'date',
              min: today,
              required: true,
            })}
          </>
        }
        {choose('Assigned to', 'owner', owners, d.owner)}
      </>,
      'Save task',
      (v) => {
        Object.assign(d, v);
        update(d, `${d.owner} · ${d.next} due ${dateLabel(d.due)}`, 'Task saved');
      },
    );
  }
  function completeTask(id) {
    const d = D(id);
    if (!canSell() || closed(d) || !d.next) return;
    const done = d.next;
    if (d.meeting && done.startsWith('Meeting · ')) delete d.meeting;
    d.next = '';
    d.due = '';
    update(d, 'Completed · ' + done, 'Task completed');
  }
  function edit(id) {
    const d = D(id);
    if (!canSell() || closed(d)) return;
    form(
      'Edit opportunity',
      <>
        {
          <>
            {
              <>
                {
                  <>
                    {input('Opportunity', 'title', d.title, {
                      required: true,
                      maxLength: '80',
                    })}
                    {choose('Owner', 'owner', owners, d.owner)}
                  </>
                }
                {input('Estimated brand value (₹)', 'value', d.value, {
                  type: 'number',
                  min: '0',
                  max: '999999999',
                  placeholder: 'Not priced',
                })}
              </>
            }
            {d.brief ? textarea('Campaign brief', 'brief', d.brief) : ''}
          </>
        }
        {d.proposal ? textarea('Proposal summary', 'proposal', d.proposal) : ''}
      </>,
      'Save changes',
      (v) => {
        if (
          S.deals.some(
            (x) =>
              x.id !== id &&
              x.brand === d.brand &&
              x.title.trim().toLowerCase() === v.title.toLowerCase() &&
              !closed(x),
          )
        )
          return 'There is already an open opportunity with this name for the brand.';
        if (d.proposal && !Number(v.value)) return 'Enter a positive value for this proposal.';
        Object.assign(d, v, {
          value: v.value === '' ? null : Number(v.value),
        });
        update(d, `Opportunity updated · ${d.owner} · ${moneyOrDash(d.value)}`, 'Changes saved');
      },
    );
  }
  function logActivity(id) {
    const d = D(id);
    if (!canSell()) return;
    const canAdvance = d.contact && ['Qualified', 'Contacted'].includes(d.stage);
    form(
      'Log activity',
      <>
        {
          <>
            {
              <>
                {choose('Type', 'kind', ['Note', 'Phone call', 'Meeting', 'Email', 'WhatsApp'], 'Note')}
                {input('Date', 'day', today, {
                  type: 'date',
                  max: today,
                  required: true,
                })}
              </>
            }
            {textarea('Summary', 'summary', '', 'What did you discuss?')}
          </>
        }
        {canAdvance ? (
          <label className={'row p-check'}>
            <input type={'checkbox'} name={'reply'} />
            {'Brand responded · move to In discussion'}
          </label>
        ) : (
          ''
        )}
      </>,
      'Log activity',
      (v) => {
        if (v.reply) d.stage = 'In discussion';
        update(
          d,
          `${v.kind} · ${dateLabel(v.day)} · ${v.summary}${v.reply ? ' · Moved to In discussion' : ''}`,
          'Activity logged',
        );
      },
    );
  }
  function changeStage(id, s) {
    const d = D(id);
    if (!canSell() || !d) return;
    if (!s) return pipe.pick(id);
    if (!stages.includes(s) || s === d.stage || d.stage === 'Won') return;
    if (d.stage === 'Lost' && s !== 'Qualified') return toast('Reopen the opportunity first.');
    const i = stages.indexOf(s),
      won = s === 'Won';
    const promptFix = (text, call, label) =>
      modal(
        'One more step',
        <div className={'stack'}>
          <p>{esc(text)}</p>
          {cta(
            label,
            () => {
              closeModal();
              call();
            },
            'primary',
          )}
        </div>,
        460,
      );
    if (
      d.stage === 'Lost' &&
      S.deals.some(
        (x) =>
          x.brand === d.brand && !closed(x) && x.title.trim().toLowerCase() === d.title.trim().toLowerCase(),
      )
    )
      return toast('An active opportunity already has this name. Open it from Brand history.');
    if (i >= 4 && i <= 6 && typeof conflict === 'function' && names(d).some((c) => conflict(d.brand, c.id)))
      return promptFix(
        'This shortlist includes a creator with an active restriction. Update the shortlist before proceeding.',
        (event) => {
          editRoster(id);
        },
        'Edit shortlist',
      );
    if (i > 0 && i <= 6 && !K(d.contact))
      return promptFix(
        'Choose the stakeholder for this opportunity before advancing.',
        handlers(id, 'contacts'),
        'Choose contact',
      );
    if (i >= 4 && i <= 6 && !names(d).length)
      return promptFix(
        'Shortlist at least one eligible creator before recording a proposal.',
        (event) => {
          editRoster(id);
        },
        'Edit shortlist',
      );
    let body = (
      <div className={'row wrap'}>
        {badge(d.stage)} {ic('chevron-right', 16)} {badge(s)}
      </div>
    );
    let action = stageName(s);
    if (i === 1 && ['Opted out', 'Bounced'].includes(K(d.contact)?.status))
      return promptFix(
        'This contact is unavailable for outreach. Choose another contact.',
        handlers(id, 'contacts'),
        'Choose contact',
      );
    if (i === 0)
      body = (
        <>
          {body}
          {block('The contact, shortlist and activity history will stay on the opportunity.')}
        </>
      );
    if (i === 1)
      body = (
        <>
          {body}
          {
            <>
              {textarea(
                'Outreach already made',
                'evidence',
                '',
                'Record the email or call made outside this workspace.',
              )}
              {K(d.contact).status === 'Verified'
                ? cta(
                    'Draft a pitch instead',
                    (event) => {
                      compose(id);
                    },
                    '',
                    'mail',
                  )
                : ''}
            </>
          }
        </>
      );
    if (i === 2)
      body = (
        <>
          {body}
          {textarea('Reply or discussion', 'evidence', '', 'What did the brand say?')}
        </>
      );
    if (i === 3 || (i >= 4 && i <= 6 && !d.brief))
      body = (
        <>
          {body}
          {textarea('Campaign brief', 'brief', d.brief, 'Product, audience, deliverables and timeline')}
        </>
      );
    if (i === 4 || (i >= 5 && i <= 6 && !d.proposal))
      body = (
        <>
          {body}
          {textarea(
            'Proposal already shared',
            'proposal',
            d.proposal,
            'Record what was sent, including deliverables and usage rights.',
          )}
        </>
      );
    if (i === 4 || i === 5)
      body = (
        <>
          {body}
          {
            <>
              {input('Proposed brand value (₹)', 'value', d.value, {
                type: 'number',
                min: '1',
                max: '999999999',
                required: true,
              })}
              {block(
                demo
                  ? 'This logs a proposal in the demo. No email will be sent.'
                  : 'Record the proposal after sending it to the brand.',
              )}
            </>
          }
        </>
      );
    if (i === 5)
      body = (
        <>
          {body}
          {textarea('Terms under discussion', 'evidence', '', 'Budget, deliverables or timelines')}
        </>
      );
    if (i === 7)
      body = (
        <>
          {body}
          {
            <>
              {choose('Loss reason', 'reason', [
                'Budget',
                'Creator fit',
                'Timing',
                'Conflict',
                'No response',
                'Another agency',
                'Other',
              ])}
              {textarea('Notes', 'evidence', '', 'Optional context for the next pitch', false)}
            </>
          }
        </>
      );
    if (i === 8)
      body = (
        <>
          {body}
          {
            <>
              {
                <>
                  {input('Follow-up task', 'next', 'Revisit campaign', {
                    maxLength: '100',
                    required: true,
                  })}
                  {input('Follow-up date', 'due', plus(30), {
                    type: 'date',
                    min: plus(1),
                    required: true,
                  })}
                </>
              }
              {textarea('Reason to revisit', 'evidence', '', 'What needs to change?')}
            </>
          }
        </>
      );
    if (won) {
      body = (
        <>
          {body}
          {block(
            'Enter the agreed brand value for each selected creator. Leave the others blank. Revenue counts only after individual acceptance.',
            'info',
          )}
        </>
      );
      body = (
        <>
          {body}
          {elements(
            names(d).map((c) => (
              <label className={'between p-amount'}>
                <span className={'row'}>
                  {face(c.face, 30)}
                  {esc(c.name)}
                </span>
                <input
                  aria-label={'' + esc(c.name) + ' brand value in rupees'}
                  type={'number'}
                  min={'0'}
                  max={'999999999'}
                  name={'amt_' + c.id + ''}
                  placeholder={'₹ Amount'}
                  defaultValue={names(d).length === 1 && d.value ? Number(d.value) : ''}
                  onInput={(event) => {
                    document.getElementById('p-sum').textContent = money(
                      Array.from(event.currentTarget.form.querySelectorAll('input[type=number]')).reduce(
                        (a, b) => a + Number(b.value),
                        0,
                      ),
                    );
                  }}
                />
              </label>
            )),
          )}
        </>
      );
      body = (
        <>
          {body}
          {
            <>
              {
                <div className={'between bold'}>
                  <span>{'Confirmed brand value'}</span>
                  <span id={'p-sum'}>{money(names(d).length === 1 ? d.value || 0 : 0)}</span>
                </div>
              }
              {textarea('Brand confirmation', 'evidence', '', 'Who confirmed these creators, and when?')}
            </>
          }
        </>
      );
    }
    form(
      action,
      body,
      action,
      (v) => {
        if (won) {
          const picked = names(d).filter((c) => Number(v['amt_' + c.id]) > 0);
          if (!picked.length) return 'Enter a positive brand value for at least one creator.';
          d.outcome = Object.fromEntries(
            picked.map((c) => [
              c.id,
              {
                amount: Number(v['amt_' + c.id]),
                status: 'Pending',
              },
            ]),
          );
          d.value = out(d).reduce((a, [, x]) => a + x.amount, 0);
          d.recognized = 0;
        }
        const previous = d.stage;
        d.stage = s;
        if (v.brief) d.brief = v.brief;
        if (v.proposal) d.proposal = v.proposal;
        if (v.value && !won) d.value = Number(v.value);
        if (v.reason) d.reason = v.reason;
        else delete d.reason;
        const tasks = [
          'Confirm shortlist',
          'Follow up',
          'Request brief',
          'Prepare proposal',
          'Follow up on proposal',
          'Review terms',
        ];
        d.next = v.next || tasks[i] || '';
        d.due = v.due || (d.next ? plus(2) : '');
        const message = [
          `${previous} → ${s}`,
          v.reason,
          v.evidence,
          v.proposal,
          v.brief,
          won ? money(d.value) : v.value ? money(Number(v.value)) : null,
        ]
          .filter(Boolean)
          .join(' · ');
        if (R.page === 'pipeline' && !group().includes(s)) {
          filters.scope = won || s === 'Lost' ? 'Closed' : s === 'Nurturing' ? 'Nurturing' : 'Active';
          filters.due = false;
        }
        update(d, message, won ? 'Won · Record creator acceptance next' : 'Moved to ' + s);
        if (won) openDeal(id);
        else if (R.page === 'pipeline')
          document.querySelector(`.p-lane[data-stage="${s}"]`)?.scrollIntoView({
            block: 'nearest',
            inline: 'nearest',
          });
      },
      won ? 620 : 545,
    );
  }
  function DecisionFields({ creator, amount, recognized }) {
    const [response, setResponse] = useState('');
    const increase = response === 'Accepted' ? Number(amount) : 0;
    return <>
      <div className="between">
        <span className="row bold">{face(creator.face, 40)}{creator.name}</span>
        <strong>{money(amount)}</strong>
      </div>
      <label className="field">
        Response
        <select name="status" required value={response} onChange={event => setResponse(event.target.value)}>
          <option value="">Choose a response</option>
          <option>Accepted</option>
          <option>Declined</option>
        </select>
      </label>
      {textarea('Confirmation or reason', 'confirmation', '', 'Record the source of the response.')}
      <p aria-live="polite">Recognised revenue {money(recognized)} → {money(recognized + increase)}
        {increase > 0 ? ' (+' + money(increase) + ')' : ' (no change)'}</p>
      <div className="actions">
        {cta('Cancel', closeModal)}
        <button className="btn primary" type="submit" disabled={!response}>Record decision</button>
      </div>
    </>;
  }
  function decision(id, cid) {
    const d = D(id),
      c = C(cid);
    if (!(canSell() || S.role === 'Talent') || d.outcome[cid].status !== 'Pending') return;
    form(
      'Creator decision',
      <DecisionFields creator={c} amount={d.outcome[cid].amount} recognized={Number(d.recognized || 0)} />,
      null,
      (v) => {
        if (!['Accepted', 'Declined'].includes(v.status) || d.outcome[cid].status !== 'Pending')
          return 'Choose a response for a pending creator.';
        Object.assign(d.outcome[cid], v);
        d.recognized = conf(d).reduce((a, [, x]) => a + Number(x.amount), 0);
        update(d, `${c.name} · ${v.status} · ${v.confirmation}`, 'Creator decision saved');
      },
    );
  }
  function handoff(id) {
    const d = D(id),
      eligible = conf(d);
    if (!canSell() || !eligible.length) return;
    const included = d.campaign?.creators || [];
    const fresh = eligible.filter(([cid]) => !included.includes(cid));
    if (!fresh.length) return;
    const title = d.campaign ? 'Update campaign' : 'Create campaign';
    form(
      title,
      <>
        {
          <>
            {
              <>
                {
                  <>
                    <h3>
                      {esc(B(d.brand).name)}
                      {' · '}
                      {esc(d.title)}
                    </h3>
                    <p className={'muted'}>
                      {demo
                        ? 'This simulated handoff includes only accepted creators. Pending or declined work stays here.'
                        : 'The handoff includes accepted creators. Pending or declined work stays here.'}
                    </p>
                    {elements(
                      eligible.map(([cid, x]) => (
                        <div className={'between'}>
                          <span className={'row'}>
                            {face(C(cid).face, 32)}
                            {esc(C(cid).name)}
                          </span>
                          {money(x.amount)}
                        </div>
                      )),
                    )}
                  </>
                }
                {out(d).some(([, x]) => x.status === 'Pending') && <p className="muted">
                  Pending · {out(d).filter(([, x]) => x.status === 'Pending').map(([cid]) => C(cid).name).join(', ')}
                </p>}
                {input('Campaign start', 'start', d.campaign?.start || plus(7), {
                  type: 'date',
                  min: today,
                  required: true,
                })}
              </>
            }
            {textarea('Handoff notes', 'notes', d.campaign?.notes || d.brief, 'Deliverables and deadlines')}
          </>
        }
        {block(
          demo
            ? 'Demo only. This creates a local campaign record without updating the internal tool.'
            : 'This creates a campaign record in this browser.',
        )}
      </>,
      title,
      (v) => {
        if (consumeFail('handoff'))
          return 'Simulated transfer failure. Your entries are intact. Submit again to retry.';
        d.campaign = {
          id: d.campaign?.id || 'OP-' + uid().slice(-6).toUpperCase(),
          creators: eligible.map(([cid]) => cid),
          date: today,
          ...v,
        };
        update(
          d,
          `${title} · ${d.campaign.id} · ${fresh.map(([cid]) => C(cid).name).join(', ')}`,
          demo ? 'Campaign saved in this demo' : 'Campaign saved locally',
        );
        showCampaign(id);
      },
    );
  }
  function showCampaign(id) {
    const d = D(id),
      x = d.campaign;
    drawer(
      'Campaign handoff',
      <div className={'stack'}>
        <div className={'between'}>
          <span className={'tag good'}>{'Saved locally'}</span>
          <span className={'muted'}>{esc(x.id)}</span>
        </div>
        <h2>
          {esc(B(d.brand).name)}
          {' · '}
          {esc(d.title)}
        </h2>
        <div className={'between'}>
          <span>{'Owner'}</span>
          {esc(d.owner)}
        </div>
        <div className={'between'}>
          <span>{'Start date'}</span>
          {esc(x.start)}
        </div>
        <div className={'line'}></div>
        <h3>{'Accepted creators'}</h3>
        {elements(
          x.creators.map((cid) => (
            <div className={'between'}>
              <span className={'row'}>
                {face(C(cid).face, 32)}
                {esc(C(cid).name)}
              </span>
              {money(d.outcome[cid].amount)}
            </div>
          )),
        )}
        <div className={'between bold'}>
          {'Handoff value '}
          <span>{money(x.creators.reduce((a, k) => a + d.outcome[k].amount, 0))}</span>
        </div>
        <h3>{'Delivery notes'}</h3>
        <p className={'p-prose'}>{esc(x.notes)}</p>
        {block('No live campaign was created.')}
      </div>,
    );
  }
  function outcomes(d) {
    const pending = out(d).filter(([, x]) => x.status === 'Pending').length;
    const fresh = conf(d).filter(([cid]) => !d.campaign?.creators.includes(cid));
    return (
      <section className={'panel stack'}>
        {'\n      '}
        <div className={'between wrap'}>
          <h2>{'Creator acceptance'}</h2>
          <span className={'tag good'}>
            {money(d.recognized || 0)}
            {' recognized'}
          </span>
        </div>
        {'\n      '}
        <p className={'muted'}>
          {'The brand has confirmed '}
          {money(d.value)}
          {'. Only amounts accepted by individual creators count as revenue.'}
        </p>
        {'\n      '}
        {elements(
          out(d).map(([cid, x]) => (
            <div className={'p-line between wrap'}>
              <div className={'row'}>
                {face(C(cid).face, 38)}
                <div>
                  <strong>{esc(C(cid).name)}</strong>
                  <p className={'muted'}>{money(x.amount)}</p>
                </div>
              </div>
              {'\n      '}
              <div className={'row wrap'}>
                <span
                  className={
                    'tag ' +
                    (x.status === 'Accepted' ? 'good' : x.status === 'Declined' ? 'bad' : 'warn') +
                    ''
                  }
                >
                  {esc(x.status)}
                </span>
                {'\n        '}
                {x.status === 'Pending' && (canSell() || S.role === 'Talent')
                  ? cta(
                      'Record decision',
                      (event) => {
                        pipe.decision(d.id, cid);
                      },
                      'sm',
                    )
                  : ''}
              </div>
            </div>
          )),
        )}
        {'\n      '}
        {!fresh.length && !d.campaign
          ? block(
              pending
                ? 'Accept at least one creator before campaign handoff.'
                : 'No confirmed work to hand off. Create a new opportunity for replacement talent.',
            )
          : ''}
        {'\n      '}
        <div className={'row wrap'}>
          {d.campaign
            ? cta(
                'View campaign',
                (event) => {
                  pipe.showCampaign(d.id);
                },
                '',
                'folder-open',
              )
            : ''}
          {'\n      '}
          {canSell() && fresh.length
            ? cta(
                (d.campaign ? 'Update campaign' : 'Create campaign') + ' · ' + conf(d).length + ' accepted',
                (event) => {
                  pipe.handoff(d.id);
                },
                'primary',
                'layers',
              )
            : ''}
          {'\n      '}
          {canSell() && !pending && !conf(d).length
            ? cta(
                'New opportunity',
                (event) => {
                  newDeal(d.brand);
                },
                '',
                'plus',
              )
            : ''}
        </div>
      </section>
    );
  }
  function roster(d, compact) {
    const a = names(d);
    return (
      <section className={'panel stack'}>
        <div className={'between wrap'}>
          <h3>
            {'Shortlisted creators ('}
            {a.length}
            {')'}
          </h3>
          {'\n      '}
          {canSell() && !closed(d)
            ? cta(
                'Edit shortlist',
                (event) => {
                  editRoster(d.id);
                },
                'sm',
                'pencil',
              )
            : ''}
        </div>
        {'\n      '}
        {!a.length
          ? block('Open the shortlist to select creators for this brand.')
          : elements(
              a.map((c) => (
                <div className={'p-line between wrap'}>
                  {'\n        '}
                  <div className={'row'}>
                    {face(c.face, compact ? 40 : 54)}
                    <div>
                      {link(c.name, (event) => {
                        openCreator(c.id);
                      })}
                      {'\n          '}
                      <p className={'muted'}>
                        {[c.language, c.platform, c.niche].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                  </div>
                  {'\n        '}
                  <div>
                    <b>{esc(c.views)}</b>
                    <p className={'muted small'}>{'Avg. views'}</p>
                  </div>
                  {'\n        '}
                  {compact ? (
                    ''
                  ) : (
                    <>
                      <div>
                        <b>{esc(c.engagement)}</b>
                        <p className={'muted small'}>{'Engagement'}</p>
                      </div>
                      <div>
                        <b>{moneyOrDash(c.rate)}</b>
                        <p className={'muted small'}>{'Indicative rate'}</p>
                      </div>
                      <p className={'p-wide'}>{esc(c.idea || '')}</p>
                    </>
                  )}
                  {'\n      '}
                </div>
              )),
            )}
      </section>
    );
  }
  function history(d, compact) {
    const logs = [...(d.log || [])].reverse().sort((a, b) => b.date.localeCompare(a.date));
    const msgs = S.messages.some((m) => m.deal === d.id);
    return (
      <section className={'panel stack'}>
        <div className={'between wrap'}>
          <h3>{compact ? 'Recent activity' : 'Activity timeline'}</h3>
          <div className={'row wrap'}>
            {'\n      '}
            {msgs && canSell()
              ? cta(
                  'Email thread · ' + dateLabel(S.messages.filter(m => m.deal === d.id).at(-1)?.date),
                  (event) => {
                    thread(d.id);
                  },
                  'sm',
                  'mail',
                )
              : ''}
            {'\n      '}
            {canSell()
              ? cta(
                  'Log activity',
                  (event) => {
                    pipe.logActivity(d.id);
                  },
                  'sm',
                  'plus',
                )
              : ''}
          </div>
        </div>
        {'\n      '}
        <p className="muted smallish">Notes and stage changes. Email messages appear in the thread.</p>
        <div className={'p-history'}>
          {elements(
            (compact ? logs.slice(0, 4) : logs).map((x) => (
              <div>
                <span className={'muted small'}>{dateLabel(x.date)}</span>
                <p>{esc(x.text)}</p>
              </div>
            )),
          ) || <p className={'muted'}>{'New activity will appear here.'}</p>}
        </div>
        {'\n      '}
        {compact && logs.length > 4 ? link('See all activity', handlers(d.id, 'activity')) : ''}
      </section>
    );
  }
  function overview(d) {
    const c = K(d.contact),
      active = !closed(d) && canSell(),
      a = stages.indexOf(d.stage);
    const contact = (
      <section className={'panel stack'}>
        <div className={'between'}>
          <h3>{'Primary contact'}</h3>
          {link('Contacts', handlers(d.id, 'contacts'))}
        </div>
        {'\n      '}
        {c ? (
          <>
            <div className={'row'}>
              {Number.isInteger(c.face) ? face(c.face, 44) : showOwner(c.name)}
              <div>
                <strong>{esc(c.name)}</strong>
                {['Opted out', 'Bounced'].includes(c.status) && <span className="tag bad">Unavailable · {c.status}</span>}
                <p className={'muted'}>{esc(c.role)}</p>
              </div>
            </div>
            <p className={'p-prose'}>
              {canSell() ? esc(c.email || 'Email unavailable') : 'Work email visible to Sales and VP'}
            </p>
          </>
        ) : (
          <p className={'muted'}>{'Choose a brand or agency stakeholder to begin outreach.'}</p>
        )}
        {'\n      '}
        {active
          ? c && c.status === 'Verified' && c.email
            ? cta(
                a > 0 ? 'Compose email' : 'Draft pitch',
                (event) => {
                  compose(d.id, c.id);
                },
                'dark',
                'mail',
              )
            : ['Opted out', 'Bounced'].includes(c?.status)
              ? cta('Find alternate', () => findContacts(d.id), 'dark', 'users')
              : cta(c ? 'Review contact' : 'Find decision-makers', handlers(d.id, 'contacts'), 'dark', 'users')
          : ''}
      </section>
    );
    const actionsPanel = closed(d) ? (
      ''
    ) : (
      <section className={'panel stack'}>
        <div className={'between'}>
          <h3>{'Next action'}</h3>
          {active
            ? link(d.next ? 'Edit' : 'Add', (event) => {
                pipe.task(d.id);
              })
            : ''}
        </div>
        <div className={'between'}>
          <div className={'row'}>
            {ic('calendar-days', 18)}
            <strong>{esc(d.next || 'No task assigned')}</strong>
          </div>
          {d.due ? (
            <span className={'tag ' + (overdue(d) ? 'bad' : '') + ''}>
              {overdue(d) ? 'Overdue · ' : ''}
              {dateLabel(d.due)}
            </span>
          ) : (
            ''
          )}
        </div>
        {'\n      '}
        {active && overdue(d) && c?.status === 'Verified' && c.email && cta('Follow up', () => compose(d.id, c.id), 'primary', 'mail')}
        {d.meeting ? (
          <div className={'p-note'}>
            {ic('clock')}
            <div>
              {esc(d.meeting.title)}
              <br />
              {dateLabel(d.meeting.date)}
              {' · '}
              {esc(d.meeting.time)}
              {' IST'}
            </div>
          </div>
        ) : (
          ''
        )}
        {'\n      '}
        <div className={'row wrap'}>
          {active && d.next
            ? cta(
                'Complete task',
                (event) => {
                  pipe.completeTask(d.id);
                },
                'sm',
                'check',
              )
            : ''}
          {'\n      '}
          {active && typeof planMeeting === 'function'
            ? cta(
                d.meeting ? 'Edit meeting' : 'Log meeting',
                (event) => {
                  planMeeting(d.id);
                },
                'sm',
                'calendar-plus',
              )
            : ''}
        </div>
      </section>
    );
    const step = stages[a + 1];
    const progress = (
      <section className={'panel stack'}>
        {'\n      '}
        <div className={'between wrap'}>
          <h3>{d.stage === 'Won' ? 'Confirmed value' : 'Estimated value'}</h3>
          {'\n        '}
          {active
            ? cta(
                'Edit',
                (event) => {
                  pipe.edit(d.id);
                },
                'sm ghost',
                'pencil',
              )
            : ''}
          {'\n      '}
        </div>
        <h2>{moneyOrDash(d.value)}</h2>
        {'\n      '}
        {d.reason ? block('Loss reason · ' + d.reason) : ''}
        {'\n      '}
        {a < 6 ? (
          <>
            <div className={'p-steps'} aria-label={'Stage ' + (a + 1) + ' of 7'}>
              {elements(
                stages.slice(0, 7).map((s, i) => <span className={i <= a ? 'p-done' : ''} title={s}></span>),
              )}
            </div>
            {'\n      '}
            <div className={'between wrap'}>
              <p className={'muted'}>
                {'Next stage · '}
                <b>{step}</b>
              </p>
              {active
                ? cta(
                    'Log stage',
                    (event) => {
                      changeStage(d.id, step);
                    },
                    'sm',
                  )
                : ''}
            </div>
          </>
        ) : (
          ''
        )}
        {'\n      '}
        {d.brief ? (
          <div className={'p-line'}>
            <h3>{'Campaign brief'}</h3>
            <p className={'p-prose'}>{esc(d.brief)}</p>
          </div>
        ) : (
          ''
        )}
        {'\n      '}
        {d.proposal ? (
          <div className={'p-line'}>
            <h3>{'Proposal'}</h3>
            <p className={'p-prose'}>{esc(d.proposal)}</p>
          </div>
        ) : (
          ''
        )}
      </section>
    );
    return (
      <div className={'p-detail'}>
        <div className={'stack'}>
          {d.stage === 'Won' ? outcomes(d) : ''}
          {progress}
          {roster(d, true)}
          {history(d, true)}
        </div>
        <aside className={'stack'}>
          {contact}
          {actionsPanel}
          {'\n    '}
          <section className={'panel stack'}>
            <div className={'between'}>
              <h3>{'Brand history'}</h3>
              {link('View brand', (event) => {
                openBrand(d.brand);
              })}
            </div>
            {elements(
              S.deals
                .filter((o) => o.brand === d.brand && o.id !== d.id)
                .map((o) => (
                  <div className={'between wrap'}>
                    {link(o.title, handlers(o.id))}
                    {badge(o.stage)}
                  </div>
                )),
            ) || <p className={'muted'}>{'No other opportunities recorded.'}</p>}
          </section>
        </aside>
      </div>
    );
  }
  function dealPage(d, tab = 'overview') {
    if (!d)
      return (
        <div className={'empty'}>
          {'Opportunity unavailable. '}
          {link('View pipeline', (event) => {
            go('pipeline');
          })}
        </div>
      );
    const t = ['contacts', 'shortlist', 'activity'].includes(tab) ? tab : 'overview';
    const control =
      !canSell() || d.stage === 'Won'
        ? ''
        : d.stage === 'Lost'
          ? cta(
              'Reopen',
              (event) => {
                changeStage(d.id, 'Qualified');
              },
              'primary',
            )
          : cta(
              'Change stage',
              (event) => {
                pipe.pick(d.id);
              },
              'primary',
              'columns-3',
            );
    return (
      <div className={'p-deal'}>
        <div className={'row p-bc'}>
          {link('Pipeline', (event) => {
            go('pipeline');
          })}{' '}
          {ic('chevron-right', 14)}{' '}
          {link(B(d.brand).name, (event) => {
            openBrand(d.brand);
          })}
        </div>
        {'\n    '}
        <div className={'pagehead'}>
          <div className={'row'}>
            {logo(d.brand, 48)}
            <div>
              <h1>
                {esc(B(d.brand).name)}
                {' · '}
                {esc(d.title)}
              </h1>
            </div>
          </div>
          {'\n      '}
          <div className={'row wrap'}>
            {showOwner(d.owner)}
            <strong>{esc(d.owner)}</strong>
            {badge(d.stage)}
            {control}
          </div>
          {'\n    '}
        </div>
        <div className={'tabs'}>
          {elements(
            Object.entries({
              overview: 'Overview',
              shortlist: `Shortlist (${d.creators.length})`,
              contacts: 'Contacts',
              activity: 'Activity',
            }).map(([key, title]) => (
              <button className={key === t ? 'active' : ''} onClick={handlers(d.id, key)}>
                {title}
              </button>
            )),
          )}
        </div>
        {'\n    '}
        <div className={'p-content'}>
          {t === 'contacts' ? (
            <SectionSlot name={'contacts'}>{contactsHTML(d)}</SectionSlot>
          ) : t === 'shortlist' ? (
            roster(d, false)
          ) : t === 'activity' ? (
            history(d, false)
          ) : (
            overview(d)
          )}
        </div>
      </div>
    );
  }
  return {
    pipelinePage,
    dealPage,
    openDeal,
    changeStage,
    pipe,
  };
})();
export { pipelinePage, dealPage, openDeal, changeStage, pipe };
