// A complete release is cached before activation. Third-party photos are not cached.
const name='backseat-47b74a3e5fd1';
const root=new URL('./',self.location.href).href;
const shell=['index.html', 'catalogue.js', 'app.js', 'styles.css', 'atlas.webp', 'manifest.webmanifest', 'icon.png', 'icon-192.png', 'apple-touch-icon.png'];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(name);
 try{await Promise.all(shell.map(async path=>{const url=new URL(path,root);const r=await fetch(url,{cache:'reload'});if(!r.ok)throw Error(path);await cache.put(url,r)}));}
 catch(error){await caches.delete(name);throw error}
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await Promise.all((await caches.keys()).filter(k=>k.startsWith('backseat-')&&k!==name).map(k=>caches.delete(k)));await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET'||!event.request.url.startsWith(root))return;
 const key=event.request.mode==='navigate'?new URL('index.html',root):event.request;
 event.respondWith((async()=>{const cache=await caches.open(name);return (await cache.match(key))||fetch(event.request)})());
});
