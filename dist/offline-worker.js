'use strict';

const prefix = 'rising-stars-shell-';
const release = '01090';
const cacheName = prefix + release;
const maxOnlineWait = 2500;
const shell = new URL('/', self.location.origin).href;
const standalone = new URL('/index.html', self.location.origin).href;
const isHTML = response => response.ok && /^text\/html\b/i.test(response.headers.get('content-type') || '');

const releaseMarker = '<small id="game-release" data-release="' + release + '">';
async function matchesRelease(response) {
  if(!response || !isHTML(response)) return false;
  const html=await response.text();
  return html.includes(releaseMarker)&&!/<script\b[^>]*\bdata-rising-online-runtime(?:[\s=>]|$)/i.test(html);
}

const matchShell = () => caches.match(shell, { cacheName });

async function saveCanonicalShell() {
  const response = await fetch(standalone, { cache: 'reload', credentials: 'omit', redirect: 'error' });
  if (!await matchesRelease(response.clone())) throw new Error('Offline shell release mismatch');
  await (await caches.open(cacheName)).put(shell, response);
}

async function fetchWithOfflineDeadline(request, explicitUpdate = false) {
  const controller = new AbortController();
  let timer;
  try {
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error('Online game did not respond'));
        controller.abort();
      }, explicitUpdate ? 9000 : maxOnlineWait);
    });
    return await Promise.race([fetch(request, explicitUpdate ? { signal: controller.signal, cache: 'no-store' } : { signal: controller.signal }), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('install', event => {
  event.waitUntil(saveCanonicalShell());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

let rebuilding = null;
self.addEventListener('message', event => {
  const repair = event.data?.kind === 'offline-copy-install' && event.data?.release === release;
  if ((!repair && event.data !== 'offline-copy-status') || !event.ports?.[0]) return;
  if (repair) {
    const client = event.source?.url ? new URL(event.source.url) : null;
    if (!client || client.origin !== self.location.origin || client.searchParams.get('intro') === '1') return;
  }
  event.waitUntil((async () => {
    let cached = await matchesRelease(await matchShell().catch(() => undefined)).catch(() => false);
    if (repair && !cached) {
      if (!rebuilding) rebuilding = saveCanonicalShell().catch(() => {}).finally(() => { rebuilding = null; });
      await rebuilding;
      cached = await matchesRelease(await matchShell().catch(() => undefined)).catch(() => false);
    }
    event.ports[0].postMessage({ release, cached });
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.mode !== 'navigate') return;
  const url = new URL(request.url);
  const readPassTrial=url.pathname==='/play-current' && url.searchParams.get('intro')==='1' &&
    url.searchParams.get('scene')==='derby' && url.searchParams.get('demo')==='read-pass' &&
    !url.searchParams.has('update');
  if (url.origin !== self.location.origin || (!readPassTrial && !['/', '/index.html'].includes(url.pathname))) return;
  event.respondWith((async () => {
    const fallback = await matchShell().catch(() => undefined);
    let response;
    try {
      const explicitUpdate=url.searchParams.get('update')==='1';
      response = fallback ? await fetchWithOfflineDeadline(request, explicitUpdate) : await fetch(request, explicitUpdate ? { cache: 'no-store' } : undefined);
      if (response.status < 500) {
        if (url.href === shell && isHTML(response)) {
          // A browser can evict the cache without uninstalling the worker.
          // Rebuild using a separate anonymous request, never the navigation response.
          try {
            if (!fallback && !(await matchShell())) await saveCanonicalShell();
          } catch (_) {} // Storage or refresh failure must not break online play.
        }
        return response;
      }
    } catch (error) {
      if (fallback) return fallback;
      throw error;
    }
    return fallback || response;
  })());
});
