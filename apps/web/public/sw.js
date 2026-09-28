const CACHE='lyceum-shell-v24';
const RUNTIME='lyceum-runtime-v24';
const SHARE_CACHE='lyceum-share-v24';
const SHELL=['/','/manifest.webmanifest','/share','/tier-runtime'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method==='POST' && url.pathname==='/share-target'){
   e.respondWith((async()=>{const fd=await e.request.formData();const payload={title:String(fd.get('title')||'Shared doubt'),text:String(fd.get('text')||''),url:String(fd.get('url')||'')};await caches.open(SHARE_CACHE).then(c=>c.put('/latest',new Response(JSON.stringify(payload),{headers:{'Content-Type':'application/json'}})));return Response.redirect(new URL('/share?shared=1',self.location.origin),303)})()); return;
 }
 if(e.request.method!=='GET') return;
 e.respondWith(caches.match(e.request).then(cached=>cached||fetch(e.request).then(r=>{const copy=r.clone();caches.open(RUNTIME).then(c=>c.put(e.request,copy));return r}).catch(()=>cached)));
});
self.addEventListener('sync',e=>{if(e.tag!=='lyceum-offline-sync')return;e.waitUntil((async()=>{const clients=await self.clients.matchAll({includeUncontrolled:true,type:'window'});for(const c of clients)c.postMessage({type:'LYCEUM_FLUSH_OFFLINE'});})())});
self.addEventListener('periodicsync',e=>{if(e.tag!=='lyceum-spaced-review')return;e.waitUntil((async()=>{const clients=await self.clients.matchAll({includeUncontrolled:true,type:'window'});for(const c of clients)c.postMessage({type:'LYCEUM_SR_REFRESH'})})())});
