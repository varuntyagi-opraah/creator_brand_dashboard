import { StrictMode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { TipProvider } from './components/ui.jsx';
import base from './styles.css?inline';
import research from './research.css?inline';
import opportunities from './opportunities.css?inline';
import style from './workspace/style.css?inline';
import pipeline from './workspace/pipeline.css?inline';
import outreach from './workspace/outreach.css?inline';
import workspace from './workspace/workspace.css?inline';
import live from './workspace/live.css?inline';

import { view, historical, researchView } from './workspace/routes.js';

const root = createRoot(document.getElementById('root'));

if (historical || researchView) {
  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';
  document.head.appendChild(font);
  const page = historical ? import('./App.jsx') : import('./ResearchApp.jsx');
  page.then(({ default: Page }) => root.render(
    <StrictMode>
      <style>{base + research + opportunities}</style>
      {historical ? (
        <TipProvider>
          <div className="r-archive-return">
            <a href="?view=research">← Creator &amp; brand dashboard</a>
          </div>
          <Page />
        </TipProvider>
      ) : (
        <Page />
      )}
    </StrictMode>,
  ));
} else {
  import('./workspace/ui.jsx').then(({ Workspace }) => flushSync(() =>
    root.render(
      <>
        <style>{style + pipeline + outreach + workspace + (view === 'demo' ? '' : live)}</style>
        <Workspace />
      </>,
    ),
  ));
}
