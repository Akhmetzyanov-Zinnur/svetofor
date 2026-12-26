const key='svetofor-'+self.registration.scope+'-1'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','index.html','style.css','icon.svg','manifest.webmanifest','engine.js','audio.js','view.js','app.js'])))
self.onfetch=e=>{
  if(e.request.method==='GET')e.respondWith(caches.open(key).then(async c=>(await c.match(e.request))||fetch(e.request)))
}
