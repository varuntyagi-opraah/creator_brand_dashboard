import portfolio from '../data/portfolio.json';

const brandKey = name => name.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const labelKey = label => label.trim().toLowerCase().replace(/[’‘]/g, "'");
const define = (name, group, aliases, niches, tags, broad = false) =>
  ({ name, group, aliases: [name, ...aliases], niches, tags, broad });

// Product categories take precedence over broad industries. The groups allow
// relevant adjacent sponsorships while keeping unrelated niches distinct.
const topics = [
  define('Skincare', 'Beauty', ['Luxury beauty'], ['Beauty', 'Grooming'], /skincare|skin care|dermatolog|skin routines?|skin products?|acne/i),
  define('Makeup & cosmetics', 'Beauty', ['Makeup', 'Cosmetics'], ['Beauty'], /makeup|cosmetics|beauty tutorials?|grwm/i),
  define('Haircare', 'Beauty', ['Professional haircare', 'Haircare devices'], ['Beauty', 'Grooming'], /haircare|hair care|hairstyl|hair styl|hair dryer|hair straight|hair curler|airwrap|hair routines?|salon/i),
  define('Body care & soap', 'Beauty', ['Soap', 'Soap / personal care'], ['Beauty', 'Grooming'], /bodycare|body care|body wash|soap|body lotion|skin care/i),
  define('Oral care', 'Beauty', [], ['Grooming', 'Health'], /oral care|dental|toothpaste|dentist/i),
  define('Feminine hygiene', 'Beauty', [], ['Beauty', 'Health'], /feminine hygiene|period care|menstrual|intimate hygiene/i),
  define("Men's grooming", 'Beauty', [], ['Grooming', "Men's fashion"], /grooming|shaving|beard|men's skincare/i),
  define('Personal care & hygiene', 'Beauty', ['Personal care', 'Ayurvedic personal care'], ['Beauty', 'Grooming'], /grooming|hygiene|bodycare|body care|skincare|dermatolog/i),
  define('Fragrance', 'Beauty', ['Perfume'], ['Beauty', 'Grooming'], /fragrance|perfume|cologne/i),
  define('Beauty', 'Beauty', ['Beauty & personal care', 'Beauty retail', 'Beauty services'], ['Beauty', 'Grooming'], /beauty|skincare|makeup|grooming|grwm|haircare|dermatolog/i, true),
  define('Smartphones', 'Technology', ['Mobile phones'], ['Technology & AI'], /smartphone|mobile phones?|gadgets|tech reviews?|phone reviews?/i),
  define('Laptops & PC', 'Technology', ['Computers', 'Computer hardware'], ['Technology & AI', 'Gaming'], /laptops?|pc builds?|computers?|gadgets|tech reviews?/i),
  define('Audio & wearables', 'Technology', ['Audio', 'Wearables'], ['Technology & AI'], /headphones?|earbuds?|audio reviews?|wearables?|smartwatches?|gadgets/i),
  define('AI & software', 'Technology', ['Software', 'Software / digital services', 'Digital services', 'Internet services'], ['Technology & AI'], /ai tools?|ai tutorials?|coding|software|app reviews?|technology/i),
  define('Telecom', 'Technology', ['Mobile / broadband services', 'Mobile services', 'Broadband services'], ['Technology & AI'], /telecom|mobile networks?|gadgets|technology/i),
  define('Consumer electronics', 'Technology', ['Electronics', 'Technology', 'Electronics retail', 'Consumer electronics / entertainment'], ['Technology & AI'], /gadgets|tech reviews?|electronics|technology/i, true),
  define('Gaming', 'Gaming', ['Mobile game', 'Esports', 'Real-money gaming & trading'], ['Gaming', 'Esports', 'Live streaming'], /gameplay|gaming|esports|streaming games/i),
  define('Fashion & apparel', 'Fashion', ['Clothing', 'Accessories', 'Clothing / accessories', 'Fashion e-commerce', 'Footwear & bags', 'Eyewear'], ['Fashion', "Men's fashion", 'Modelling', 'Sneakers & Streetwear'], /fashion|outfits?|styling|streetwear|ootd|lookbooks?/i),
  define('Jewellery & watches', 'Fashion', ['Jewellery'], ['Fashion', "Men's fashion", 'Modelling'], /jewellery|jewelry|watches|styling|accessories/i),
  define('Food & beverage', 'Food', ['Packaged foods', 'Beverages', 'Food services', 'Food & entertainment', 'Instant noodles', 'Chocolate', 'Tea'], ['Food'], /food reviews?|recipes?|cooking|foodie|restaurant reviews?|food vlogs?/i),
  define('Sport & fitness equipment', 'Health', ['Sportswear', 'Sporting goods'], ['Fitness', 'Cricket', 'Sports'], /fitness|sportswear|training|workouts?|cricket|sports gear/i),
  define('Energy', 'Energy', [], ['Technology & AI'], /solar energy|solar panels?|renewable energy|electricity/i),
  define('Health drinks', 'Health', ['Health drink', 'Energy drinks'], ['Fitness', 'Sports', 'Cricket', 'Health'], /fitness|workouts?|sports|nutrition/i),
  define('Health & supplements', 'Health', ['Health & wellness', 'Nutrition', 'Fitness apps'], ['Health', 'Fitness', 'Sports'], /health|fitness|nutrition|workouts?|wellness|diet/i),
  define('Healthcare', 'Health', ['Hospitals', 'Health services'], ['Health'], /doctor|medical|health advice|dermatolog|health education/i),
  define('Fintech & insurance', 'Finance', ['Finance', 'Financial services', 'Payments', 'Insurance marketplace'], ['Business & Finance'], /finance|investing|personal finance|financial literacy|money management|tax/i),
  define('Education', 'Education', [], ['Education', 'Career'], /education|students|career|learning|study tips|exam prep|tutorials/i),
  define('Travel & mobility', 'Travel', ['Travel & hospitality', 'Travel services', 'Air travel', 'Transport'], ['Travel'], /travel|hotels?|trips?|tourism|travel vlogs?/i),
  define('Automotive', 'Automotive', ['Vehicles'], ['Automotive'], /automotive|cars?|bikes?|motovlogs?|vehicle reviews?/i),
  define('Home appliances', 'Home', ['Appliances'], ['Home', 'Technology & AI'], /appliances|home tech|home gadgets?|vacuum|purifier|room heater/i),
  define('Kitchen appliances', 'Home', [], ['Home', 'Technology & AI', 'Food'], /kitchen appliances|air fryer|mixer grinder|cooking gadgets?/i),
  define('Home & furnishing', 'Home', ['Home & living', 'Furniture / bedding'], ['Home'], /home decor|interior|furniture|home organization|home tour/i),
  define('Home & cleaning', 'Home', ['Home care', 'Cleaning', 'Laundry', 'Cleaning / laundry', 'Laundry detergent'], ['Home'], /cleaning|home care|home organization|household/i),
  define('Real estate', 'Property', ['Property'], ['Home', 'Business & Finance'], /real estate|property|home tours?|architecture/i),
  define('E-commerce & quick commerce', 'Retail', ['Retail & e-commerce', 'Shopping', 'E-commerce marketplace', 'Delivery', 'Logistics & delivery'], ['Lifestyle'], /shopping|hauls?|product reviews?|deals|budget shopping/i),
  define('Media & OTT', 'Entertainment', ['Media & entertainment', 'Streaming / video'], ['Entertainment', 'Acting', 'Comedy', 'Music', 'Storytelling'], /movies|film|web series|acting|entertainment|comedy/i),
  define('Events & services', 'Events', ['Dining / events app'], ['Entertainment', 'Travel'], /events|concerts?|festivals?|event vlogs?/i),
  define('Dating apps', 'Relationships', [], ['Relationships', 'Couple content'], /dating|relationships?|couple content/i),
  define('Pet care', 'Pets', ['Pet food'], ['Pets'], /pets?|dog|cat care/i),
  define('Kids & baby', 'Parenting', [], ['Parenting', 'Family entertainment'], /parenting|kids?|baby|family vlogs?/i),
];

const byLabel = new Map(topics.flatMap(topic => topic.aliases.map(alias => [labelKey(alias), topic])));

// Corrections supported by the existing creator dossiers and research categories.
// The knowledge graph sometimes groups automotive, skincare, and unrelated
// products under broad or incorrect industries.
const reviewedCategories = {
  playstation: 'Gaming', sonyplaystation: 'Gaming', cosmicbyte: 'Gaming',
  castrol: 'Automotive', tataaeris: 'Automotive', tatanexon: 'Automotive',
  ather: 'Automotive', hyundai: 'Automotive', heromotocorp: 'Automotive',
  pintola: 'Food & beverage', supply6fibre: 'Health & supplements',
  vim: 'Home & cleaning', ledvance: 'Home appliances',
  arata: 'Haircare', furr: 'Haircare', ikonic: 'Haircare', tresemme: 'Haircare',
  hyphen: 'Skincare', lumio: 'Consumer electronics', helios: 'Footwear & bags', titan: 'Jewellery & watches',
  decathlon: 'Sport & fitness equipment',
  gharsoaps: 'Body care & soap', dove: 'Body care & soap', pears: 'Body care & soap',
  lux: 'Body care & soap', thebodyshopindia: 'Body care & soap',
  closeup: 'Oral care', colgate: 'Oral care', sensodyne: 'Oral care',
  whisper: 'Feminine hygiene', vwash: 'Feminine hygiene',
  bombayshavingcompany: "Men's grooming", gillette: "Men's grooming",
  themancompany: "Men's grooming", urbangabru: "Men's grooming",
};
function specificTopics(values) {
  const unique = [...new Set(values)];
  return unique.filter(topic => !topic.broad || !unique.some(other => other.group === topic.group && !other.broad));
}

function topicsForLabel(label = '') {
  const full = byLabel.get(labelKey(label || ''));
  return full ? [full] : specificTopics((label || '').split(/\s*\/\s*/).map(part => byLabel.get(labelKey(part))).filter(Boolean));
}

function brandTopics(name, sector = '', category = '') {
  const key = brandKey(name);
  const metadata = portfolio.brandMetadata?.[key] || {};
  const corrected = reviewedCategories[key];
  if (corrected) return topicsForLabel(corrected);
  const productLabel = category || metadata.category;
  const product = topicsForLabel(productLabel);
  const knowledge = topicsForLabel(metadata.knowledgeSector || sector);
  const research = topicsForLabel(metadata.sector || sector);
  const conflicting = knowledge.length && research.length
    && !knowledge.some(a => research.some(b => a.group === b.group));
  const industry = conflicting ? research : knowledge.length ? knowledge : research;
  if (!product.length) return industry;
  // Generic personal-care labels can hide a specifically classified skincare brand.
  if (labelKey(productLabel || '') === 'personal care' && industry.some(topic => topic.name === 'Skincare')) return industry;
  return specificTopics(product.flatMap(topic => {
    if (!topic.broad) return [topic];
    const narrower = industry.filter(other => !other.broad && other.group === topic.group);
    return narrower.length ? narrower : [topic];
  }));
}

const profiles = portfolio.creators.map(person => ({
  person,
  niches: person.category.split(';').map(labelKey),
  tags: person.tags || '',
  sponsorships: (person.sponsorships || [])
    .filter(proof => !/unnamed|brand not named/i.test(proof.brand) && brandKey(proof.brand) !== 'rajnigandha')
    .map(proof => ({
    proof,
    key: brandKey(proof.brand),
    topics: brandTopics(proof.brand, proof.sector),
  })),
}));

function nicheMatch(profile, targetTopics) {
  let best = { score: 0, label: '' };
  for (const topic of targetTopics) {
    const position = profile.niches.findIndex(niche => topic.niches.some(value => labelKey(value) === niche));
    const tagMatch = topic.tags.test(profile.tags);
    const categoryScore = position < 0 ? 0 : Math.max(12, 48 - position * 8);
    const score = categoryScore + (tagMatch ? 30 : 0);
    if (score > best.score) {
      best = { score, label: tagMatch ? topic.name : profile.person.category.split(';')[position].trim() };
    }
  }
  return best;
}

function comparable(target, past) {
  if (target.some(a => past.some(b => a === b || (a.broad && a.group === b.group)))) return 2;
  return target.some(a => past.some(b => a.group === b.group)) ? 1 : 0;
}

const proofPlatform = proof => proof.url.includes('instagram.com/') ? 'Instagram' : 'YouTube';

// When metadata is missing, infer a product category only from explicit
// commercial product terms in the audited caption or content summary.
const productSignals = [
  ['Skincare', /skincare|skin care|vitamin c serum|face serum|sunscreen|facial cleanser|heel repair cream/i],
  ['Makeup & cosmetics', /makeup (?:product|routine|tutorial|kit)|lipstick|mascara|concealer|eyeshadow|foundation makeup/i],
  ['Haircare', /hair regrowth|hair serum|shampoo|hair conditioner|hair dryer|hair straightener|hair styler|airwrap/i],
  ['Body care & soap', /body wash|body lotion|brightening soap|bathing soap|shower gel/i],
  ['Fragrance', /perfume brand|perfume collection|fragrance brand|eau de parfum|luxury perfume/i],
  ['Oral care', /toothpaste|electric toothbrush|mouthwash|dental care product/i],
  ['Smartphones', /smartphone|iphone\s*\d|mobile phone|phone launch/i],
  ['Laptops & PC', /gaming laptop|desktop pc|laptop launch|graphics card|computer processor/i],
  ['AI & software', /cloud storage|ai tool|ai assistant|software platform|video editing software|vpn service/i],
  ['Gaming', /mobile game|video game|gaming console|playstation|gameplay app/i],
  ['Fashion & apparel', /athleisure|clothing|saree|sari|party dresses|outfit collection|fashion collection|fashion brand|t-shirt|sneaker|handbag|backpack/i],
  ['Jewellery & watches', /jewellery|jewelry|diamond bridal|lab-grown diamond|gold necklace|watch collection/i],
  ['Food & beverage', /bakery|cakes? and bakes|halwa|snack brand|beverage brand|food product|packaged food/i],
  ['Health & supplements', /protein shake|protein powder|\d+g of protein|nutritional supplement|health supplement|vitamin supplement/i],
  ['Travel & mobility', /group trip|tourism board|holiday package|hotel stay|boutique .* stay|travel booking|flight booking|dubai holiday/i],
  ['Automotive', /car launch|car model|new sedan|electric scooter|motorbike|engine oil/i],
  ['Real estate', /real-estate|real estate|apartments|residential project|housing project/i],
  ['Home appliances', /room\s*heater|air purifier|vacuum cleaner|washing machine/i],
  ['Kitchen appliances', /air fryer|mixer grinder|kitchen appliances/i],
  ['Home & furnishing', /furniture|mattress|bedding|home decor/i],
  ['Education', /editing course|online course|education platform|learning app/i],
  ['Fintech & insurance', /insurance policy|investment app|credit card|digital payments|loan app/i],
];

function inferProductTopic(brand) {
  const uniquePosts = [...new Map(brand.posts.map(post => [post.url, post])).values()];
  const eligiblePosts = uniquePosts.filter(post => post.brand.split(';').filter(Boolean).length === 1);
  const evidence = eligiblePosts.map(post => [post.title, post.evidence, post.detail].join(' '));
  const name = brand.name.toLowerCase();
  const nearName = evidence.map(text => {
    const offset = text.toLowerCase().indexOf(name);
    return offset < 0 ? '' : text.slice(Math.max(0, offset - 20), offset + name.length + 35);
  });
  const votes = productSignals.map(([label, pattern]) => ({
    topic: byLabel.get(labelKey(label)),
    count: evidence.filter(text => pattern.test(text)).length
      + nearName.filter(text => pattern.test(text)).length * 2,
  })).filter(item => item.topic && item.count).sort((a, b) => b.count - a.count);
  if (!votes.length || (votes[1] && votes[0].count < 2 * votes[1].count)) return [];
  return [votes[0].topic];
}

function observedTopics(brand, candidates) {
  // For a multi-product brand, use the current promotions to identify a clear
  // focus, such as Dyson hair styling rather than vacuum-cleaner campaigns.
  const possible = specificTopics(candidates.flatMap(topic =>
    topic.broad ? topics.filter(other => other.group === topic.group && !other.broad) : [topic]));
  if (possible.length < 2) return candidates;
  const uniquePosts = [...new Map(brand.posts.map(post => [post.url, post])).values()];
  const votes = possible.map(topic => ({
    topic,
    count: uniquePosts.filter(post => topic.tags.test([post.title, post.evidence, post.detail].join(' '))).length,
  })).sort((a, b) => b.count - a.count);
  return votes[0].count >= 3 && votes[0].count >= 2 * votes[1].count ? [votes[0].topic] : candidates;
}

// Brands with the same target topics share the same niche and comparable sponsorship evidence.
const fitsByTopics = new Map();
function profileFits(target, label) {
  if (fitsByTopics.has(label)) return fitsByTopics.get(label);
  const fits = profiles.map(profile => {
    const similar = [], related = [];
    for (const past of profile.sponsorships) {
      const match = comparable(target, past.topics);
      if (match === 2) similar.push(past.proof);
      else if (match === 1) related.push(past.proof);
    }
    return { profile, similar, related, niche: nicheMatch(profile, target) };
  });
  fitsByTopics.set(label, fits);
  return fits;
}

export function recommendCreators(brand, limit = 12) {
  const classified = brandTopics(brand.name, brand.sector, brand.category);
  const target = classified.length ? observedTopics(brand, classified) : inferProductTopic(brand);
  const targetLabel = target.map(topic => topic.name).join(' / ');
  const direct = new Map(brand.history.map(proof => [proof.name, proof]));
  const targetKey = brandKey(brand.name);
  const results = [];
  for (const fit of profileFits(target, targetLabel)) {
    const { profile, niche } = fit;
    const { person } = profile;
    if (!(brand.platforms.has('Instagram') && person.instagram)
      && !(brand.platforms.has('YouTube') && person.youtube)) continue;

    const known = direct.get(person.name);
    const exact = profile.sponsorships.find(item => item.key === targetKey)?.proof
      || (known && { ...known, brand: brand.name });
    const similar = exact ? fit.similar.filter(proof => brandKey(proof.brand) !== targetKey) : fit.similar;
    const related = fit.related;
    // Prefer direct disclosed work, followed by the same commercial niche.
    // Adjacent sponsorships are useful, especially with a matching content niche.
    const level = exact ? 5 : similar.length ? 4 : related.length && niche.score ? 3 : niche.score ? 2 : 0;
    if (!level) continue;
    const relevant = exact ? [exact, ...similar] : similar.length ? similar : related;
    const proofs = relevant.slice(0, 2);
    const proof = proofs[0];
    const reason = exact ? 'Previous collaboration'
      : similar.length ? 'Similar brand sponsorship'
      : related.length && level !== 2 ? 'Related brand sponsorship'
      : 'Matching creator niche';
    const label = proof && level !== 2 ? (exact ? 'Worked with ' : 'Sponsored by ') + proof.brand : niche.label + ' niche';
    const strength = niche.score + Math.min(5, relevant.length) * 14
      + (proof && brand.platforms.has(proofPlatform(proof)) ? 18 : 0);
    results.push({
      name: person.name, reason, label, target: targetLabel, niche: niche.label, proofs: level === 2 ? [] : proofs,
      level, strength, recent: proof?.date || '',
    });
  }
  results.sort((a, b) => b.level - a.level || b.strength - a.strength
    || b.recent.localeCompare(a.recent) || a.name.localeCompare(b.name));
  return results.slice(0, limit);
}

