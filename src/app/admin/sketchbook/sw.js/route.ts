/**
 * Lets the sketchbook open with no signal. Always tries the network first, so a
 * new version or a login redirect is never hidden by the saved copy.
 */
const WORKER = `
const C = 'sketchbook-1', PAGE = '/admin/sketchbook';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.mode !== 'navigate' || u.pathname !== PAGE) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok && !r.redirected) { const copy = r.clone(); e.waitUntil(caches.open(C).then((c) => c.put(PAGE, copy))); }
    return r;
  }).catch(async () => (await caches.match(PAGE)) || Response.error()));
});`;

export function GET(): Response {
  return new Response(WORKER, {
    headers: {
      'content-type': 'text/javascript; charset=utf-8',
      'cache-control': 'no-cache',
      'service-worker-allowed': '/admin/sketchbook',
    },
  });
}
