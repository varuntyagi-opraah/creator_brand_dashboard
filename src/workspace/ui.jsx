import { Children, cloneElement, useLayoutEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { render, quickSearch } from './core.jsx';
import { glyphs } from './icons.js';

const assets = import.meta.glob('./assets/*.{png,webp}', { eager: true, query: '?url', import: 'default' });
export const asset = (name) => assets['./assets/' + name];

export function ic(name, size = 18) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: glyphs[name] || glyphs.circle }}
    />
  );
}
export function icons() {}
export function elements(items, separator = '') {
  if (!items.length) return null;
  return Children.toArray(separator ? items.flatMap((item, i) => (i ? [separator, item] : [item])) : items);
}
export function flags(value) {
  if (!value) return {};
  if (value.trim() === 'checked') return { defaultChecked: true };
  if (value.trim() === 'aria-current="page"') return { 'aria-current': 'page' };
  return { [value.trim()]: true };
}
export function Select({ children, ...props }) {
  const options = Children.toArray(children);
  const current = options.find((option) => option.props?.selected);
  const selected = current?.props.value ?? current?.props.children;
  return (
    <select {...props} defaultValue={selected} key={selected}>
      {options.map((option) =>
        option.props?.selected ? cloneElement(option, { selected: undefined }) : option,
      )}
    </select>
  );
}

const sections = new Map();
export function SectionSlot({ name, children }) {
  const [replacement, setReplacement] = useState(null);
  useLayoutEffect(() => {
    sections.set(name, setReplacement);
    return () => sections.delete(name);
  }, [name]);
  return replacement ?? children;
}
export function updateSection(name, content) {
  flushSync(() => sections.get(name)?.(content));
}

let setScreen,
  setDialog,
  setNotice,
  timer,
  previousFocus,
  serial = 0;
let starting = false;
export function paint(nav, content, route) {
  const view = { nav, content, page: route.page, key: [route.page, route.id, route.tab].join('/') };
  if (starting) setScreen(view);
  else flushSync(() => setScreen(view));
}
export function toast(text) {
  clearTimeout(timer);
  setNotice(text);
  timer = setTimeout(() => setNotice(''), 3200);
}
export function modal(title, content, width = 560, slide = false) {
  if (document.getElementById('overlay').hidden) previousFocus = document.activeElement;
  flushSync(() => setDialog({ title, content, width, slide, key: ++serial }));
  document.body.style.overflow = 'hidden';
  document.querySelector('#overlay button')?.focus({ preventScroll: true });
}
export function drawer(title, content, width = 620) {
  modal(title, content, width, true);
}
export function closeModal() {
  if (document.getElementById('overlay')?.hidden) return;
  flushSync(() => setDialog(null));
  document.body.style.overflow = '';
  if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  previousFocus = null;
}

function handleKeys(event) {
  const overlay = document.getElementById('overlay');
  if (event.key === 'Escape') closeModal();
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    quickSearch();
  }
  if (event.key !== 'Tab' || overlay.hidden) return;
  const items = [...overlay.querySelectorAll('button,input,select,textarea,a[href],[tabindex="0"]')].filter(
    (item) => !item.disabled && item.getClientRects().length,
  );
  if (event.shiftKey && document.activeElement === items[0]) {
    event.preventDefault();
    items.at(-1)?.focus();
  } else if (!event.shiftKey && document.activeElement === items.at(-1)) {
    event.preventDefault();
    items[0]?.focus();
  }
}

export function Workspace() {
  const [screen, showScreen] = useState({});
  const [dialog, showDialog] = useState(null);
  const [notice, showNotice] = useState('');
  useLayoutEffect(() => {
    setScreen = showScreen;
    setDialog = showDialog;
    setNotice = showNotice;
    const icon =
      '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85">' +
      glyphs['chevron-down'] +
      '</svg>';
    document.documentElement.style.setProperty(
      '--chevron',
      'url("data:image/svg+xml,' + encodeURIComponent(icon) + '")',
    );
    window.addEventListener('hashchange', render);
    document.addEventListener('keydown', handleKeys);
    starting = true;
    render();
    starting = false;
    return () => {
      window.removeEventListener('hashchange', render);
      document.removeEventListener('keydown', handleKeys);
      clearTimeout(timer);
      document.body.style.overflow = '';
    };
  }, []);
  return (
    <>
      <header id="nav">{screen.nav}</header>
      <main id="main" data-page={screen.page} key={screen.key}>
        {screen.content}
      </main>
      <div
        id="overlay"
        hidden={!dialog}
        className={dialog?.slide ? 'slide' : ''}
        onClick={(event) => {
          if (event.target === event.currentTarget) closeModal();
        }}
      >
        {dialog && (
          <section
            className="popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            key={dialog.key}
            style={{ width: dialog.width }}
          >
            <div className="popuphead between">
              <h2 id="dialog-title">{dialog.title}</h2>
              <button className="iconbtn" aria-label="Close" onClick={closeModal}>
                {ic('x', 21)}
              </button>
            </div>
            <div className="popbody">{dialog.content}</div>
          </section>
        )}
      </div>
      <div id="toast" className={notice ? 'on' : ''} role="status" aria-live="polite">
        {notice}
      </div>
    </>
  );
}
