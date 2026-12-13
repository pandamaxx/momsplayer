const shell='mom-shell-140cd31ec849'
const songs='for-mom-music'
const assets=['./','index.html','style.css','opening.js','app.js','offline.js','lights.js','app.webmanifest','cosmos.webp','icons/icon-192.png','icons/icon-512.png','icons/eye.svg','icons/starline.svg','fonts/cinzel.ttf','fonts/manrope.ttf','fonts/greatvibes.ttf']
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const store=await caches.open(shell)
  const album=await fetch('album.json',{cache:'reload'})
  if(!album.ok)throw new Error('Album unavailable')
  const {tracks,opening}=await album.clone().json()
  await store.put('album.json',album)
  const artwork=tracks.flatMap(t=>['.jpg','.bin'].map(ext=>'media/'+t.id+ext+'?v='+t.rev))
  if(opening?.photo)artwork.push(opening.photo)
  await store.addAll(assets.concat(artwork).map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('mom-shell-')&&key!==shell)await caches.delete(key)
  await self.clients.claim()
})()))
// Android Chrome seeks with byte ranges. Synthesize 206 from one verified local MP3.
async function play(request){
  const cached=await (await caches.open(songs)).match(request.url)
  if(!cached)return fetch(request)
  const range=request.headers.get('range')
  if(!range)return cached
  const blob=await cached.blob(),n=blob.size
  const match=/^bytes=(\d*)-(\d*)$/.exec(range)
  const failure=()=>new Response(null,{status:416,headers:{'Content-Range':'bytes */'+n}})
  if(!match||(!match[1]&&!match[2]))return failure()
  const from=match[1]?Number(match[1]):Math.max(n-Number(match[2]),0)
  const to=match[1]&&match[2]?Math.min(n-1,Number(match[2])):n-1
  if(from>=n||from>to)return failure()
  return new Response(blob.slice(from,to+1,'audio/mpeg'),{status:206,headers:{
    'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(to-from+1),
    'Content-Range':'bytes '+from+'-'+to+'/'+n
  }})
}
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url)
  if(req.method!=='GET'||url.origin!==location.origin)return
  if(url.pathname.endsWith('.mp3'))return event.respondWith(play(req))
  event.respondWith((async()=>{
    const cache=await caches.open(shell)
    const result=await cache.match(req.mode==='navigate'?'index.html':req,{ignoreSearch:true})
    return result||fetch(req)
  })())
})
