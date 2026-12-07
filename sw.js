/* 毛选共读 Service Worker · V5 */
const CACHE = 'maoxuan-v5';
const SHELL = [
  './maoxuan.html',
  './index.html',
  './articles.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];
const CDN = [
  'https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-cloud-sdk@dev/lib/index.global.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(
      keys.filter(k => k !== CACHE).map(k => caches.delete(k))
    )).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 同源应用壳与数据：缓存优先，后台更新
  if (url.origin === self.location.origin) {
    e.respondWith(
      caches.open(CACHE).then(async cache => {
        const hit = await cache.match(req);
        const net = fetch(req).then(resp => {
          if (resp && resp.ok) cache.put(req, resp.clone());
          return resp;
        }).catch(() => null);
        return hit || net.then(r => r || Response.error());
      })
    );
    return;
  }
  // CDN 静态资源：网络优先，失败回缓存
  if (CDN.some(c => req.url.indexOf(c.replace('https://cdn.jsdelivr.net','')) >= 0) ||
      url.hostname === 'cdn.jsdelivr.net') {
    e.respondWith(
      fetch(req).then(resp => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return resp;
      }).catch(() => caches.match(req).then(r => r || Response.error()))
    );
  }
});
