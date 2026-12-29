import portfolio from '../data/portfolio.json';
import { brandKey, classifyBrand } from './brand-categories.js';
import { recommendCreators } from './creator-recommendations.js';

const normalized = name => name.normalize('NFKD').replace(/\p{M}/gu, '').trim().toLowerCase();
const historyByBrand = new Map(portfolio.partners.map(name => [normalized(name), portfolio.history[name]]));
export const roster = portfolio.creators;
export function rosterId(person) {
  const handle = person.instagram?.split('/').filter(Boolean).at(-1)?.toLowerCase();
  return encodeURIComponent(handle || person.youtube || person.name);
}
export const researchStart = '2026-04-01';

export function researchDays(end) {
  return (Date.parse(end) - Date.parse(researchStart)) / 86400000 + 1;
}

// The audited YouTube posts identify Saffola oil and oats, Internxt cloud
// storage and Korea Tourism Organization travel promotions.
const reviewedCategories = new Map([
  ['YouTube/saffola', 'Food & beverage'],
  ['YouTube/internxt', 'AI & software'],
  ['YouTube/korea tourism organization', 'Travel & mobility'],
]);

// Reels and shared post links can point to the same platform media ID.
function mediaKey(post) {
  const match = post.platform === 'Instagram'
    ? post.url.match(/instagram\.com\/(?:p|tv|reel)\/([\w-]+)/i)
    : post.url.match(/(?:[?&]v=|youtu\.be\/|\/(?:shorts|live|embed)\/)([\w-]{11})(?:[/?&#]|$)/i);
  return match ? post.platform + '/' + match[1] : post.url;
}

export function needsBrandReview(name) {
  return /^(?:multi-brand\s*-|scrap collection service$|unnamed|unknown brand)|\b(?:multi-brand routine|not a product demo|first-paid-collab announcement)\b/i.test(name.trim());
}

export function indexPromotions(posts, brands, rosterEvidence = []) {
  const catalog = new Map();
  const brandNames = new Map();
  for (const original of brands) {
    const key = original.platform + '/' + normalized(original.name);
    const category = reviewedCategories.get(key);
    catalog.set(key, classifyBrand(category ? { ...original, category, sector: category } : original));
    const alias = brandKey(original.name);
    const names = brandNames.get(alias) || new Set();
    names.add(normalized(original.name));
    brandNames.set(alias, names);
  }

  const promotions = new Map();
  function add(id, brand, post) {
    if (needsBrandReview(brand.name)) return;
    const key = id + '/' + mediaKey(post);
    let record = promotions.get(key);
    if (!record) {
      record = { id, brand, post: { ...post, accounts: new Set() }, names: new Set() };
      promotions.set(key, record);
    }
    record.post.accounts.add(post.accountKey);
    record.names.add(post.name);
  }

  for (const post of posts) {
    if (!post.ranked || post.grade !== 'A') continue;
    for (const name of post.brand.split(';')) {
      const id = normalized(name);
      const brand = catalog.get(post.platform + '/' + id);
      if (brand?.thirdParty) add(id, brand, post);
    }
  }
  for (const proof of rosterEvidence) {
    const key = brandKey(proof.brand);
    const names = brandNames.get(key);
    const id = names?.size === 1 ? names.values().next().value : normalized(proof.brand);
    const brand = catalog.get(proof.platform + '/' + id) || classifyBrand({
      name: proof.brand, sector: proof.sector,
    });
    add(id, brand, {
      ...proof, brand: brand.name, grade: 'A', ranked: true, identity: 'Verified',
      tier: 'disclosed collaboration', metric: null, comments: null, detail: '', reason: '',
    });
  }
  return Array.from(promotions.values(), ({ id, brand, post, names }) => ({
    id, brand, post: { ...post, name: [...names].join(', ') },
  })).sort((a, b) => b.post.date.localeCompare(a.post.date));
}

export function groupPromotions(promotions, start, end, platform) {
  const grouped = new Map();
  for (const { id, post, brand } of promotions) {
    if (post.date < start || post.date > end || (platform && post.platform !== platform)) continue;
    if (!grouped.has(id)) {
      const history = historyByBrand.get(id) || [];
      const past = history.length > 0;
      grouped.set(id, {
        id, past, history, name: brand.name, sector: brand.sector, category: brand.category,
        contact: past ? 'Opraah account team' : 'Brand partnerships team',
        latest: post.date, platforms: new Set(), creators: new Set(), urls: new Set(), posts: [],
      });
    }
    const item = grouped.get(id);
    item.platforms.add(post.platform);
    for (const account of post.accounts) item.creators.add(account);
    item.urls.add(post.url);
    item.posts.push(post);
    if (!item.sector) item.sector = brand.sector;
    if (!item.category) item.category = brand.category;
  }
  const results = Array.from(grouped.values(), item => ({
    ...item, accounts: item.creators.size, count: item.urls.size,
  })).sort((a, b) => b.accounts - a.accounts || b.count - a.count || b.latest.localeCompare(a.latest)
    || a.name.localeCompare(b.name));
  return results.map(item => {
    let recommendations;
    return {
      ...item,
      get recommendations() { return recommendations ??= recommendCreators(item); },
      get pitch() { return this.recommendations[0]?.name || ''; },
    };
  });
}

export function dateRange(end, days) {
  const start = new Date(end + 'T00:00:00Z');
  start.setUTCDate(start.getUTCDate() - days + 1);
  return [start.toISOString().slice(0, 10), end];
}

export function draftFor(brand, creator) {
  if (needsBrandReview(brand.name)) throw new Error('Review the brand before drafting.');
  const subject = creator || 'a creator from our roster';
  const category = brand.sector ? brand.sector.toLowerCase() : 'creator';
  if (brand.past) {
    return 'Hi team,\n\nCould you introduce me to the person handling creator partnerships at ' + brand.name
      + '? I’d like to propose ' + subject + ' for their next ' + category
      + ' campaign. Please let me know who owns the relationship and whether a brief is open.\n\nThanks!';
  }
  return 'Hi ' + brand.name + ' team,\n\nI’m reaching out from Opraah. I noticed your recent work with creators on '
    + [...brand.platforms].join(' and ') + ' and wanted to introduce ' + subject
    + ' for an upcoming campaign.\n\nWould you be open to a short concept and creator profile tailored to your next brief?\n\nBest,\nOpraah';
}

