import { liveRecords } from './live.js';
import { researchDays, researchStart } from '../lib/opportunities.js';

import { demo, historical, researchView } from './routes.js';

const market = demo || historical || researchView ? null : liveRecords();
const defaultDays = market ? researchDays(market.latest) : 30;
const incoming = new URLSearchParams(location.search);
const activePeriod = Number(incoming.get('days'));
const periodOptions = market ? [defaultDays, 7, 30, 90] : [7, 30, 90];
const initialDays = periodOptions.includes(activePeriod) ? activePeriod : defaultDays;
const initialPlatform = ['YouTube', 'Instagram'].includes(incoming.get('platform')) ? incoming.get('platform') : 'All platforms';
const startLabel = new Date(researchStart).toLocaleDateString('en-GB', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
});
function periodLabel(days) {
  return market && days === defaultDays ? 'Since ' + startLabel : 'Last ' + days + ' days';
}
const today = demo ? '2026-12-23' : new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' }),
  plus = (n) => new Date(Date.parse(today) + n * 86400000).toISOString().slice(0, 10);
const owners = demo
    ? ['Abhisar', 'Meera', 'Rohan', 'Priya']
    : ['Opraah sales', 'Partnerships', 'Talent team'],
  stages = [
    'Qualified',
    'Contacted',
    'In discussion',
    'Brief received',
    'Proposal sent',
    'Negotiation',
    'Won',
    'Lost',
    'Nurturing',
  ];
const sampleCreators = [
  [
    'Aarav Mehta',
    0,
    'Hindi',
    'YouTube',
    'Tech',
    '1.2M',
    '480K',
    '4.7%',
    120000,
    'Tests everyday tech on a noisy metro commute.',
    'Delhi NCR',
    'Gadgets',
    ['Realme', 'Croma'],
  ],
  [
    'Nisha Rao',
    1,
    'Hinglish',
    'Instagram',
    'Tech',
    '840K',
    '325K',
    '5.8%',
    90000,
    'Compares features in short, real-world café tests.',
    'Mumbai',
    'Reviews',
    ['Noise', 'Vivo'],
  ],
  [
    'Kabir Sethi',
    2,
    'Hindi',
    'YouTube',
    'Gaming',
    '2.4M',
    '810K',
    '6.2%',
    200000,
    'Runs mobile gaming and latency tests with viewers.',
    'Delhi NCR',
    'Gaming',
    ['Asus', 'Logitech'],
  ],
  [
    'Isha Kapoor',
    7,
    'English',
    'Instagram',
    'Fashion',
    '620K',
    '184K',
    '4.2%',
    65000,
    'Styles a single wardrobe piece for three occasions.',
    'Mumbai',
    'Styling',
    ['AJIO', 'H&M'],
  ],
  [
    'Yash Patel',
    8,
    'Hinglish',
    'Instagram',
    'Fitness',
    '910K',
    '290K',
    '4.9%',
    85000,
    'Puts gear through a weekend running challenge.',
    'Bengaluru',
    'Training',
    ['Puma', 'Cult'],
  ],
  [
    'Arjun Dev',
    9,
    'Hindi',
    'YouTube',
    'Food',
    '1.8M',
    '530K',
    '5.3%',
    145000,
    'Builds a family meal on a fixed budget.',
    'Jaipur',
    'Cooking',
    ['Zomato', 'Amul'],
  ],
  [
    'Tara Bose',
    10,
    'English',
    'Instagram',
    'Beauty',
    '440K',
    '156K',
    '6.9%',
    54000,
    'Explains ingredients during a morning routine.',
    'Kolkata',
    'Skincare',
    ['Plum', 'Plix'],
  ],
  [
    'Rahul Sen',
    11,
    'Hindi',
    'Instagram',
    'Lifestyle',
    '773K',
    '211K',
    '3.8%',
    68000,
    'Films quick routines from workday to weekend.',
    'Delhi NCR',
    'Everyday life',
    ['Myntra', 'Cult'],
  ],
  [
    'Aanya Shah',
    12,
    'Hinglish',
    'YouTube',
    'Beauty',
    '1M',
    '304K',
    '5.2%',
    110000,
    'Compares two products after a week of use.',
    'Pune',
    'Beauty reviews',
    ['Nykaa', 'Dot & Key'],
  ],
  [
    'Veer Kumar',
    16,
    'Hinglish',
    'Instagram',
    'Tech',
    '960K',
    '319K',
    '5.1%',
    120000,
    'Reviews smart gadgets for Indian commuters.',
    'Mumbai',
    'Smart devices',
    ['Sony', 'Samsung'],
  ],
  [
    'Ravi Jain',
    18,
    'English',
    'YouTube',
    'Food',
    '550K',
    '165K',
    '4.8%',
    72000,
    'Cooks one-pot dinners for young professionals.',
    'Bengaluru',
    'Food',
    ['Dunzo', 'ITC'],
  ],
].map(
  (
    [name, face, language, platform, niche, followers, views, engagement, rate, idea, city, focus, past],
    i,
  ) => ({
    id: 'c' + i,
    name,
    face,
    language,
    platform,
    niche,
    followers,
    views,
    engagement,
    rate,
    idea,
    city,
    focus,
    past,
  }),
);
const sampleBrands = [
  [
    'boat',
    'boAt',
    'Audio',
    'Headphones',
    12,
    8,
    5,
    1,
    [0, 1, 2, 9],
    [1, 2, 3, 0],
    'Hindi headphone reviews and short mic tests',
    'New',
  ],
  [
    'myntra',
    'Myntra',
    'Fashion',
    'Winter collection',
    10,
    7,
    8,
    2,
    [3, 7, 4],
    [6, 7, 8],
    'Winter styling and affordable outfit ideas',
    'Active',
  ],
  [
    'swiggy',
    'Swiggy',
    'Food delivery',
    'Weekend offers',
    9,
    6,
    4,
    2,
    [5, 10, 7],
    [10, 11, 12],
    'Weekend food challenges and group orders',
    'Active',
  ],
  [
    'minimalist',
    'Minimalist',
    'Skincare',
    'Sunscreen',
    8,
    5,
    4,
    3,
    [6, 8, 7],
    [14, 15, 16],
    'Daily routines and product education',
    'New',
  ],
  [
    'puma',
    'Puma',
    'Sportswear',
    'Running shoes',
    5,
    5,
    9,
    4,
    [4, 3, 7],
    [18, 19, 7],
    'City runs and performance wear',
    'Past',
  ],
  [
    'blinkit',
    'Blinkit',
    'Grocery',
    'New Year campaign',
    5,
    4,
    3,
    5,
    [10, 5, 7],
    [13, 11, 10],
    'Quick recipes and last-minute hosting',
    'New',
  ],
  [
    'oneplus',
    'OnePlus',
    'Technology',
    'Phone reviews',
    5,
    3,
    2,
    6,
    [2, 0, 1, 9],
    [20, 21, 9],
    'Camera comparisons and gaming performance',
    'New',
  ],
  [
    'samsung',
    'Samsung',
    'Technology',
    'Galaxy camera',
    7,
    5,
    4,
    3,
    [0, 1, 2],
    [18, 19, 20],
    'Fitness tracking and Galaxy camera tests',
    'Past',
  ],
  [
    'amazon',
    'Amazon',
    'Retail',
    'Festival picks',
    6,
    5,
    3,
    4,
    [3, 7, 1],
    [13, 17, 21],
    'Affordable product roundups and deal guides',
    'New',
  ],
  [
    'netflix',
    'Netflix',
    'Entertainment',
    'Series launch',
    5,
    4,
    2,
    5,
    [2, 7],
    [9, 0, 10],
    'Watch parties and gaming crossovers',
    'New',
  ],
  [
    'google',
    'Google',
    'Technology',
    'Pixel series',
    5,
    4,
    2,
    5,
    [0, 1, 2],
    [21, 20, 9],
    'Mobile photography in everyday situations',
    'New',
  ],
  [
    'openai',
    'OpenAI',
    'Technology',
    'Creator tools',
    3,
    3,
    2,
    7,
    [],
    [21, 20, 9],
    'Education tutorials in regional languages',
    'New',
  ],
  [
    'noise',
    'Noise',
    'Wearables',
    'Smartwatches',
    4,
    3,
    6,
    8,
    [4, 1, 0, 9],
    [17, 18, 20],
    'Daily step tests and smartwatch comparisons',
    'Past',
  ],
].map(([id, name, category, product, posts, count, prev, ago, ids, photos, angle, history]) => ({
  id,
  name,
  category,
  product,
  posts,
  count,
  prev,
  ago,
  ids: ids.map((n) => 'c' + n),
  photos,
  angle,
  history,
}));
const creators = demo ? sampleCreators : (market?.creators ?? []);
const brands = demo ? sampleBrands : (market?.brands ?? []);
const B = (id) => (demo ? brands.find((b) => b.id === id) : market.byId.get(id)),
  C = (id) => (demo ? creators.find((c) => c.id === id) : market.byCreator.get(id)),
  D = (id) => S.deals.find((d) => d.id === id),
  K = (id) => S.contacts.find((c) => c.id === id);
function conflict(b, id) {
  if (!demo) return '';
  return id === 'c9' && ['boat', 'noise'].includes(b)
    ? 'Sony audio and wearables exclusivity through 31 Jan 2027'
    : id === 'c7' && b === 'minimalist'
      ? 'Unavailable until 15 Feb 2027'
      : '';
}
const matches = (b) =>
  B(b)
    .ids.filter((id) => !conflict(b, id))
    .map(C);
const evidence = (b) =>
  !demo
    ? b.posts
    : Array.from(
        {
          length: b.posts + b.prev + 3,
        },
        (_, i) => {
          let j = i % b.count,
            k =
              i < b.posts
                ? b.ago + Math.floor((i * (29 - b.ago)) / b.posts)
                : i < b.posts + b.prev
                  ? 31 + Math.floor(((i - b.posts) * 28) / b.prev)
                  : 64 + (i - b.posts - b.prev) * 8;
          let names = [
            'Dev Khanna',
            'Siya Das',
            'Ishaan Kapoor',
            'Nitin Joshi',
            'Ridhi Rao',
            'Mira Kumar',
            'Vishal Dev',
            'Sarah Paul',
          ];
          let p = b.photos[j % b.photos.length],
            v = [
              'Headphone commute test',
              'Everyday audio comparison',
              'Earbud mic test',
              'Noise isolation',
              'Wireless review',
              'Studio sound check',
              'Winter outfit edit',
              'Streetwear essentials',
              'One jacket, three looks',
              'Gaming setup tour',
              'Weekend pizza night',
              'Dinner in minutes',
              'Weekend delivery challenge',
              'Grocery haul',
              'Serum routine',
              'What is in my skincare kit?',
              'Sunscreen in the city',
              'A week with a smartwatch',
              'Morning 5K',
              'Running shoe test',
              'Camera test',
              'A day of vlogging',
            ][p];
          if (b.id === 'samsung')
            v = ['Galaxy Watch on a morning run', 'Galaxy slow-motion test', 'Galaxy camera test'][j % 3];
          if (b.id === 'myntra' || b.id === 'minimalist' || b.id === 'amazon')
            names = [
              'Siya Das',
              'Ishaan Kapoor',
              'Ridhi Rao',
              'Mira Kumar',
              'Nitin Joshi',
              'Sarah Paul',
              'Anika Suri',
            ];
          return {
            name: names[j],
            title: v,
            p,
            ago: k,
            date: plus(-k),
            platform:
              j % 3 === 1 || (!j && ['myntra', 'minimalist', 'puma'].includes(b.id))
                ? 'Instagram'
                : 'YouTube',
            views: 128 + ((i * 97 + b.posts * 19) % 701) + 'K',
          };
        },
      );
function initialState() {
  if (!demo) return { role: 'Sales', contacts: [], deals: [], messages: [], drafts: [], lists: [] };
  const contacts = [
    ['boat', 'Riya Malhotra', 'Head of Influencer Marketing', 3, 'Verified', 'Meera'],
    ['boat', 'Kunal Sharma', 'Marketing Director', 4, 'Verified'],
    ['boat', 'Ananya Sen', 'Account Director · North Agency', 5, 'Verified', '', 'Agency'],
    ['myntra', 'Priya Jain', 'Partnerships Lead', 13, 'Verified'],
    ['swiggy', 'Nikhil Rao', 'Brand Manager', 14, 'Verified'],
    ['minimalist', 'Kavya Shah', 'Influencer Partnerships', 17, 'Opted out'],
    ['puma', 'Rohan Kapoor', 'Marketing Director', 15, 'Verified'],
    ['blinkit', 'Tara Roy', 'Brand Partnerships', 5, 'Verified'],
    ['noise', 'Ishita Das', 'Brand Manager', 13, 'Verified'],
    ['oneplus', 'Sumit Verma', 'Account Manager', 4, 'Unverified'],
    ['swiggy', 'Dev Yadav', 'Marketing Head', 15, 'Bounced'],
  ].map(([brand, name, role, face, status, intro = '', type = 'Brand'], i) => ({
    id: 'k' + (i + 1),
    brand,
    name,
    role,
    face,
    status,
    intro,
    type,
    email: name.split(' ')[0].toLowerCase() + '@example.com',
    source: ['Opraah contacts', 'Company website', 'Past campaign'][i % 3],
    verified: status === 'Verified' ? plus(-5 - i) : '',
  }));
  const deals = [
    ['myntra', 'Winter collection', 0, 1, 0, [3, 7], 4, 'Draft pitch', 0],
    ['oneplus', 'Phone reviews', 0, 0, 0, [0, 2], 0, 'Verify contact', 1],
    ['boat', 'Gaming speakers', 4, 2, 350000, [2], 2, 'Review terms', 5],
    ['swiggy', 'Weekend offers', 1, 2, 0, [5, 10], 5, 'Follow up', -1],
    ['minimalist', 'Sunscreen', 1, 3, 0, [6], 6, 'Find another contact', 1],
    ['puma', 'Running shoes', 3, 1, 280000, [4, 7], 7, 'Send shortlist', 0],
    ['blinkit', 'New Year campaign', 3, 0, 180000, [10, 5], 8, 'Confirm rates', 1],
    ['noise', 'Smartwatches', 5, 3, 310000, [0, 4], 9, 'Call buyer', 1],
    ['puma', 'Training essentials', 6, 1, 250000, [3, 4], 7, 'Confirm creators', 1],
    ['myntra', 'Festive edit', 7, 2, 190000, [3], 4, '', -4],
    ['swiggy', 'Office lunches', 8, 3, 150000, [5], 5, 'Revisit in January', 14],
    ['noise', 'Workout series', 2, 0, 145000, [4], 9, 'Book a call', 0],
  ].map(([brand, title, s, o, value, cs, k, next, due], i) => {
    const d = {
      id: 'd' + (i + 1),
      brand,
      title,
      stage: stages[s],
      owner: owners[o],
      value: value || null,
      creators: cs.map((j) => 'c' + j),
      contact: k ? 'k' + k : '',
      next,
      due: plus(due),
      log: [
        {
          date: plus(-12 - i),
          text: 'Opportunity created by ' + owners[o],
        },
        {
          date: plus(-3),
          text: stages[s] + ' · ' + (next || 'Closed'),
        },
      ],
    };
    if (s >= 3 && s <= 7)
      d.brief =
        'Plan a launch for ' +
        title.toLowerCase() +
        '. Two creator-led videos for Indian audiences aged 18–34. First cut due 15 Jan.';
    if (s >= 4 && s <= 7) d.proposal = 'Two integrations plus 30 days of digital usage rights.';
    if (s === 6) {
      d.outcome = {
        c3: {
          status: 'Accepted',
          amount: 150000,
        },
        c4: {
          status: 'Pending',
          amount: 100000,
        },
      };
      d.recognized = 150000;
    }
    if (s === 7) d.reason = 'Budget moved to a different channel';
    return d;
  });
  const messages = [];
  for (let d of deals.filter((d) => d.contact && d.stage !== 'Qualified')) {
    let k = contacts.find((c) => c.id === d.contact),
      b = B(d.brand);
    const m = {
      id: 'm' + d.id,
      deal: d.id,
      contact: d.contact,
      subject: b.name + ' · ' + d.title,
      body:
        'Hi ' +
        k.name.split(' ')[0] +
        ',\n\nWould you be open to a creator collaboration for ' +
        d.title.toLowerCase() +
        '? We’d love to share a concept with ' +
        C(d.creators[0]).name +
        '.\n\nBest,\n' +
        d.owner,
      date: plus(-7),
      incoming: false,
    };
    messages.push(m);
    if (d.stage !== 'Contacted')
      messages.push({
        ...m,
        incoming: true,
        id: m.id + 'r',
        date: plus(d.id === 'd12' ? 0 : -3),
        unread: ['d12', 'd6'].includes(d.id),
        body:
          d.stage === 'Lost'
            ? 'We’re pausing this activity due to a change in budget.'
            : d.stage === 'Won'
              ? 'The campaign is confirmed. Please check creator availability.'
              : d.stage === 'Nurturing'
                ? 'Let’s connect again in January.'
                : d.brief || 'Could we discuss the concept this week? Please send some time options.',
      });
  }
  return {
    role: 'Sales',
    contacts,
    deals,
    messages,
    drafts: [],
    lists: [
      {
        id: 'l1',
        brand: 'puma',
        title: 'Fitness launch',
        creators: ['c4', 'c7'],
      },
      {
        id: 'l2',
        brand: 'myntra',
        title: 'Winter styling',
        creators: ['c3', 'c7'],
      },
    ],
  };
}
const STORE = demo ? 'opraah.brandstudio.product.3' : 'opraah.brandstudio.workspace.v1';
let S = initialState();
try {
  let s = JSON.parse(localStorage.getItem(STORE));
  if (s && s.deals) {
    S = s;
    if (!S.quoteFormat) {
      // Earlier forms stored a blank quote as zero.
      for (const deal of S.deals) if (deal.value === 0) deal.value = null;
    }
  }
  S.quoteFormat = 1;
} catch {}
function save() {
  try {
    localStorage.setItem(STORE, JSON.stringify(S));
  } catch {}
}
function logDeal(d, text) {
  d.log.push({
    date: today,
    text,
  });
  save();
}
const fitCopy = {
  boat: [
    'A Hindi YouTube commute test shows how the headphones handle noise on the metro.',
    'A café mic comparison turns an audio feature into a short, repeatable Reel.',
    'A mobile gaming test puts wireless audio latency on screen.',
  ],
  myntra: [
    'Three ways to style one jacket match the brand’s short-format winter edits.',
    'A workday-to-weekend Reel shows one outfit in two settings.',
    'A training-to-streetwear transition introduces the collection to runners.',
  ],
  swiggy: [
    'A fixed-budget dinner challenge puts weekend offers to the test.',
    'A cook-or-order video compares cost and convenience.',
    'A friends’ game night gives group ordering a natural setting.',
  ],
  minimalist: [
    'An ingredient breakdown fits the brand’s educational routine videos.',
    'A seven-day sunscreen diary can show texture across everyday use.',
  ],
  puma: [
    'A 5K route test shows how the shoes feel on city streets.',
    'A styling Reel pairs the running range with three everyday looks.',
    'A morning-to-evening story shows one pair across work and exercise.',
  ],
  blinkit: [
    'A last-minute dinner video uses a single grocery order.',
    'A budget hosting challenge demonstrates quick grocery top-ups.',
    'A weekend party checklist makes an easy short video.',
  ],
  oneplus: [
    'Frame-rate testing matches the brand’s focus on mobile gaming.',
    'A Hindi comparison of two phone cameras under everyday lighting.',
    'A low-light café test shows what changes in the new camera.',
    'A commute test shows battery use with maps and music.',
  ],
  samsung: [
    'A low-light camera test on the evening commute.',
    'One scene shot two ways makes an easy camera comparison Reel.',
    'A gaming session demonstrates frame rate and battery drain.',
  ],
  amazon: [
    'Build three outfits from a single festival shopping list.',
    'A work-to-weekend shopping edit for everyday essentials.',
    'Compare three budget gadgets during the sale.',
  ],
  netflix: [
    'Host a spoiler-free gaming challenge themed around a new series.',
    'Build a weekend watch-party Reel around the premiere.',
  ],
  google: [
    'Show a point-and-shoot street photography comparison.',
    'A day in the city filmed on one phone in vertical video.',
    'Test the phone as a portable gaming and streaming setup.',
  ],
  noise: [
    'Track a morning run and compare pace on the watch.',
    'A short Reel shows the watch in three situations.',
    'A Hindi review tracks real-world battery use over a week.',
  ],
};
function pitchIdea(bid, c) {
  if (!demo) return B(bid).recommendations.get(c.id)?.label || c.focus;
  return fitCopy[bid]?.[B(bid).ids.indexOf(c.id)] || c.idea;
}
function historyStatus(b) {
  if (!demo && !S.deals.some((d) => d.brand === b.id && d.stage === 'Won')) {
    return b.history === 'Past' ? 'Past collaboration' : 'No past work recorded';
  }
  return S.deals.some((d) => d.brand === b.id && d.stage === 'Won')
    ? 'Existing client'
    : b.history === 'New'
      ? 'No past deal recorded'
      : b.history === 'Past'
        ? 'Past client'
        : 'Existing client';
}
export {
  demo,
  market,
  initialDays,
  initialPlatform,
  defaultDays,
  periodOptions,
  periodLabel,
  today,
  plus,
  owners,
  stages,
  creators,
  brands,
  B,
  C,
  D,
  K,
  conflict,
  matches,
  evidence,
  initialState,
  STORE,
  S,
  save,
  logDeal,
  fitCopy,
  pitchIdea,
  historyStatus,
};
