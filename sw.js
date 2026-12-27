const prefix='svetofor-'+self.registration.scope+'-'
const key=prefix+'flat-7'
const files=['./','index.html','style.css','icon.svg','manifest.webmanifest','engine.js','audio.js','view.js','app.js']
self.oninstall=e=>e.waitUntil((async()=>{
  const cache=await caches.open(key)
  await cache.addAll(files.map(file=>new Request(file,{cache:'reload'})))
  await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==key)await caches.delete(name)
  await self.clients.claim()
})())
self.onfetch=e=>{
  if(e.request.method==='GET')e.respondWith(caches.open(key).then(async c=>(await c.match(e.request))||fetch(e.request)))
}



