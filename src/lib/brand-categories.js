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
