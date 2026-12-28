import { execFile } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzipSync } from 'node:zlib';

const run = promisify(execFile);
const root = fileURLToPath(new URL('../', import.meta.url));
const workbook = resolve(root, process.env.OPRAAH_WORKBOOK || '../../outputs/sponsor-dashboard/Opraah Sponsor Data.xlsx');
const cache = resolve(root, '.workbook-cache/data.json');
const sources = {research: 'roster-research.json', portfolio: 'portfolio.json'};
const prefix = '\0opraah:';
let cachedData, lastVersion;

export function workbookVersion() {
  const stat = statSync(cache, { throwIfNoEntry: false });
  return stat ? stat.ino + '/' + stat.mtimeMs : 'original';
}

export function readDashboardData(kind) {
  const version = workbookVersion();
  if (version !== lastVersion) {
    cachedData = version === 'original' ? {} : JSON.parse(readFileSync(cache, 'utf8'));
    lastVersion = version;
  }
  return cachedData[kind] ??= JSON.parse(readFileSync(resolve(root, 'src/data', sources[kind]), 'utf8'));
}

async function refresh() {
  if (!existsSync(workbook) && !existsSync(cache) && !process.env.OPRAAH_WORKBOOK) return;
  const { stdout } = await run('python3', ['scripts/sync-workbook.py', workbook], { cwd: root });
  if (stdout.trim()) console.info(stdout.trim());
}

export function workbookPlugin() {
  const views = { 'virtual:opraah-market': 'market', 'virtual:opraah-research': 'archive' };
  return {
    name: 'opraah-master-workbook',
    enforce: 'pre',
    async buildStart() {
      this.addWatchFile(workbook);
      await refresh();
    },
    resolveId(id) {
      if (Object.hasOwn(views, id)) return prefix + views[id];
      const kind = Object.keys(sources).find(key => id.endsWith('/data/' + sources[key]));
      if (kind) return prefix + kind;
    },
    load(id) {
      if (id.startsWith(prefix)) {
        this.addWatchFile(workbook);
        const kind = id.slice(prefix.length);
        if (kind === 'market' || kind === 'archive') {
          const research = readDashboardData('research');
          let data = research;
          if (kind === 'market') {
            const { fields, rows } = research.posts;
            const ranked = fields.indexOf('ranked');
            const grade = fields.indexOf('grade');
            data = {
              brands: research.brands,
              rosterEvidence: research.rosterEvidence,
              posts: { fields, rows: rows.filter(row => row[ranked] && row[grade] === 'A') },
            };
          }
          const packed = gzipSync(JSON.stringify(data)).toString('base64');
          return `import { packedJson } from "/src/lib/packed-json.js"; export default packedJson("${packed}");`;
        }
        return 'export default ' + JSON.stringify(readDashboardData(id.slice(prefix.length)));
      }
    },
    async handleHotUpdate({ file, server }) {
      if (file !== workbook) return;
      await refresh();
      for (const kind of [...Object.keys(sources), ...Object.values(views)]) {
        const mod = server.moduleGraph.getModuleById(prefix + kind);
        if (mod) server.moduleGraph.invalidateModule(mod);
      }
      server.ws.send({ type: 'full-reload' });
      return [];
    },
    configureServer(server) {
      server.watcher.add(workbook);
    }
  };
}

