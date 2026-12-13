import {readFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import vm from 'node:vm'
import {strict as assert} from 'node:assert'
const scope='https://test.invalid/'
const root=new URL('../dist/',import.meta.url)
const key=x=>new URL(x.url||x,scope).href
const listeners={},banks=new Map()
let online=true
async function get(r){
 if(!online)throw Error('Uncached network request: '+key(r))
 let path=new URL(key(r)).pathname.slice(1)||'index.html'
 return new Response(await readFile(new URL(path,root)))
}
const caches={keys:async()=>[...banks.keys()],delete:async k=>banks.delete(k),open:async name=>{
 if(!banks.has(name)){
  let map=new Map()
  const put=async(r,x)=>{map.set(key(r),x.clone())}
  banks.set(name,{put,keys:async()=>[...map.keys()].map(path=>new Request(path)),
   match:async(r,opts)=>{const p=key(r),q=opts?.ignoreSearch?[...map.keys()].find(a=>a.split('?')[0]===p.split('?')[0]):p;return map.get(q)?.clone()},
   addAll:rs=>Promise.all(rs.map(async r=>put(r,await get(r))))})
 }
 return banks.get(name)
}}
let self={registration:{scope},skipWaiting:()=>{},clients:{claim:()=>{}},addEventListener:(n,f)=>listeners[n]=f}
vm.runInNewContext(await readFile(new URL('sw.js',root),'utf8'),{self,caches,URL,Request,Response,fetch:get,location:new URL(scope)})
for(let n of ['install','activate'])await new Promise((resolve,reject)=>listeners[n]({waitUntil:p=>p.then(resolve,reject)}))
const use=(r,options={})=>new Promise(resolve=>listeners.fetch({request:{url:key(r),method:'GET',headers:new Headers(),...options},respondWith:resolve}))
let data=await (await use('album.json')).json()
const expected=JSON.parse(await readFile(new URL('../tracks.json',root),'utf8'))
assert.deepEqual(data.tracks.map(t=>[t.id,t.title,t.scene]),expected.map(t=>[t.id,t.title,t.scene]))
assert.equal(new Set(data.tracks.map(t=>t.hash)).size,expected.length)
const music=await caches.open('for-mom-music')
for(const t of data.tracks){
 const path='media/'+t.id,mp3=path+'.mp3?v='+t.rev
 const response=await use(mp3)
 let buf=Buffer.from(await response.clone().arrayBuffer())
 assert.equal(createHash('sha256').update(buf).digest('hex'),t.hash)
 assert.equal(buf.length,t.bytes)
 await music.put(mp3,response)
 const cover=Buffer.from(await (await use(path+'.jpg?v='+t.rev)).arrayBuffer())
 assert.equal(cover.readUInt16BE(0),0xffd8)
 if(!t.customArt)assert(buf.includes(cover),'Embedded art mismatch for '+t.id)
 const cues=new Uint8Array(await (await use(path+'.bin?v='+t.rev)).arrayBuffer())
 assert.equal(createHash('sha256').update(buf).update(cover).update(cues).digest('hex').slice(0,12),t.rev)
 assert(Math.abs(cues.length/data.stride-t.duration*30)<=1.1)
 for(let j=0;j<4;j++){
  const values=cues.filter((_,index)=>index%data.stride===j)
  assert(Math.max(...values)-Math.min(...values)>180)
 }
 console.log('verified '+t.id+': '+buf.length+' bytes, '+cues.length/data.stride+' cue frames')
}
online=false
assert((await (await use('?open=1',{mode:'navigate'})).text()).includes('id="play"'))
assert((await use('app.webmanifest')).ok)
assert((await use('opening.js')).ok)
if(data.opening?.photo){
 const saved=Buffer.from(await (await use(data.opening.photo)).arrayBuffer())
 assert.deepEqual(saved,await readFile(new URL(data.opening.photo,root)))
 console.log('Verified the complete opening photo offline.')
}
for(const t of data.tracks){
 const path='media/'+t.id,mp3=path+'.mp3?v='+t.rev
 const bytes=Buffer.from(await (await use(mp3)).arrayBuffer())
 for(let suffix of ['.jpg','.bin'])assert((await use(path+suffix+'?v='+t.rev)).ok)
 for(const [range,start,end] of [['0-1',0,2],['1234-1867',1234,1868],['-16',bytes.length-16,bytes.length],['7734-',7734,bytes.length],['99999999-',-1,0]]){
  const result=await use(mp3,{headers:new Headers({Range:'bytes='+range})})
  assert.equal(result.status,start<0?416:206)
  if(start>=0)assert.deepEqual(Buffer.from(await result.arrayBuffer()),bytes.subarray(start,end))
 }
}
console.log('Offline app, cover, cue and MP3 byte-range checks passed.')
