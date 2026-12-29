import portfolio from '../data/portfolio.json';
import aliases from '../data/brand-mark-aliases.json';
import reviewedCategories from '../data/reviewed-brand-categories.json';

export const brandKey = name => name.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const known = label => label && label.trim().toLowerCase() !== 'unclassified' ? label.trim() : '';

// Fill gaps in the workbook using the product in a linked promotion, creator
// dossier, or the brand's own catalogue. Match the whole name or handle only.
const catalogFallback = new Map(Object.entries(reviewedCategories).map(
  ([name, sector]) => [brandKey(name), sector],
));

// Explicit brand identities take precedence over inconsistent workbook labels.
const primaryCategories = new Map([
  ['xyxx', 'Lifestyle'], ['xyxxcrew', 'Lifestyle'],
  ['bewakoof', 'Fashion & apparel'], ['bewakoofcom', 'Fashion & apparel'],
  ['skechers', 'Footwear & bags'], ['skechersindia', 'Footwear & bags'],
  ['sketchers', 'Footwear & bags'], ['sketchersindia', 'Footwear & bags'],
]);

// Corrections supported by the existing creator dossiers and research categories.
// The knowledge graph sometimes groups automotive, skincare, and unrelated
// products under broad or incorrect industries.
export const reviewedProducts = {
  __proto__: null,
  bewakoof: 'Fashion & apparel', skechers: 'Footwear & bags', sketchers: 'Footwear & bags',
  playstation: 'Gaming', sonyplaystation: 'Gaming', cosmicbyte: 'Gaming',
  castrol: 'Automotive', tataaeris: 'Automotive', tatanexon: 'Automotive',
  ather: 'Automotive', hyundai: 'Automotive', heromotocorp: 'Automotive',
  pintola: 'Food & beverage', supply6fibre: 'Health & supplements',
  vim: 'Home & cleaning', ledvance: 'Home appliances',
  arata: 'Haircare', furr: 'Haircare', ikonic: 'Haircare', tresemme: 'Haircare',
  hyphen: 'Skincare', lumio: 'Consumer electronics', helios: 'Footwear & bags', titan: 'Jewellery & watches',
  decathlon: 'Sport & fitness equipment', xyxxcrew: 'Fashion & apparel', xyxx: 'Fashion & apparel',
  gharsoaps: 'Body care & soap', dove: 'Body care & soap', pears: 'Body care & soap',
  lux: 'Body care & soap', thebodyshopindia: 'Body care & soap',
  closeup: 'Oral care', colgate: 'Oral care', sensodyne: 'Oral care',
  whisper: 'Feminine hygiene', vwash: 'Feminine hygiene',
  bombayshavingcompany: "Men's grooming", gillette: "Men's grooming",
  themancompany: "Men's grooming", urbangabru: "Men's grooming",
};

// Reviewed against the products named in the Wrapped reel archive, including
// XYXX Easy Pants, Lizol bathroom cleaner, BRU Gold coffee and Benzac skincare.
const additionalLabels = {
  __proto__: null,
  albinolifestyle: 'Fashion & apparel',
  bearhouseindia: 'Fashion & apparel', thepantproject: 'Fashion & apparel',
  youstafashion: 'Fashion & apparel', vastrado: 'Fashion & apparel',
  zoukonline: 'Footwear & bags', fastrackworld: 'Jewellery & watches',
  veet: 'Personal care & hygiene', benzacindia: 'Skincare', phdbeautyindia: 'Skincare',
  kamaayurvedaindia: 'Skincare', eucerinindia: 'Skincare', sanfe: 'Skincare',
  indicahaircolor: 'Haircare', scalpe: 'Haircare', scalpepro: 'Haircare',
  lizol: 'Home & cleaning', fastup: 'Health & supplements',
  brucoffeein: 'Food & beverage', doritosindia: 'Food & beverage',
  dominosindia: 'Food services', cinepolisindia: 'Media & entertainment',
  openartai: 'AI & software', teamilyai: 'AI & software', tencentai: 'AI & software',
  razorpay: 'Fintech & insurance',

  // Product descriptions and linked campaigns from the audited post directory.
  ediskool: 'Education', halwani: 'Food & beverage', nocheat: 'Health & supplements',
  tinfal: 'Haircare', cava: 'Fashion & apparel', lalalittle: 'Kids & baby',
  kbgtrips: 'Travel & mobility', lalithaa: 'Jewellery & watches',
  vaishucakesandbakes: 'Food & beverage', anantasamara: 'Real estate',
  caneza: 'Fragrance', zohome: 'Home & furnishing', pillowology: 'Travel & hospitality',
  karnanpattucentre: 'Fashion & apparel', lahar: 'Footwear & bags',
  monvue: 'Eyewear', vidaheritage: 'Fashion & apparel', emmaeden: 'Home & furnishing',
  malabarworldwidelogistics: 'Logistics & delivery', rushangi: 'Fashion & apparel',
  sennes: 'Jewellery & watches', nikbaker: 'Food & beverage', formularx: 'Skincare',
  nuskin: 'Skincare', suki: 'Haircare', invogue: 'Fashion & apparel',
  pacificmalltagoregarden: 'Retail & e-commerce', srikrishna: 'Jewellery & watches',
  multaninaturals: 'Skincare', saniamaskatiya: 'Fashion & apparel',
  rightland: 'Real estate', cien: 'Body care & soap', fabelle: 'Food & beverage',
  theater: 'Footwear & bags', givenchylinterditelixir: 'Fragrance',
};

export function classifyBrand(brand) {
  const key = brandKey(brand.name);
  const primary = primaryCategories.get(key);
  if (primary) return { ...brand, category: primary, sector: primary };
  const metadata = portfolio.brandMetadata?.[key];
  const alias = Object.hasOwn(aliases, key) ? aliases[key] : undefined;
  const related = alias && portfolio.brandMetadata?.[alias];
  const category = known(brand.category) || known(metadata?.category);
  const sector = known(brand.sector) || known(metadata?.sector) || known(metadata?.knowledgeSector)
    || additionalLabels[key] || reviewedProducts[key]
    || known(related?.sector) || known(related?.knowledgeSector) || known(related?.category)
    || additionalLabels[alias] || reviewedProducts[alias] || category
    || catalogFallback.get(key) || catalogFallback.get(alias);
  return { ...brand, category, sector: sector || '' };
}


// Insights uses one primary category per brand. Keep compound product labels on
// the brand page and group them with the corresponding single-category labels.
const insightGroups = {
  'Smartphones': ['Smartphone', 'Mobile phones', 'Mobile phone', 'Smartphones / audio', 'Smartphones / consumer electronics'],
  'Consumer electronics': ['Electronics', 'Consumer electronics / entertainment', 'Consumer tech'],
  'Audio & wearables': ['Audio', 'Wearables'],
  'Telecom': ['Mobile / broadband services', 'Mobile services', 'Broadband services'],
  'AI & software': ['Software', 'Software / digital services', 'Digital services', 'Internet services'],
  'Gaming': ['Mobile game', 'Esports'],
  'Fashion & apparel': ['Fashion', 'Clothing', 'Apparel', 'Clothing / accessories', 'Fashion e-commerce'],
  'Jewellery & watches': ['Jewellery', 'Jewelry', 'Jewelry & watches', 'Watches'],
  'Makeup & cosmetics': ['Makeup', 'Cosmetics'],
  'Haircare': ['Professional haircare', 'Haircare devices'],
  'Skincare': ['Skin care'],
  'Body care & soap': ['Soap', 'Soap / personal care'],
  'Personal care & hygiene': ['Personal care', 'Ayurvedic personal care'],
  'Beauty & personal care': ['Beauty', 'Luxury beauty', 'Beauty / haircare', 'Makeup / skincare', 'Skincare / haircare'],
  "Men's grooming": [],
  'Food & beverage': ['Food & beverages', 'Packaged foods', 'Beverages', 'Chocolate', 'Instant noodles', 'Tea', 'Grocery'],
  'Food services': ['Food delivery'],
  'Health & supplements': ['Nutrition', 'Health drink', 'Health drinks'],
  'Health & wellness': ['Fitness apps'],
  'Healthcare': ['Hospitals', 'Health services'],
  'Fintech & insurance': ['Finance', 'Financial services', 'Insurance marketplace', 'Payments'],
  'Travel & hospitality': ['Travel services', 'Air travel'],
  'Travel & mobility': ['Transport', 'Mobility / logistics'],
  'Automotive': ['Vehicles'],
  'Real estate': ['Property'],
  'Home appliances': ['Appliances', 'Home appliances / haircare devices'],
  'Home & furnishing': ['Furniture / bedding', 'Home & living'],
  'Home & cleaning': ['Home care', 'Cleaning', 'Cleaning / laundry', 'Laundry', 'Laundry detergent'],
  'Retail & e-commerce': ['E-commerce marketplace', 'Shopping', 'E-commerce & quick commerce'],
  'Logistics & delivery': ['Delivery'],
  'Media & entertainment': ['Media & OTT', 'Streaming / video'],
  'Events & services': ['Dining / events app'],
  'Pet care': ['Pet food'],
  'Sport & fitness equipment': ['Sportswear', 'Sporting goods'],
};

const categoryKey = label => label.toLowerCase().trim()
  .replace(/[’‘]/g, "'")
  .replace(/\s+/g, ' ')
  .replace(/\s*\/\s*/g, ' / ');
const insightLabels = new Map(Object.entries(insightGroups).flatMap(([primary, labels]) =>
  [primary, ...labels].map(label => [categoryKey(label), primary])
));

// Resolve broad or misleading source labels using the products in the audited
// campaigns. For example, Xiaomi's TV promotions stay in consumer electronics.
const insightOverrides = new Map([
  ['oneplus', 'Smartphones'], ['tecno', 'Smartphones'], ['redmi', 'Smartphones'],
  ['asus', 'Laptops & PC'], ['boat', 'Audio & wearables'], ['noise', 'Audio & wearables'],
  ['gonoise', 'Audio & wearables'], ['jbl', 'Audio & wearables'], ['fireboltt', 'Audio & wearables'],
  ['sony', 'Media & entertainment'], ['duolingoenglishtest', 'Education'],
  ['tamilshaadi', 'Dating apps'], ['shaadicom', 'Dating apps'], ['theleague', 'Dating apps'],
  ['rocketnew', 'AI & software'], ['neo', 'Audio & wearables'],
  ['tatasierraev', 'Automotive'], ['tataharrierev', 'Automotive'],
  ['abccargo', 'Logistics & delivery'], ['delhivery', 'Logistics & delivery'],
  ['borzowefast', 'Logistics & delivery'], ['zomato', 'Food services'], ['toing', 'Food services'],
  ['urbancompany', 'Home services'], ['urbancompanypartial', 'Home services'],
  ['nawgati', 'AI & software'], ['triggr', 'Audio & wearables'],
  ['ushamaximusplusmixergrinder', 'Kitchen appliances'], ['delonghi', 'Kitchen appliances'],
  ['gala', 'Home & cleaning'], ['simple', 'Skincare'], ['bebodywise', 'Haircare'],
  ['beconaturaldishwashliquid', 'Home & cleaning'], ['happiplanet', 'Home & cleaning'],
  ['thedermaco', 'Skincare'], ['ponds', 'Skincare'], ['vaseline', 'Skincare'],
  ['renee', 'Makeup & cosmetics'], ['lorealparis', 'Haircare'],
  ['whisper', 'Feminine hygiene'], ['nua', 'Feminine hygiene'], ['stayfree', 'Feminine hygiene'],
  ['fiama', 'Body care & soap'], ['santoor', 'Body care & soap'],
  ['lenskart', 'Eyewear'], ['aldo', 'Footwear & bags'],
  ['skyscanner', 'Travel & hospitality'], ['hdbeachresort', 'Travel & hospitality'],
  ['elanzastays', 'Travel & hospitality'], ['koreatourismorganization', 'Travel & hospitality'],
]);

export function insightsCategory(brand) {
  const key = brandKey(brand.name);
  const label = known(brand.category) || known(brand.sector) || 'Unclassified';
  const reviewed = primaryCategories.get(key) || insightOverrides.get(key) || reviewedProducts[key];
  const source = reviewed || label;
  const normalized = categoryKey(source);
  const primary = insightLabels.get(normalized);
  if (primary) return primary;
  // A new mixed label can still use an established primary product category.
  const first = normalized.split(' / ')[0];
  return insightLabels.get(first) || source;
}
