import { useState } from 'react';
import { draftFor } from '../lib/opportunities.js';
import { outreachRequest, useOutreachServices } from '../lib/outreach-services.js';
import { S, save } from './data.js';
import { ic } from './ui.jsx';

function initialDraft(brand, creator) {
  const past = brand.history === 'Past';
  const platforms = new Set(brand.posts.map((post) => post.platform));
  const contacts = S.contacts.filter((contact) => contact.brand === brand.id && contact.status === 'Verified');
  return {
    to: contacts.length === 1 ? contacts[0].email : '',
    subject: (past ? 'Introduction request for ' : 'Creator partnership with ') + brand.name,
    body: draftFor({ ...brand, past, sector: brand.angle || brand.category, platforms }, creator.name),
    ...S.creatorOutreach[creator.id].drafts?.[brand.id],
  };
}

function blockedAddress(email) {
  return S.contacts.some((contact) =>
    ['Opted out', 'Bounced'].includes(contact.status) && contact.email.toLowerCase() === email.trim().toLowerCase()
  );
}

export function CreatorEmails({ creator, brands, onBack }) {
  const services = useOutreachServices();
  const [drafts, setDrafts] = useState(() =>
    Object.fromEntries(brands.map((brand) => [brand.id, initialDraft(brand, creator)]))
  );
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const account = services.status?.email;
  const saved = brands.filter(({ id }) => drafts[id].gmail?.email === account && !drafts[id].dirty);
  const pending = brands.filter((brand) => !saved.includes(brand));

  function update(id, patch) {
    const profile = S.creatorOutreach[creator.id];
    profile.drafts ??= {};
    const updated = { ...drafts[id], ...patch };
    profile.drafts[id] = updated;
    save();
    setDrafts((current) => ({ ...current, [id]: updated }));
  }

  function edit(id, field, value) {
    update(id, { [field]: value, dirty: true });
    setFeedback('');
  }

  async function saveDrafts() {
    setSaving(true);
    setFeedback('');
    let completed = 0;
    for (const brand of pending) {
      const { to, subject, body, gmail } = drafts[brand.id];
      try {
        const result = await outreachRequest('gmail/draft', {
          brand: brand.name, creator: creator.id, to, subject, body,
          draftId: gmail?.id, draftEmail: gmail?.email,
        });
        update(brand.id, { gmail: result, dirty: false });
        completed++;
      } catch (error) {
        if (error.status === 404) update(brand.id, { gmail: null });
        setFeedback(brand.name + ' · ' + error.message);
        await services.refresh();
        break;
      }
    }
    if (completed === pending.length) setFeedback('Drafts saved. Review and send them in Gmail.');
    setSaving(false);
  }

  return (
    <div className="stack">
      <button className="link" onClick={onBack} disabled={saving}>
        {ic('chevron-left')} Back to {creator.name}
      </button>
      <p className="muted smallish">Each brand gets a separate email. Add a recipient now or in Gmail.</p>
      {brands.map((brand, index) => {
        const { to, subject, body } = drafts[brand.id];
        const blocked = blockedAddress(to);
        return (
          <details className="pitch-email" key={brand.id} open={index === 0}>
            <summary>
              {brand.name}
              {saved.includes(brand) && <span className="muted smallish"> · Saved to Gmail</span>}
            </summary>
            <div className="stack">
              <label className="field">
                Recipient
                <input type="email" placeholder="Brand contact email" value={to} disabled={saving}
                  onChange={(event) => edit(brand.id, 'to', event.target.value)} />
              </label>
              {blocked && <p className="danger" role="alert">This address has opted out or bounced.</p>}
              <label className="field">
                Subject
                <input maxLength={160} value={subject} disabled={saving}
                  onChange={(event) => edit(brand.id, 'subject', event.target.value)} />
              </label>
              <label className="field">
                Message
                <textarea value={body} maxLength={10000} disabled={saving}
                  onChange={(event) => edit(brand.id, 'body', event.target.value)} />
              </label>
              <button className="btn" disabled={saving || blocked || !subject.trim() || !body.trim()}
                onClick={() => {
                  location.href = 'mailto:' + encodeURIComponent(to.trim()) + '?subject='
                    + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
                }}>
                Open in mail app {ic('arrow-up-right')}
              </button>
            </div>
          </details>
        );
      })}
      {services.status?.connected ? (
        <>
          <p className="muted smallish">Connected as {account}</p>
          <button className="btn primary" onClick={saveDrafts}
            disabled={saving || !pending.length || pending.some(({ id }) => blockedAddress(drafts[id].to))}>
            {saving ? 'Saving drafts…' : 'Save to Gmail (' + pending.length + ')'}
          </button>
          {saved.length > 0 && <a className="link" href={drafts[saved[0].id].gmail.url} target="_blank" rel="noreferrer">
            Review Gmail drafts {ic('arrow-up-right')}
          </a>}
        </>
      ) : (
        <>
          <button className="btn primary" onClick={services.connect}
            disabled={!services.status?.gmailAvailable || services.connecting}>
            {services.connecting ? 'Connecting…' : 'Connect Gmail'}
          </button>
          {services.connectUrl && <a href={services.connectUrl} target="_blank" rel="noreferrer">Continue to Google</a>}
          {services.status?.gmailSetup && <p className="muted smallish">{services.status.gmailSetup}</p>}
        </>
      )}
      {(feedback || services.error) && <p role="status">{feedback || services.error}</p>}
    </div>
  );
}
