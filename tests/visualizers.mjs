import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createLights} from '../dist/lights.js'

// Compare drawing commands at the same playhead position, changing only the
// music data. This runs without a screen or any of the private recordings.
function canvas(){
  let commands=[]
  const log=(name,...args)=>{
    for(const n of args)if(typeof n==='number')assert(Number.isFinite(n),name)
    commands.push([name,...args])
  }
  const ctx=new Proxy({},{
    get(obj,key){
      if(key==='clearRect')return ()=>{commands=[]}
      if(key.startsWith('create'))return (...args)=>{
        log(key,...args)
        return {addColorStop:(...parts)=>log('stop',...parts)}
      }
      return (...args)=>log(key,...args)
    },
    set(obj,key,value){log(key,value);return true}
  })
  return {getContext:()=>ctx,hash:()=>createHash('sha256').update(JSON.stringify(commands)).digest('hex')}
}

const nodes={
  stage:{clientWidth:390,clientHeight:844,getBoundingClientRect:()=>({left:0,top:0})},
  frame:{offsetWidth:356,getBoundingClientRect:()=>({left:17,top:150})},
  universe:canvas(),veil:canvas()
}
const audio=new EventTarget()
audio.currentTime=1
audio.paused=true
globalThis.document={
  createElement:canvas,getElementById:id=>nodes[id],querySelector:()=>null,
  fonts:{ready:Promise.resolve()},addEventListener(){}
}
globalThis.window={devicePixelRatio:1}
globalThis.ResizeObserver=class {observe(){}}
globalThis.requestAnimationFrame=()=>0
const stride=28,fps=30
const lights=createLights(audio,{stride,fps})
const cues=new Uint8Array(2*fps*stride)
globalThis.fetch=async()=>new Response(cues)
const render=()=>[nodes.universe.hash(),nodes.veil.hash()]

for(const mode of ['shoop','tay','bloom']){
  const config={mode,level:.8}
  // No scene-specific glints should influence this comparison.
  const load=()=>lights.setTrack({id:'test',scene:'test',rev:'1'},config)
  cues.fill(0)
  await load()
  const silent=render()
  cues.fill(220,fps*stride+4,(fps+1)*stride)
  await load()
  const active=render()
  for(const i of [0,1])assert.notEqual(silent[i],active[i],mode+' spectrum response')
  audio.currentTime=1.7
  audio.dispatchEvent(new Event('seeked'))
  assert.notDeepEqual(render(),active)
  audio.currentTime=1
  audio.dispatchEvent(new Event('seeked'))
  assert.deepEqual(render(),active,mode+' seek synchronization')
  lights.update({...config,level:.2})
  assert.notDeepEqual(render(),active,mode+' intensity')
  lights.update({...config,golden:true})
  assert.notDeepEqual(render(),active,mode+' golden palette')
  console.log(mode,'responds to spectrum data on both layers and stays synchronized after seeking')
}
