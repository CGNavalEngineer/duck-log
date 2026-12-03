/* Offline shell + satellite tile cache. Tide and weather calls are never cached here (the app keeps its own last good copy). */
const SHELL='tdl-shell-v5',TILES='tdl-tiles-v1',MAX_TILES=1500;
const FILES=['./','index.html','live.js','maps.js','wisdom.js','vendor/leaflet.js','vendor/leaflet.css','manifest.webmanifest','icons/icon.svg','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(SHELL).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==SHELL&&k!==TILES).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
async function trim(c){const ks=await c.keys();for(let i=0;i<ks.length-MAX_TILES;i++)await c.delete(ks[i])}
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.hostname==='server.arcgisonline.com'||u.hostname==='basemap.nationalmap.gov'){
    e.respondWith(caches.open(TILES).then(async c=>{const hit=await c.match(e.request);if(hit)return hit;
      try{const r=await fetch(e.request);if(r.ok){c.put(e.request,r.clone());trim(c)}return r}catch(err){return hit||Response.error()}}));
    return;
  }
  if(u.origin===location.origin){   // stale while revalidate, so a new deploy shows up on the next open
    e.respondWith(caches.open(SHELL).then(async c=>{const hit=await c.match(e.request,{ignoreSearch:true});
      const net=fetch(e.request).then(r=>{if(r.ok)c.put(e.request,r.clone());return r}).catch(()=>hit);
      return hit||net}));
  }
  else if(u.hostname.endsWith('fonts.googleapis.com')||u.hostname.endsWith('fonts.gstatic.com')){
    e.respondWith(caches.open(SHELL).then(async c=>{const hit=await c.match(e.request);return hit||fetch(e.request).then(r=>{c.put(e.request,r.clone());return r}).catch(()=>hit)}));
  }
});
