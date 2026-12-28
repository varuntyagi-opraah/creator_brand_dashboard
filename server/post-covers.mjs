import { readDashboardData, workbookVersion } from './workbook-data.mjs';

// Only relay public covers for posts in the dashboard, never arbitrary URLs.
let codes, indexedVersion;
function knownPost(code) {
  const version = workbookVersion();
  if (indexedVersion !== version) {
    const { posts, rosterEvidence = [] } = readDashboardData('research');
    const urlIndex = posts.fields.indexOf('url');
    codes = new Set();
    for (const url of [...posts.rows.map(row => row[urlIndex]), ...rosterEvidence.map(post => post.url)]) {
      const match = /^https:\/\/(?:www\.)?instagram\.com\/(?:p|reel|tv)\/([\w-]+)(?:[/?#]|$)/.exec(url);
      if (match) codes.add(match[1]);
    }
    indexedVersion = version;
  }
  return codes.has(code);
}

async function instagramCover(code) {
  const response = await fetch('https://www.instagram.com/p/' + code + '/media/?size=l', {
    signal: AbortSignal.timeout(8000),
    credentials: 'omit',
  });
  const type = response.headers.get('content-type')?.split(';')[0];
  if (!response.ok || !['image/jpeg', 'image/png', 'image/webp'].includes(type)) {
    await response.body?.cancel();
    return null;
  }
  const chunks = [];
  let length = 0;
  for await (const chunk of response.body) {
    length += chunk.length;
    if (length > 5 * 1024 * 1024) return null;
    chunks.push(chunk);
  }
  return length ? { type, data: Buffer.concat(chunks) } : null;
}

export async function serveCover(req, res, code) {
  if (req.method !== 'GET' || !knownPost(code)) return res.writeHead(404).end();
  const image = await instagramCover(code).catch(() => null);
  if (!image) return res.writeHead(404, { 'Cache-Control': 'no-store' }).end();
  res.writeHead(200, {
    'Content-Type': image.type,
    'Content-Length': image.data.length,
    'Cache-Control': 'private, max-age=86400',
    'Vercel-CDN-Cache-Control': 'public, max-age=86400',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(image.data);
}

export function postCoversPlugin() {
  function install(server) {
    server.middlewares.use('/api/covers', (req, res) => serveCover(req, res, req.url.slice(1)));
  }
  return { name: 'opraah-post-covers', configureServer: install, configurePreviewServer: install };
}
