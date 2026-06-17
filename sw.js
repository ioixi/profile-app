// PWA 用 Service Worker
// キャッシュ名のバージョンを上げると、次回アクセス時に古いキャッシュが削除される
const CACHE_NAME = 'folio-cache-v4';

// アプリ本体（GitHub に必ず置くファイル）
const APP_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style-pattern-01.css',
  './css/style-pattern-02.css',
  './css/style-pattern-03.css',
  './css/style-pattern-04.css',
  './icon-192.png',
  './icon-512.png',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js',
  'https://fonts.googleapis.com/css2?family=Mochiy+Pop+One&family=Noto+Sans+JP:wght@400;700;900&display=swap'
];

// GitHub の photos/ に置く「公開してよい固定画像」だけ
// 学生の顔写真など個人情報の画像はここに含めない（担当者がローカルフォルダで渡す）
const REPO_PHOTOS = [
  './photos/school-preview1.jpg',
  './photos/school-preview2.jpg',
  './photos/school-preview3.jpg',
  './photos/school-preview4.jpg',
  './photos/default-face.jpg'
];

// 1件失敗しても他のキャッシュは続行する（画像未配置の段階でも SW を有効化できる）
function addToCacheSafely(cache, url) {
  return cache.add(url).catch(function () {
    console.warn('キャッシュをスキップしました:', url);
  });
}

// インストール時: 上記ファイルをキャッシュに保存
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      const allAssets = APP_ASSETS.concat(REPO_PHOTOS);
      const tasks = [];
      for (let i = 0; i < allAssets.length; i++) {
        tasks.push(addToCacheSafely(cache, allAssets[i]));
      }
      return Promise.all(tasks);
    })
  );
  self.skipWaiting();
});

// 有効化時: 古いバージョンのキャッシュを削除
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then(function (cacheNames) {
      const deleteTasks = [];
      for (let i = 0; i < cacheNames.length; i++) {
        const name = cacheNames[i];
        if (name !== CACHE_NAME) {
          deleteTasks.push(caches.delete(name));
        }
      }
      return Promise.all(deleteTasks);
    }).then(function () {
      return self.clients.claim();
    })
  );
});

// 通信時: キャッシュにあれば返す、なければネットワークから取得して保存
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    caches.match(event.request).then(function (cachedResponse) {
      if (cachedResponse) {
        return cachedResponse;
      }

      return fetch(event.request).then(function (networkResponse) {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then(function (cache) {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      });
    })
  );
});
