// tools/precache.mjs supplies "revision" and "files" from the completed Vite build.
const prefix = 'restlicht-pwa-'
const cacheName = prefix + revision

self.addEventListener('install', event => {
  // One atomic write. A missing file or mixed deployment leaves the old release intact.
  // sw.js cannot contain its own hash. The browser manages worker updates separately.
  // Populate Cache Storage only. Writing the HTTP cache during installation
  // can truncate simultaneous GLB reads on the first level start in WebKit.
  const requests = Object.entries(files).map(([url, integrity]) =>
    new Request(url, { cache: 'no-store', integrity }))
  requests.push(new Request('/sw.js', { cache: 'no-store' }))
  event.waitUntil(caches.open(cacheName).then(cache => cache.addAll(requests)))
})

self.addEventListener('activate', event => {
  // No skipWaiting. Active runs keep their own JS chunks, GLBs and textures until closed.
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return
  const url = new URL(event.request.url)
  if (url.origin !== self.location.origin) return
  const path = url.pathname === '/' ? '/index.html' : url.pathname
  if (!(path in files) && path !== '/sw.js') return
  event.respondWith((async () => {
    const cached = await caches.match(path, { cacheName })
    return cached || fetch(path, { integrity: files[path] })
  })())
})
