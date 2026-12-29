import { useEffect, useRef, useState } from 'react';

export async function outreachRequest(path, data) {
  if (!/^https?:$/.test(location.protocol)) throw new Error('Open the local dashboard server to use AI or Gmail.');
  const options = data === undefined ? {} : {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  };
  let response;
  try { response = await fetch('/api/outreach/' + path, options); }
  catch { throw new Error('Outreach services are unavailable. You can copy a manual draft or retry.'); }
  let value;
  try { value = await response.json(); }
  catch { throw new Error('AI and Gmail are unavailable here. Copy a manual draft or contact your workspace administrator.'); }
  if (!response.ok) {
    const error = new Error(value.error || 'Outreach request failed.');
    error.status = response.status;
    throw error;
  }
  return value;
}

export function useOutreachServices() {
  const [status, setStatus] = useState(null);
  const [connecting, setConnecting] = useState(false);
  const [connectUrl, setConnectUrl] = useState('');
  const [error, setError] = useState('');
  const active = useRef(true);
  const popup = useRef(null);

  async function refresh() {
    try {
      const value = await outreachRequest('status');
      if (active.current) {
        setStatus(value);
        if (value.connected || value.message) {
          setConnecting(false);
          setConnectUrl('');
        }
        if (value.message) setError(value.message);
      }
      return value;
    } catch (reason) {
      if (active.current) setStatus({ aiAvailable: false, gmailAvailable: false, gmailSetup: reason.message });
      return null;
    }
  }

  useEffect(() => {
    active.current = true;
    refresh();
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    return () => { active.current = false; window.removeEventListener('focus', onFocus); };
  }, []);

  useEffect(() => {
    if (!connecting) return;
    const started = Date.now();
    const interval = window.setInterval(async () => {
      const result = await refresh();
      if (!active.current) return;
      if (result?.connected) { popup.current?.close(); popup.current = null; }
      else if (result?.message || popup.current?.closed || Date.now() - started > 600000) {
        setConnecting(false);
        setConnectUrl('');
      }
    }, 1500);
    return () => window.clearInterval(interval);
  }, [connecting]);

  async function connect() {
    setError('');
    setConnecting(true);
    popup.current = window.open('about:blank', 'opraah-gmail', 'popup,width=520,height=720');
    try {
      const { url } = await outreachRequest('gmail/connect', {});
      if (popup.current && !popup.current.closed) popup.current.location.replace(url);
      else setConnectUrl(url);
    } catch (reason) {
      popup.current?.close();
      popup.current = null;
      setError(reason.message);
      setConnecting(false);
    }
  }

  async function disconnect() {
    setError('');
    try {
      const value = await outreachRequest('gmail/disconnect', {});
      if (active.current) setStatus(value);
    } catch (reason) { if (active.current) setError(reason.message); }
  }

  return { status, connecting, connectUrl, error, connect, disconnect, refresh };
}

