/* Lets the portal be installed as an app. It opens from the copy on the device, then looks for a newer page.
   Only the page itself and its icons are kept here, never orders. */
const CACHE = 'jbe-page';
let JOB = null;
const keyOf = url => { const u = new URL(url); return u.origin + u.pathname; };
const fresh = async k => {
  const x = await fetch(k, { cache: 'no-cache' });
  if (x.ok) await (await caches.open(CACHE)).put(k, x.clone());
  return x;
};
/* gets the newest page and says if it is different from the copy */
const newer = async k => {
  try {
    const hit = await (await caches.open(CACHE)).match(k), a = hit && await hit.text(), x = await fresh(k);
    return !!a && x.ok && a !== await x.text();
  } catch { return false; }
};
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.delete('jbe-portal').then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), k = keyOf(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith((async () => {
    const hit = await (await caches.open(CACHE)).match(k);
    if (!hit) return fresh(k);
    if (r.mode === 'navigate') JOB = newer(k);
    return hit;
  })());
  if (r.mode === 'navigate') e.waitUntil(new Promise(y => setTimeout(y, 50)).then(() => JOB));
});
/* The page asks this each time it opens: is there a newer version? */
self.addEventListener('message', e => {
  if (e.data !== 'check' || !e.source) return;
  const j = JOB || newer(keyOf(e.source.url)); JOB = null;
  e.waitUntil(j.then(n => { if (n) e.source.postMessage('new'); }));
});
