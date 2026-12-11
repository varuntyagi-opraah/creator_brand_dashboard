// Copies the dashboard data out of the original build (insta_scraper/sponsor_dashboard/index.html) into src/data/dashboard.json.
// The Python build there stays the single source of truth: run it first, then `npm run sync-data`.
// usage: node scripts/sync-data.mjs [path/to/index.html]
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(process.argv[2] || resolve(root, '../insta_scraper/sponsor_dashboard/index.html'));
const html = readFileSync(src, 'utf8');
const m = html.match(/<script id="dash-data" type="application\/json">([\s\S]*?)<\/script>/);
if (!m) { console.error('No dash-data block found in', src); process.exit(1); }
const data = JSON.parse(m[1].replace(/<\\\//g, '</'));
const out = resolve(root, 'src/data/dashboard.json');
writeFileSync(out, JSON.stringify(data));
console.log(`synced ${data.creators.length} creators, ${data.posts.length} posts (data up to ${data.meta.latestPost}) -> ${out}`);
