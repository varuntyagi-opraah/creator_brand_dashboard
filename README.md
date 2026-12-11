# Opraah sponsor research dashboard (React)

React version of `insta_scraper/sponsor_dashboard`. It looks and behaves the same as the original page:
- the same CSS, copied unchanged;
- the same sections, filters, sorting, search and side panels;
- the same post previews, keyboard shortcuts, CSV export, shareable links and light/dark theme.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/index.html, one self-contained file you can open by double-click or host anywhere
```

## Update the data

The Python build in `insta_scraper/sponsor_dashboard` is still the only source of the numbers.
After the sheet changes:

```bash
python3 -I ../insta_scraper/sponsor_dashboard/build_dashboard.py   # rebuilds the original page and its data
npm run sync-data                                                  # copies that data into src/data/dashboard.json
npm run build
```

## Where things are

| File | What it holds |
|---|---|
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
