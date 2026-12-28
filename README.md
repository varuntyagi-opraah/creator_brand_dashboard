# Opraah sponsor research dashboard (React)

Compact creator roster, brand leads and post audit for the filtered Top 1000 Creator IG & YT workbook, with API coverage, provisional identity flags and evidence tiers. The original 50-creator report is available via the archive link or `?view=historical` and retains its features:
- the same CSS, copied unchanged;
- the same sections, filters, sorting, search and side panels;
- the same post previews, keyboard shortcuts, CSV export, shareable links and light/dark theme.

The Opportunities view groups brands by observed promotions involving roster talent. Past collaborations show public evidence and do not establish an agency contract. Shortlists and draft edits are stored locally in the browser.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/index.html, one self-contained file you can open by double-click or host anywhere
```


### AI outreach and Gmail

Run the dashboard using its local Vite server (`npm run dev`) to use Generate AI draft and Connect Gmail. The server reads the configured Gemini and Google OAuth credentials directly from the internal backend's local environment file at `../../internal-current/internal-be/.env`. Set `OPRAAH_INTERNAL_ENV` to a different local environment file if needed. Keys and tokens stay in the server process.

Gmail uses the existing registered loopback OAuth callback (`http://localhost:3000/api/creator-inbounds/oauth/callback`). Port 3000 must be available. Connect using an allowed Google account, then create or update your draft and review it in Gmail. OAuth connections are held in memory and must be reconnected when the local server restarts. The standalone HTML retains the research and manual drafting features.

## Update the data

The working master is `../../outputs/sponsor-dashboard/Opraah Sponsor Data.xlsx`. Its guide identifies the source for each tab. Edit the research or roster tabs and save the workbook in place. Discover, Creators, Insights and the research views use the same import. The two Source tabs preserve the original creator lists as reference values. The legacy historical report, image assets and browser-saved sales records have separate storage.

The development server watches workbook saves. A static HTML export includes the data at build time. To refresh explicitly, run:

```bash
npm run sync-workbook
npm run build
```

The Excel importer requires Python 3 and openpyxl (`python3 -m pip install openpyxl` in your environment). Set `OPRAAH_WORKBOOK` to use a different local copy. Import reads the workbook, validates the portfolio and replaces the derived cache only after both datasets are ready. Source CSVs and Excel files are opened read-only. New CSV research must be added to the appropriate master tabs before it appears in the dashboard. A checkout without a master or a previous import uses the bundled research snapshot.

Creator portraits are embedded as small JPEGs in creator-portraits.json, keyed by exact Instagram handle. The sync script prefers cached Meta profile pictures and unique Wrapped account/vendor matches. With --download-missing it can fetch remaining known public profile or verified YouTube channel photos. It requires Pillow. Missing images show initials and the creator handle. The single-file dashboard retains cached photos offline.

The import reads the reconciled Instagram account coverage, post audit and brand leads plus the YouTube account coverage, video audit and reviewed brand leads. The generated snapshot retains workbook rows, companion channels, identity caveats, evidence-tier labels and source links. It includes short evidence excerpts for promoters and review records.

To refresh the historical 50-creator report:

```bash
python3 -I ../insta_scraper/sponsor_dashboard/build_dashboard.py   # rebuilds the original page and its data
npm run sync-data                                                  # copies that data into src/data/dashboard.json
npm run build
```

## Where things are

| File | What it holds |
|---|---|
| `scripts/sync-research.py` | larger roster CSV snapshot import |
| `src/data/roster-research.json` | generated compact research snapshot |
| `src/ResearchApp.jsx` | compact roster, brand and audit views with paging, filters, evidence dialog and CSV export |
| `src/research.css` | responsive workspace styles |
| `src/lib/core.js` | data prep, counting rules, formatting, icons (unchanged logic from the original script) |
| `src/App.jsx` | page state, header, side panel and preview behaviour, keyboard, address-bar links, scroll-spy |
| `src/components/Summary.jsx` | top findings and the four cards |
| `src/components/Creators.jsx` | 1. Creators brands want most |
| `src/components/Brands.jsx` | 2. Brand leads |
| `src/components/Sectors.jsx` | 3. Sectors, latest deals, brand-safety watch-outs |
| `src/components/Evidence.jsx` | 4. Evidence table and CSV download |
| `src/components/About.jsx` | About the data, monthly chart |
| `src/components/Drawer.jsx` | brand and creator side panels (with Back) |
| `src/components/Preview.jsx` | post preview window |
| `src/components/ui.jsx` | shared pieces: segmented buttons, sortable headers, search, tooltip, thumbnails |
| `src/styles.css` | the original stylesheet, unchanged |

Instagram and YouTube thumbnails and embeds load live, so previews need internet.
YouTube videos play inside the page only when it is served over http(s), for example with `npm run dev` or a hosted copy.
Opened as a file, the preview shows the cover image and a button that opens YouTube.

## Code conventions

The code follows the client-side rules from Vercel's `react-best-practices` skill (github.com/vercel-labs/agent-skills).
The server and Next.js rules don't apply to a Vite app.
- Derived numbers are calculated during render. Each section memoizes its own lists, so typing in one search box doesn't re-sort the other tables.
- State updates that depend on earlier state use the functional form: `set(prev => ...)` and `setDark(d => !d)`.
- The brand panel reuses the page's memoized brand index instead of rebuilding it.
- Regexes and constants are defined once at module level.
- A shared link (`#brand=…`, `#creator=…`, `#post=…`) opens its panel once per page load.
- No components are defined inside other components. Scroll listeners are passive. Theme storage access is wrapped in try/catch.
