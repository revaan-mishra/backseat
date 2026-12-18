const name='backseat-39eb83896d9f';
const root=new URL('./',self.location.href).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(async c=>{for(const path of ['index.html','manifest.webmanifest','icon.png','icon-192.png','apple-touch-icon.png']){const r=await fetch(new URL(path,root),{cache:'reload'});if(!r.ok)throw Error(path);await c.put(new URL(path,root),r)}await self.skipWaiting()})));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(v=>v.startsWith('backseat-')&&v!==name).map(v=>caches.delete(v)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||!e.request.url.startsWith(root))return;
const key=e.request.mode==='navigate'?new URL('index.html',root):e.request;
e.respondWith(caches.open(name).then(async c=>(await c.match(key))||fetch(e.request)))});
