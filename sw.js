// 앱처럼 설치하고, 인터넷이 없어도 열리게 합니다. 입력한 숫자는 저장하거나 보내지 않습니다.
// 인터넷이 되면 항상 새 파일을 먼저 받으므로, index.html 만 고쳐 올리면 설치한 앱에도 반영됩니다.
const CACHE = 'fincalc-1';   // 뾰토이즘과 같은 주소를 쓰므로 이름을 꼭 fincalc- 로 시작하게 두세요.
const HOME = new URL('./', self.location).href;
const FILES = ['manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'];
const WAIT = 3000;           // 이만큼 답이 없으면 저장해 둔 것을 씁니다.

self.addEventListener('install', e => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll([HOME, ...FILES].map(f => new Request(f, { cache: 'no-cache' })));
  await self.skipWaiting();
})()));

self.addEventListener('activate', e => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('fincalc-') && name !== CACHE) await caches.delete(name);
  await self.clients.claim();
})()));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url.split(/[?#]/)[0].replace(/index\.html$/, '');
  if (url === HOME || FILES.some(f => url === HOME + f)) e.respondWith(newFirst(e, url));
});

async function newFirst(e, key) {
  const cache = await caches.open(CACHE);
  const fresh = fetch(e.request).then(async res => {
    if (res.status === 200) await cache.put(key, res.clone()).catch(() => {});
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  try {
    const res = await Promise.race([fresh, new Promise(done => setTimeout(done, WAIT))]);
    if (res && res.status < 500) return res;
  } catch {}
  return await cache.match(key) || fresh;
}
