const get=id=>document.getElementById(id)
const bank='for-mom-music'
const locationFor=t=>'media/'+t.id+'.mp3?v='+t.rev
const format=n=>(n/1000000).toFixed(1)+' MB'
export function offline(album,show){
  const msg=get('status'),button=get('download'),bar=get('progress')
  const tracks=album.tracks,total=tracks.reduce((n,t)=>n+t.bytes,0)
  let busy=false,installPrompt,registration
  get('size').textContent=tracks.length+' songs · '+format(total)+' of music. Save once on this device to listen without a connection.'
  const installed=()=>matchMedia('(display-mode: standalone)').matches
  if(installed())get('install').hidden=true
  window.addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();installPrompt=e;get('help').hidden=true
  })
  window.addEventListener('appinstalled',()=>{
    get('install').hidden=true;get('help').hidden=false;get('help').textContent='Installed. Open For Mom from your home screen.'
  })
  get('install').onclick=async()=>{
    if(installPrompt){
      const event=installPrompt;installPrompt=null
      await event.prompt()
    }else get('help').hidden=!get('help').hidden
  }
  if('serviceWorker'in navigator&&'caches'in window){
    registration=navigator.serviceWorker.register('./sw.js').then(async reg=>{
      if(!reg.active)await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,18000))])
      return true
    }).catch(()=>false)
  }
  async function inspect(){
    const cache=await caches.open(bank)
    const done=await Promise.all(tracks.map(t=>cache.match(locationFor(t))))
    const pending=tracks.filter((t,i)=>!done[i])
    const bytes=total-pending.reduce((n,t)=>n+t.bytes,0)
    return {cache,pending,bytes}
  }
  function complete(){
    get('save').classList.add('done')
    get('save').querySelector('use').setAttribute('href','#i-check')
    get('save').title='Saved offline · Install app'
    get('save').setAttribute('aria-label',get('save').title)
    button.textContent='Saved offline';button.disabled=true;bar.hidden=true
    msg.textContent='All '+tracks.length+' songs are saved on this device.'
  }
  async function refresh(){
    if(busy)return
    if(!await registration){
      button.disabled=true;msg.textContent='Offline saving needs a secure browser window. Open the app directly in Chrome and reload.';return
    }
    try{
      const {pending,bytes}=await inspect()
      if(!pending.length)complete()
      else if(!busy){
        get('save').querySelector('use').setAttribute('href','#i-save')
        button.disabled=false;button.textContent=bytes?'Resume download':'Save album offline'
        if(bytes)msg.textContent=(tracks.length-pending.length)+' of '+tracks.length+' songs saved.'
      }
    }catch{msg.textContent='Allow storage in this browser to save the album.'}
  }
  button.onclick=async()=>{
    if(busy)return
    button.disabled=true;busy=true
    try{
      navigator.storage?.persist?.().catch(()=>{})
      if(!await registration)throw Error('Offline storage is unavailable. Open the app directly in Chrome.')
      const {cache,pending,bytes}=await inspect()
      const estimate=await navigator.storage?.estimate?.()
      if(estimate&&estimate.quota-estimate.usage<total-bytes)throw Error('Free at least '+format(total-bytes)+' on your device, then try again.')
      let loaded=bytes
      bar.hidden=false;bar.max=total;bar.value=loaded;button.textContent='Saving…'
      for(const track of pending){
        const url=locationFor(track)
        const response=await fetch(url,{cache:'no-store'})
        if(response.status!==200)throw Error('Download interrupted. Reconnect and retry.')
        const reader=response.body.getReader(),chunks=[]
        let count=0
        for(;;){
          const {done,value}=await reader.read()
          if(done)break
          count+=value.byteLength;chunks.push(value)
          bar.value=loaded+count
          msg.textContent='Saving '+track.title+' · '+Math.floor(100*bar.value/total)+'%'
        }
        const blob=new Blob(chunks,{type:'audio/mpeg'})
        const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('')
        if(track.bytes!==blob.size||hash!==track.hash)throw Error('This copy could not be verified. Please retry when online.')
        await cache.put(url,new Response(blob,{headers:{'Content-Type':'audio/mpeg','Content-Length':String(count),'Accept-Ranges':'bytes'}}))
        loaded+=count
      }
      if((await inspect()).pending.length)throw Error('Some files are missing. Free space and retry.')
      complete()
      for(const request of await cache.keys()){
        if(!tracks.some(t=>new URL(locationFor(t),document.baseURI).href===request.url))await cache.delete(request)
      }
    }catch(error){
      bar.hidden=true;button.disabled=false;button.textContent='Retry download'
      msg.textContent=error.name==='QuotaExceededError'?'Device storage is full. Free some space and try again.':error instanceof TypeError?'Connection interrupted. Reconnect and retry. Saved songs will be kept.':error.message
    }finally{busy=false}
  }
  get('saveLink').onclick=get('save').onclick=()=>{show('offline');refresh()}
  refresh()
}
