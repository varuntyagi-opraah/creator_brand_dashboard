import readMarket from 'virtual:opraah-market';
import portraits from '../data/creator-portraits.json';
import { brandMarkFor } from '../lib/brand-marks.js';
import { indexPromotions, groupPromotions, roster, dateRange } from '../lib/opportunities.js';

const unpack = ({ fields, rows }) =>
  rows.map((row) => Object.fromEntries(fields.map((key, i) => [key, row[i]])));
const display = (name) => name.replace(/(^|\s)\p{Ll}/gu, (letter) => letter.toUpperCase());
const formatCount = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });
const idFor = (value) => encodeURIComponent(value);
const byDate = (date, latest) => Math.round((Date.parse(latest) - Date.parse(date)) / 86400000);

function postList(brand, latest) {
  return brand.posts.map(post => ({
    ...post,
    ago: byDate(post.date, latest),
    title:
      post.platform === 'Instagram'
        ? post.title === 'reel'
          ? 'Instagram Reel'
          : 'Instagram post'
        : post.title,
    views: post.metric == null ? '—' : formatCount.format(post.metric),
    tier: post.tier.replaceAll('_', ' '),
    metricLabel: post.platform === 'Instagram' ? 'likes' : 'views',
  }));
}

export function liveRecords() {
  const snapshot = readMarket();
  const promotions = indexPromotions(unpack(snapshot.posts), unpack(snapshot.brands), snapshot.rosterEvidence);
  const latest = promotions[0].post.date;
  const all = groupPromotions(promotions, promotions.at(-1).post.date, latest, '');
  const creators = roster.map((person) => {
    const handle = person.instagram?.split('/').filter(Boolean).at(-1)?.toLowerCase();
    const portrait = portraits[handle];
    const platforms = [person.instagram && 'Instagram', person.youtube && 'YouTube'].filter(Boolean);
    return {
      id: idFor(handle || person.youtube || person.name),
      name: display(person.name),
      originalName: person.name,
      face: portrait?.image || '',
      language: '',
      city: '',
      platform: platforms.join(' / '),
      platforms,
      niche: person.category.split(';')[0],
      focus: person.category,
      idea: person.tags || person.category,
      past: person.sponsorships.map((s) => s.brand),
      instagram: person.instagram,
      youtube: person.youtube,
      followers: '—',
      views: '—',
      engagement: '—',
      rate: null,
    };
  });
  const creatorIds = new Map(creators.map((c) => [c.originalName, c.id]));
  let windowBrands = new Map();
  const matchesByGroup = new WeakMap();
  function matchesFor(brand) {
    const group = windowBrands.get(brand.id) || brand;
    let matches = matchesByGroup.get(group);
    if (!matches) {
      const recommendations = new Map(group.recommendations.map(match => [creatorIds.get(match.name), match]));
      matches = { recommendations, ids: [...recommendations.keys()], angle: group.recommendations[0]?.target };
      matchesByGroup.set(group, matches);
    }
    return matches;
  }
  const brands = all.map((brand) => ({
    id: idFor(brand.id),
    key: brand.id,
    name: brand.name,
    mark: brandMarkFor(brand.name),
    product: brand.category || brand.sector || brand.name,
    category: brand.category || brand.sector || 'Unclassified',
    history: brand.past ? 'Past' : 'New',
    collaborations: brand.history,
    posts: postList(brand, latest),
    get ids() { return matchesFor(brand).ids; },
    get recommendations() { return matchesFor(brand).recommendations; },
    get angle() { return matchesFor(brand).angle || this.category; },
  }));
  const byId = new Map(brands.map((brand) => [brand.id, brand]));
  const byCreator = new Map(creators.map((c) => [c.id, c]));
  let active = '';
  function setWindow(days, platform) {
    const key = days + '/' + platform;
    if (key === active) return;
    active = key;
    const range = dateRange(latest, days);
    if (platform === 'All platforms' && range[0] <= promotions.at(-1).post.date) {
      windowBrands = new Map();
    } else {
      const groups = groupPromotions(promotions, ...range, platform === 'All platforms' ? '' : platform);
      windowBrands = new Map(groups.map(group => [group.id, group]));
    }
  }
  return { brands, creators, latest, byId, byCreator, setWindow };
}
