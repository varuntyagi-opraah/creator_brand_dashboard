import { ic, flags, elements, drawer } from './ui.jsx';
import { canSell, roles, demoGuide, esc } from './core.jsx';
import { openBrand } from './discover.jsx';
import { openDeal } from './pipeline.jsx';
import { S } from './data.js';
const { handoffNotes } = (() => {
  const testLink = (label, action) => (
    <button type={'button'} className={'btn sm'} onClick={action}>
      {label}
      {ic('arrow-right', 14)}
    </button>
  );
  function section(title, rows, links = [], expanded = false) {
    return (
      <details
        {...flags(expanded ? 'open' : '')}
        style={{
          borderTop: '1px solid var(--line)',
        }}
      >
        {'\n      '}
        <summary
          tabIndex={'0'}
          style={{
            cursor: 'pointer',
            padding: '15px 0',
            fontWeight: '800',
            fontSize: '15px',
          }}
        >
          {title}
        </summary>
        {'\n      '}
        <div
          className={'stack'}
          style={{
            gap: '11px',
            padding: '0 0 18px',
          }}
        >
          {'\n        '}
          {elements(
            rows.map(([title, body]) => (
              <p>
                <strong>{title}</strong> {body}
              </p>
            )),
          )}
          {'\n        '}
          {links.length ? <div className={'row wrap'}>{elements(links)}</div> : ''}
          {'\n      '}
        </div>
        {'\n    '}
      </details>
    );
  }
  function handoffNotes() {
    const sales = canSell();
    const notes = [
      section(
        'Market activity and creator fit',
        [
          [
            'Open boAt.',
            'Compare disclosed ads and distinct external creators over the same period. Several posts can come from one creator. Post volume signals activity but cannot establish a brand’s budget.',
          ],
          [
            'Check eligibility.',
            'The demo uses a preset list per brand. Veer Kumar has an audio restriction. Check that he cannot be pitched to boAt. OpenAI has no suggested creator. Keep that empty state visible.',
          ],
          [
            'Before launch.',
            'Show the source post, observation date and reason for each match. Recheck availability and competing brand agreements when the shortlist changes and before outreach.',
          ],
        ],
        [
          testLink('Review boAt', (event) => {
            openBrand('boat');
          }),
          testLink('No matches', (event) => {
            openBrand('openai');
          }),
        ],
        true,
      ),
      section(
        'Roles and access',
        [
          [
            'Sales and VP',
            'can create opportunities, manage contacts, use Inbox and hand accepted work to the campaign team.',
          ],
          [
            'Talent',
            'can manage shortlists and record creator decisions. Leadership can review the market, pipeline and results in read-only mode. Neither view has Inbox access.',
          ],
          [
            'Test the same opportunity in each view.',
            'Switching role preserves the sample records. In production, enforce permissions on the server and exclude private contact and message data from responses to other roles.',
          ],
        ],
        [
          testLink('Switch view', (event) => {
            roles();
          }),
        ],
      ),
      section('How records connect', [
        [
          'Market graph.',
          'Link each post to a brand, external creator, platform and publication date. Deduplicate by platform and post ID. Record sponsorship evidence separately from actual fees.',
        ],
        [
          'Roster graph.',
          'Use the brand ID to retrieve eligible Opraah creators. Save their roster IDs on a shortlist and copy the chosen IDs to the opportunity. Keep past collaborations separate from recommendations.',
        ],
        [
          'Sales records.',
          'A brand can have several opportunities. Each has an owner, stage, primary contact, creator IDs, next action and dated activity. Group drafts and messages by both opportunity and contact so agency and brand threads stay separate.',
        ],
      ]),
      section(
        'Contact and email checks',
        [
          [
            'Start with OnePlus.',
            'An unverified email needs a check. Minimalist’s opted-out address must stay blocked. A bounced address needs correction. Check for blocked addresses across duplicate records.',
          ],
          [
            'Review a pitch.',
            'Save a draft and change the shortlist. Expect a warning before outdated draft text is cleared. Keep internal notes and rates out of the client preview. If another deal owner is speaking to the same person, require acknowledgement.',
          ],
          [
            'Simulate a send.',
            'Move Qualified to Contacted and log the message. A regular reply moves Contacted to In discussion. An opt-out blocks further email. Keep later stages intact.',
          ],
        ],
        sales
          ? [
              testLink('Unverified', (event) => {
                openDeal('d2', 'contacts');
              }),
              testLink('Opted out', (event) => {
                openDeal('d5', 'contacts');
              }),
            ]
          : [],
      ),
      section(
        'Pipeline and follow-ups',
        [
          [
            'Compare Board and List.',
            'With identical filters, expect the same deals and total value. The overdue filter includes open tasks due before today. Check Swiggy’s Weekend offers.',
          ],
          [
            'Change a stage.',
            'Dragging a card and using Change stage must run the same checks. A proposal needs a contact, eligible creators, brief, proposal summary and positive value in rupees. Cancelling leaves the deal unchanged.',
          ],
          [
            'Pause or close.',
            'Nurturing needs a future task and reason. Lost needs a loss reason. Reopen a lost deal to Qualified and check that its activity history remains.',
          ],
        ],
        [
          testLink('Swiggy follow-up', (event) => {
            openDeal('d4');
          }),
          testLink('Lost deal', (event) => {
            openDeal('d10');
          }),
        ],
      ),
      section(
        'Partial wins and campaign handoff',
        [
          [
            'Open Puma’s Training essentials.',
            'The brand confirmed ₹2,50,000. Isha accepted ₹1,50,000 and Yash has ₹1,00,000 pending. The demo counts only the accepted amount in results.',
          ],
          [
            'Create the campaign.',
            'Only Isha should transfer. Accept Yash and update the same campaign once. If he declines, the accepted total stays at ₹1,50,000. No creator should transfer twice.',
          ],
          [
            'Before launch.',
            'Agree the revenue definition with Finance. Use a stable campaign ID and record which creator IDs the delivery system accepted so retries cannot duplicate work.',
          ],
        ],
        [
          testLink('Review partial win', (event) => {
            openDeal('d9');
          }),
        ],
      ),
      section('Production checks beyond this demo', [
        [
          'Connect real services.',
          'Replace sample lookups, contact verification, email, replies, meeting records and campaign transfers with authenticated integrations. Log the actor, timestamp and result of each change.',
        ],
        [
          'Handle failure.',
          'Distinguish a failed lookup from an empty result. Keep the draft after delivery failure. Retry without sending twice, and leave the deal at its prior stage until success.',
        ],
        [
          'Test concurrent edits.',
          'If a teammate changes a contact or shortlist during review, show the updated record and ask the sender to review again. Recheck opt-outs immediately before delivery.',
        ],
      ]),
    ];
    drawer(
      'Developer notes',
      <div
        className={'stack'}
        style={{
          lineHeight: '1.6',
        }}
      >
        {'\n      '}
        <div className={'between wrap'}>
          <button
            className={'link'}
            onClick={(event) => {
              demoGuide();
            }}
          >
            {ic('arrow-left', 15)}
            {' Demo guide'}
          </button>
          <span className={'tag'}>
            {esc(S.role)}
            {' view'}
          </span>
        </div>
        {'\n      '}
        <div className={'notice'}>
          {'Sample data · 23 Dec 2026'}
          <br />
          {
            'Changes stay in this browser. No external messages, invitations or campaigns are created. Use fictional details. Reset sample data in the Demo guide to repeat these checks.'
          }
        </div>
        {'\n      '}
        <div>{elements(notes)}</div>
        {'\n    '}
      </div>,
      590,
    );
  }
  return {
    handoffNotes,
  };
})();
export { handoffNotes };
