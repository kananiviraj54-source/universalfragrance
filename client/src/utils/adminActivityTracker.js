import { useEffect, useRef } from 'react';

const SESSION_KEY_STORAGE = 'uf_activity_session_id';

export function getActivitySessionId() {
  try {
    let sid = sessionStorage.getItem(SESSION_KEY_STORAGE);
    if (!sid) {
      sid = `S${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      sessionStorage.setItem(SESSION_KEY_STORAGE, sid);
    }
    return sid;
  } catch {
    return 'default';
  }
}

export async function logAdminClientEvent({
  token,
  action,
  entityType = 'workspace',
  entityRef = '',
  summary = ''
}) {
  if (!token || !action) return;
  try {
    await fetch('/api/admin/activity/event', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ action, entityType, entityRef, summary }),
      keepalive: true
    });
  } catch {
    // Non-blocking background telemetry
  }
}

export function useAdminActivityTracker({
  token,
  adminCode,
  workspace,
  moduleKey,
  moduleLabel,
  sourceApp = 'website_admin',
  lastAction = ''
}) {
  const pendingSecRef = useRef(0);
  const lastInteractRef = useRef(Date.now());
  const latestLastActionRef = useRef(lastAction);
  latestLastActionRef.current = lastAction;

  useEffect(() => {
    const markInteract = () => {
      lastInteractRef.current = Date.now();
    };
    window.addEventListener('pointerdown', markInteract, { passive: true });
    window.addEventListener('keydown', markInteract, { passive: true });
    window.addEventListener('focus', markInteract);
    return () => {
      window.removeEventListener('pointerdown', markInteract);
      window.removeEventListener('keydown', markInteract);
      window.removeEventListener('focus', markInteract);
    };
  }, []);

  useEffect(() => {
    if (!token || !adminCode || !moduleKey) return undefined;

    const sessionKey = getActivitySessionId();
    const meta = { workspace, moduleKey, moduleLabel, sourceApp };

    const flush = (minSeconds = 1) => {
      const secs = pendingSecRef.current;
      if (secs < minSeconds) return;
      pendingSecRef.current = 0;
      fetch('/api/admin/activity/ping', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          sessionKey,
          workspace: meta.workspace,
          moduleKey: meta.moduleKey,
          moduleLabel: meta.moduleLabel,
          sourceApp: meta.sourceApp,
          deltaSeconds: Math.min(120, secs),
          lastAction: latestLastActionRef.current || ''
        }),
        keepalive: true
      }).catch(() => {});
    };

    pendingSecRef.current += 1;
    const initTimer = setTimeout(() => {
      flush(1);
    }, 1500);

    const tickTimer = setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      const activeTag = document.activeElement?.tagName || '';
      const insideEmbed = activeTag === 'IFRAME' || activeTag === 'WEBVIEW';
      const activeWindow =
        document.hasFocus() ||
        insideEmbed ||
        Date.now() - lastInteractRef.current < 120000;
      if (!activeWindow) return;

      pendingSecRef.current += 1;
      if (pendingSecRef.current >= 30) {
        flush(1);
      }
    }, 1000);

    const handleVis = () => {
      if (document.visibilityState === 'hidden') {
        flush(1);
      }
    };
    const handleUnload = () => {
      flush(1);
    };

    document.addEventListener('visibilitychange', handleVis);
    window.addEventListener('pagehide', handleUnload);
    window.addEventListener('beforeunload', handleUnload);

    return () => {
      clearTimeout(initTimer);
      clearInterval(tickTimer);
      document.removeEventListener('visibilitychange', handleVis);
      window.removeEventListener('pagehide', handleUnload);
      window.removeEventListener('beforeunload', handleUnload);
      flush(1);
    };
  }, [token, adminCode, workspace, moduleKey, moduleLabel, sourceApp]);
}
