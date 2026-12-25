/* RNGC app helper (Nov 12 2026). Lets phones install the club site as an app and opens pages already seen when
   the signal drops (golf courses). The page always tries the network first, so updates show up right away; falls back to
   the last saved copy when the network fails or takes over 3 seconds. Only this site's own files; sign-in,
   scores, store and maps calls go straight to the network and are never saved here. */
const CACHE = 'rngc-v2';
/* Dec 11 2026: the club server now lives at /api/ on this same address; those calls always go straight to the network, never saved. */   /* Dec 9 2026: .json data (course list, cards) also checks the network first, so a new course shows on the next open */
/* The first open saves what the next one needs with no signal: the home page, the golf screen, and the scripts, styles, fonts
   and logo each of them loads. The list is read from the pages themselves, so it always matches their ?v= tags. A file
   already saved is skipped. It runs after the page has loaded, and gives up waiting after 25 seconds. */
const start = async () => {
  const c = await caches.open(CACHE), here = u => new URL(u).origin === location.origin;
  const add = async u => { if (here(u) && !await c.match(u)) await c.add(u).catch(() => {}); };
  await add(location.origin + '/assets/app/icon-192.png');
  for (const p of ['/', '/scorecard/']) {
    try {
      const page = location.origin + p, res = await fetch(page, { cache: 'no-cache' });
      if (!res.ok) continue;
      const html = await res.clone().text();
      await c.put(page, res);
      const files = [...html.matchAll(/<(?:script|link|img)\b[^<>]*?\s(?:src|href)="([^"$?]+\.(?:js|css|webmanifest|svg|webp)(?:\?v=[^"$]*)?)"/g)].map(m => new URL(m[1], page).href);
      await Promise.all([...new Set(files)].map(add));
      const fonts = (css, base) => Promise.all([...css.matchAll(/url\(['"]?([^'"()]+\.woff2)/g)].map(m => add(new URL(m[1], base).href)));
      await fonts(html, page);
      for (const f of files.filter(f => /\.css(\?|$)/.test(f))) { const css = await c.match(f); if (css) await fonts(await css.text(), f); }
    } catch (x) {}
  }
};
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(Promise.race([start(), new Promise(ok => setTimeout(ok, 25000))]).catch(() => {})); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'rngc-photos').map(k => caches.delete(k)))).then(() => self.clients.claim())); });
/* live event alerts (Nov 13 2026): the club server sends big shots, trash talk and "we're live" */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Raider Nation Golf Club', {
    body: d.body || '', icon: '/assets/app/icon-192.png', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/', self.location.origin).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) if (new URL(c.url).origin === self.location.origin && 'focus' in c)
      return (c.navigate ? c.navigate(url).catch(() => c) : Promise.resolve(c)).then(w => (w || c).focus());
    return clients.openWindow(url);
  }));
});
/* Speed pass (Nov 27 2026): files the page loads with a version tag (?v=) never change under that tag, so the phone uses
   its saved copy and only goes to the network for a new tag; old tags of the same file are dropped. Fonts work the
   same way. Pictures show the saved copy at once and refresh it in the background. The page itself still checks the
   network first, so a new version (new tags) shows on the next open. Rule: every edit to a script or style bumps its ?v=. */
const keep = (cache, r, res) => {
  if (!res.ok || res.type !== 'basic') return;
  const u = new URL(r.url);
  cache.put(r, res.clone()).then(() => u.search ? cache.keys().then(ks => Promise.all(ks.map(k => {
    const ku = new URL(k.url);
    return ku.pathname === u.pathname && ku.search !== u.search ? cache.delete(k) : null;
  }))) : null).catch(() => {});
};
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname === '/sw.js' || u.pathname.endsWith('.mobileconfig')) return;
  const tagged = /(^|&)v=/.test(u.search.slice(1)) && /\.(js|css)$/.test(u.pathname);
  const font = /\.woff2$/.test(u.pathname);
  const pic = (!u.search || /(^|&)v=/.test(u.search.slice(1))) && u.pathname.startsWith('/assets/') && /\.(webp|png|jpe?g|svg|gif)$/i.test(u.pathname);
  if (tagged || font || pic) {
    e.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(r);
      if (hit && !pic) return hit;   /* a saved ?v= file or font is final: no network at all */
      const net = fetch(r).then(res => { keep(cache, r, res); return res; });
      if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
      return net;
    })());
    return;
  }
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    /* the page and untagged scripts skip the phone's 10-minute web cache, so a new app version shows on the next open */
    const fresh = r.mode === 'navigate' || /\.(html|js|css|webmanifest|json)$/.test(u.pathname) || u.pathname.endsWith('/');
    const net = fetch(r, fresh ? { cache: 'no-cache' } : undefined).then(res => { if (res.ok && res.type === 'basic') cache.put(r, res.clone()).catch(() => {}); return res; });
    net.catch(() => {});
    const slow = new Promise(ok => setTimeout(ok, 3000)).then(() => cache.match(r, { ignoreSearch: r.mode === 'navigate' }));
    try {
      const first = await Promise.race([net, slow]);
      if (first) return first;
      return await net;
    } catch (err) {
      const hit = await cache.match(r, { ignoreSearch: r.mode === 'navigate' }) || (r.mode === 'navigate' && await cache.match('/'));
      if (hit) return hit;
      throw err;
    }
  })());
});
