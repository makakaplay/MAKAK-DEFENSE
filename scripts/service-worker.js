const revision = /*REVISION*/;
const assets = /*ASSETS*/;
const scope = new URL(self.registration.scope);
const namespace = 'makak-defense:' + scope.pathname + ':';
const cacheName = namespace + revision;
const start = new URL('index.html',scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache=await caches.open(cacheName);
    await cache.addAll(assets.map(path=>new Request(new URL(path,scope),{cache:'reload'})));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith(namespace)&&key!==cacheName).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request=event.request;
  if(request.method!=='GET'||!request.url.startsWith(scope.href)) return;
  event.respondWith((async () => {
    const cache=await caches.open(cacheName);
    if(request.mode==='navigate') return await cache.match(start)??fetch(request);
    const cached=await cache.match(request,{ignoreSearch:true});
    return cached??fetch(request);
  })());
});
