const version = 'cyb-v2-BUILD_ID'
self.addEventListener('install', (event) =>
  event.waitUntil(
    caches.open(version).then(async (c) => {
      const r = await fetch('./', { cache: 'reload' })
      if (!r.ok) throw Error()
      const source = await r.clone().text()
      if (!source.includes('web2engine') && !source.includes('data-Web2')) throw Error()
      await c.put('./', r)
      const e = source.match(/data-file="(engine-[a-f0-9]+\.js)"/)
      if (e) await c.add('./' + e[1])
      await self.skipWaiting()
    }),
  ),
)
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith('cyb-v2-') && key !== version) await caches.delete(key)
      await self.clients.claim()
    })(),
  ),
)
self.addEventListener('fetch', (event) => {
  const req = event.request,
    u = new URL(req.url),
    base = new URL(self.registration.scope)
  if (req.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return
  const file = u.pathname.slice(base.pathname.length)
  if (!file || file === 'index.html') {
    event.respondWith(fetch(req).catch(() => caches.match('./')))
  } else if (/^(engine|python)-[a-f0-9]+\.(js|json)$/.test(file)) {
    event.respondWith(
      (async () => {
        const c = await caches.open(version),
          stored = await c.match(req)
        if (stored) return stored
        const r = await fetch(req)
        if (r.ok) await c.put(req, r.clone()).catch(() => {})
        return r
      })(),
    )
  }
})
