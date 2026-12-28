import marks from '../data/brand-marks.json';
import aliases from '../data/brand-mark-aliases.json';

export function brandMarkFor(name) {
  const key = (name || '').normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  return Object.hasOwn(marks, key) ? marks[key] : marks[aliases[key]];
}

export function brandMarkCredit(name) {
  if (/doritos/i.test(name)) {
    return 'Doritos logo via Wikimedia Commons (Userwikipedii182), from pngimg.com/image/73222. Resized and converted to WebP. CC BY 4.0, https://creativecommons.org/licenses/by/4.0/';
  }
}
