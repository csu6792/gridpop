// 版本號：每次部署新版前，改這個字串就會觸發「有新版本」提示
const CACHE_NAME = 'gridpop-v1.1.13';

const ASSETS_TO_CACHE = [
  './',
  'index.html',
  'manifest.json',
  'icon-180.png',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png'
];

// 1. 安裝：預先快取（繞過 GitHub Pages 的 HTTP 快取，確保抓到最新檔）
//    不呼叫 skipWaiting：新版先待命，等使用者在畫面上按「立即更新」
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache =>
      Promise.allSettled(
        ASSETS_TO_CACHE.map(file =>
          cache.add(new Request(file, { cache: 'reload' })).catch(err => console.log('cache fail:', file, err))
        )
      )
    )
  );
});

// 2. 啟用：刪除舊版快取並接管頁面
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// 3. 攔截請求：快取優先（版本由 CACHE_NAME 控管）
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(hit => {
      if (hit) return hit;
      return fetch(event.request).then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(event.request, copy));
        }
        return res;
      });
    })
  );
});

// 4. 使用者按「立即更新」時，新版才接管
self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});
