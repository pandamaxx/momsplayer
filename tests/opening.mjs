import {strict as assert} from 'node:assert'
import {readFile} from 'node:fs/promises'
import {duration,penPlan,pen,timing,startOpening} from '../dist/opening.js'

const data=JSON.parse(await readFile(new URL('../dist/album.json',import.meta.url),'utf8'))
const config=data.opening||{lines:['For Mom,','hello','hello','love!']}
const plan=penPlan(config.lines)
assert.equal(duration,4000)
assert.equal(timing(0,false).ink,0)
assert.equal(timing(2600,false).ink,1)
assert.equal(timing(3680,false).opacity,1)
assert.equal(timing(4000,false).opacity,0)
assert.equal(timing(0,true).ink,1)
const points=plan.strokes.flatMap(s=>s.points)
for(const p of points){
  assert(p.x>=0&&p.x<600&&p.y>=0&&p.y<432,'Handwriting leaves its frame')
}
let ink=0
const ctx={beginPath(){},moveTo(){},lineTo(){},stroke(){ink++},clearRect(){ink=0},setTransform(){}}
const write=pen(ctx,plan)
write(0)
assert.equal(ink,0)
write(.5)
const midway=ink
write(1)
assert(midway>0&&midway<ink)
assert.equal(ink,points.length-plan.strokes.length)
const complete=ink
// Simulate a phone frame clock, including returning to the player by timeout
// after an Android tab has suspended animation frames.
const children={img:{getAttribute(){},complete:false},canvas:{getContext:()=>ctx},i:{style:{}},p:{}}
const opening={style:{},setAttribute(k,v){this[k]=v},querySelector:k=>children[k],classList:{add(){}}}
let replay
const stage={},note={append(button){replay=button},close(){this.closed=true}}
globalThis.document={getElementById:id=>({opening,stage,note})[id],createElement:()=>({})}
let render,timeout,now=0
globalThis.performance={now:()=>now}
globalThis.requestAnimationFrame=f=>{render=f;return 1}
globalThis.cancelAnimationFrame=()=>{render=null}
globalThis.setTimeout=(f,ms)=>{assert.equal(ms,4000);timeout=f;return 2}
globalThis.clearTimeout=()=>{timeout=null}
const reduced={matches:false}
startOpening(config,reduced)
assert.equal(ink,0)
assert(stage.inert&&!opening.hidden)
assert.equal(opening['aria-label'],config.lines.join(' '))
if(config.photo)assert.equal(children.img.src,config.photo)
render(1600)
assert(ink>0&&ink<complete&&!children.i.hidden)
render(2600)
assert(ink===complete&&children.i.hidden)
render(3840)
assert.equal(opening.style.opacity,'0.5')
render(4000)
assert(!stage.inert&&opening.hidden&&!timeout&&!render)
now=4123
replay.onclick()
assert(note.closed&&stage.inert&&ink===0)
timeout()
assert(opening.hidden&&!stage.inert&&!render)
reduced.matches=true
replay.onclick()
assert(ink===complete&&children.i.hidden)
render(now+duration)
assert(opening.hidden&&!stage.inert)
console.log('Verified handwriting bounds, four-second timing, replay, background timeout and reduced motion.')
