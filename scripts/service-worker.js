const scope=self.registration.scope
const prefix='cityatlas-'+scope+'-'
const key=prefix+'VERSION_HASH'
const files=/*ASSETS*/[]
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(key).then(cache=>cache.addAll(files.map(path=>new Request(new URL(path,scope),{cache:'reload'})))))
})
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const id of await caches.keys())if(id.startsWith(prefix)&&id!==key)await caches.delete(id)
  await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(scope))return
  const url=new URL(e.request.url)
  if(url.pathname===new URL(scope).pathname)url.pathname+='index.html'
  url.search=''
  e.respondWith((async()=>{
    const cached=await (await caches.open(key)).match(url.href)
    return cached||fetch(e.request)
  })())
})
