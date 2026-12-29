import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './reel-preview.css';
import { Icon } from './ui.jsx';
import { safeUrl, thumbUrl } from '../lib/core.js';

const videoId = /^[A-Za-z0-9_-]{11}$/;
const shortcode = /^[A-Za-z0-9_-]+$/;
const savedCovers = import.meta.glob('../data/post-covers/*.jpg', {
  eager: true, query: '?url', import: 'default',
});

// Build preview URLs from validated platform IDs, as in the 50-creator archive.
export function researchMedia(post) {
  if (!post?.url) return null;
  let url;
  try { url = new URL(post.url); } catch { return null; }
  if (url.protocol !== 'https:') return null;
  const host = url.hostname.replace(/^www\./, '');
  const [kind, code] = url.pathname.split('/').filter(Boolean);
  if (post.platform === 'Instagram' && host === 'instagram.com'
    && ['p', 'reel', 'tv'].includes(kind) && shortcode.test(code || '')) {
    return { k: 'ig', kind, code };
  }
  if (post.platform === 'YouTube' && ['youtube.com', 'm.youtube.com', 'youtu.be'].includes(host)) {
    const id = host === 'youtu.be' ? kind : kind === 'watch' ? url.searchParams.get('v') : ['shorts', 'live', 'embed'].includes(kind) ? code : '';
    if (videoId.test(id || '')) return { k: 'yt', v: id };
  }
  return null;
}

function CoverImage({ media, large = false, onUnavailable }) {
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState(false);
  if (!media) return null;
  const sources = [thumbUrl(media, large), thumbUrl(media, !large)];
  if (media.k === 'ig') {
    const saved = savedCovers['../data/post-covers/' + media.code + '.jpg'];
    if (saved) sources.unshift(saved);
    if (/^https?:$/.test(location.protocol)) sources.push('./api/covers/' + media.code);
    sources.push('https://www.instagram.com/p/' + media.code + '/media/?size=t');
  }
  if (media.k === 'yt') sources.push('https://i.ytimg.com/vi/' + media.v + '/default.jpg');
  const fail = () => {
    setLoaded(false);
    setAttempt(attempt + 1);
    if (attempt + 1 === sources.length) onUnavailable?.();
  };
  if (attempt >= sources.length) return null;
  return <img className={'r-cover-image' + (loaded ? ' is-loaded' : '')}
    alt="" src={sources[attempt]} loading={large ? 'eager' : 'lazy'} decoding="async" referrerPolicy="no-referrer"
    onLoad={event => event.currentTarget.naturalWidth >= 32 ? setLoaded(true) : fail()}
    onError={fail} />;
}

export function PostPreviewThumbnail({ post }) {
  const media = researchMedia(post);
  return <span className="r-preview-thumb" aria-hidden="true">
    <Icon name={post.platform === 'Instagram' ? 'ig' : 'yt'} />
    <CoverImage key={post.url} media={media} />
    {media && <span className="r-thumb-play"><Icon name="play" /></span>}
  </span>;
}

// Instagram reports the full embed height, including its own controls.
// Keep its layout width stable and scale the complete frame into the available space.
const reelWidth = 400;

function useReelScale(frame, playing, height) {
  useLayoutEffect(() => {
    if (!playing) return;
    const iframe = frame.current;
    const viewport = iframe.parentElement;
    function fit() {
      const scale = Math.min(viewport.clientWidth / reelWidth, viewport.clientHeight / height);
      iframe.style.transform = 'scale(' + scale + ')';
    }
    const observer = new ResizeObserver(fit);
    observer.observe(viewport);
    fit();
    return () => observer.disconnect();
  }, [frame, playing, height]);
}

export function ResearchMediaPreview({ post }) {
  const media = researchMedia(post);
  const [showEmbed, setShowEmbed] = useState(false);
  const [coverUnavailable, setCoverUnavailable] = useState(false);
  const [retry, setRetry] = useState(0);
  const [embedFailed, setEmbedFailed] = useState(false);
  const reel = media?.k === 'ig' && media.kind === 'reel';
  const [frameHeight, setFrameHeight] = useState(reel ? reelWidth * 16 / 9 + 170 : 650);
  const frame = useRef(null);
  useReelScale(frame, reel && showEmbed, frameHeight);
  const instagram = post.platform === 'Instagram';
  const source = safeUrl(post.url);
  const canEmbed = Boolean(media && (instagram || /^https?:$/.test(location.protocol)));
  const label = instagram ? (media?.kind === 'reel' ? 'Play reel' : 'View post') : 'Play video';

  useEffect(() => {
    if (!showEmbed || !instagram) return;
    function resizeInstagram(event) {
      if (event.origin !== 'https://www.instagram.com' || event.source !== frame.current?.contentWindow) return;
      let message = event.data;
      if (typeof message === 'string') {
        try { message = JSON.parse(message); } catch { return; }
      }
      const height = Number(message?.details?.height);
      if (message?.type === 'MEASURE' && height > 200 && height < 4000) setFrameHeight(Math.ceil(height));
    }
    window.addEventListener('message', resizeInstagram);
    return () => window.removeEventListener('message', resizeInstagram);
  }, [showEmbed, instagram]);

  const openOriginal = () => {
    if (source) window.open(source, '_blank', 'noopener,noreferrer');
  };

  return <div className={'r-preview-media' + (reel ? ' is-reel' : '')}>
    {/* Keep a visible cover available even when a platform restricts embedding. */}
    <div className={'r-media-cover' + (instagram ? ' is-instagram' : '')} hidden={showEmbed}>
      <div className="r-cover-fallback">
        <Icon name={instagram ? 'ig' : 'yt'} />
        <span>{!media || coverUnavailable ? 'Cover unavailable' : 'Loading cover…'}</span>
        {media && coverUnavailable && <button type="button" className="r-retry-cover" onClick={() => {
          setCoverUnavailable(false);
          setRetry(value => value + 1);
        }}>Retry cover</button>}
      </div>
      <CoverImage key={retry} media={media} large onUnavailable={() => setCoverUnavailable(true)} />
      {source && <button type="button" className="r-media-play" onClick={() => {
        if (canEmbed) { setEmbedFailed(false); setShowEmbed(true); }
        else openOriginal();
      }} aria-label={canEmbed ? label + ' in dashboard' : 'Open on ' + post.platform}>
        <Icon name="play" />
        <span>{canEmbed ? label : 'Open on ' + post.platform}</span>
      </button>}
    </div>
    {showEmbed && media && <div className={'r-media-embed' + (instagram ? ' is-instagram' : '')}>
      <iframe
        ref={frame}
        src={instagram ? 'https://www.instagram.com/' + media.kind + '/' + media.code + (reel ? '/embed/' : '/embed/captioned/')
          : 'https://www.youtube-nocookie.com/embed/' + media.v + '?rel=0&autoplay=1'}
        title={post.platform + ' preview by ' + post.name}
        style={instagram ? { height: frameHeight, width: reel ? reelWidth : undefined } : undefined}
        allow="autoplay; encrypted-media; picture-in-picture; clipboard-write; fullscreen"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        onError={() => { setEmbedFailed(true); setShowEmbed(false); }}
      />
    </div>}
    <div className="r-media-actions">
      {showEmbed && <button type="button" onClick={() => setShowEmbed(false)}>Show cover</button>}
      {source && <a href={source} target="_blank" rel="noopener noreferrer">Open on {post.platform} <Icon name="ext" /></a>}
    </div>
    {embedFailed && <p className="r-media-message">The embedded post could not load. Open the original post.</p>}
  </div>;
}

