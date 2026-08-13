// Service worker：快取 app shell，讓 GitHub Pages 安裝版離線也能開啟。
// 策略：同源請求 network-first（更新能即時傳播）、失敗退快取（離線可用）；
// 跨域（FinMind 查價等）直接放行不快取——股價已有 app 層 localStorage 快取。
// 改動 shell（index.html/sw.js 等）重佈 Pages 時，請 bump VER 觸發更新。
const VER = 'shell-v1';
const SHELL = ['./', 'index.html', 'data.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;   // FinMind 等跨域不經 SW 快取
  e.respondWith(
    fetch(e.request).then(r => {
      const cp = r.clone();
      caches.open(VER).then(c => c.put(e.request, cp));
      return r;
    }).catch(() =>
      caches.match(e.request, { ignoreSearch: true })
        .then(r => r || caches.match('index.html'))
    )
  );
});
