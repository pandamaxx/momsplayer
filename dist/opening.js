// A small script alphabet drawn with a pressure-sensitive pen. Each pen lift
// starts a fresh path, followed by cubic control points and their endpoints.
// The common entry and exit height lets neighboring letters share a stroke.
const bowl=[0,-12, 4,-16,7,-29,19,-29, 29,-29,26,-13,21,-6, 13,6,1,0,4,-15, 7,-29,19,-33,23,-26]
const down=[25,-29, 22,-15,20,16,35,-12]
const loop=[0,-12, 14,-28,23,-60,14,-61, 6,-62,5,-26,5,-15]
const alphabet={
 F:[52,[-5,-43, -19,-39,-15,-64,16,-65, 42,-66,60,-54,67,-67], [36,-61, 24,-48,39,-3,9,1, -14,4,-15,-21,4,-16], [7,-24, 11,-39,43,-27,48,-38]],
 M:[77,[-8,-41, -19,-49,-5,-65,12,-63, 25,-62,17,-4,2,0, -9,3,6,-12,12,-23, 20,-38,29,-57,34,-62, 37,-65,37,-59,37,-53, 36,-42,36,-13,37,-5, 44,-24,56,-53,66,-63, 71,-68,65,-43,64,-28, 61,-3,64,8,77,-12]],
 a:[35,bowl,down],
 b:[34,[...loop, 4,7,21,1,24,-17, 27,-34,9,-30,17,-18, 21,-13,27,-6,34,-12]],
 d:[36,bowl,[23,-16, 31,-34,39,-61,32,-60, 25,-59,21,-6,24,-2, 28,3,32,-6,36,-12]],
 e:[26,[0,-12, 21,-21,19,-36,9,-27, 1,-20,0,-1,9,0, 16,1,22,-7,26,-12]],
 f:[26,[0,-12, 15,-26,25,-61,15,-61, 6,-61,8,-19,10,6, 11,32,0,35,1,15, 2,-2,20,-4,26,-12]],
 g:[36,bowl,[25,-29, 20,-8,29,28,15,30, -2,32,9,12,22,3, 28,-2,32,-8,36,-12]],
 h:[36,[...loop, 5,-7,5,-1,5,0, 9,-11,15,-30,22,-29, 31,-28,15,-1,24,0, 29,1,33,-8,36,-12]],
 i:[18,[0,-12, 3,-17,6,-25,7,-28, 5,-15,0,17,18,-12],[8,-41, 8,-43,9,-43,9,-41]],
 k:[34,[...loop, 5,-10,5,-3,5,0, 10,-11,15,-29,23,-29, 33,-29,23,-15,10,-14, 22,-17,17,17,34,-12]],
 l:[21,[...loop, 5,7,13,2,21,-12]],
 m:[54,[0,-12, 4,-18,6,-25,7,-28, 7,-23,5,-4,5,0, 12,-16,14,-27,20,-27, 26,-27,21,-6,21,0, 27,-12,32,-29,38,-29, 46,-28,32,-2,41,0, 46,1,51,-7,54,-12]],
 n:[37,[0,-12, 3,-17,5,-23,7,-28, 7,-21,5,-5,5,0, 13,-17,16,-29,23,-29, 32,-30,15,-1,24,0, 29,1,33,-7,37,-12]],
 o:[31,[0,-12, 4,-19,6,-29,16,-29, 30,-29,21,0,11,0, -2,0,4,-29,16,-29, 11,-27,13,-21,18,-19, 24,-16,27,-17,31,-12]],
 p:[37,[0,-12, 5,-20,6,-25,8,-29, 7,-14,5,13,5,27, 5,16,7,-11,16,-23, 27,-38,32,-24,25,-9, 20,2,10,2,11,-4, 13,-9,21,11,37,-12]],
 r:[30,[0,-12, 5,-20,12,-34,7,-32, -1,-28,11,-23,19,-26, 13,-15,10,17,30,-12]],
 s:[27,[0,-12, 6,-20,9,-28,11,-31, 6,-21,22,-12,13,-3, 6,5,-1,-3,4,-6, 8,-9,13,7,27,-12]],
 t:[23,[0,-12, 8,-24,15,-49,13,-51, 11,-49,6,-16,8,-5, 10,6,17,-2,23,-12],[-2,-31, 3,-33,19,-34,24,-34]],
 u:[35,[0,-12, 4,-19,5,-23,6,-28, 2,-9,3,16,17,-9, 21,-16,23,-25,24,-28, 20,-5,21,10,35,-12]],
 v:[31,[0,-12, 4,-20,4,-25,6,-28, 7,-20,3,13,16,-6, 21,-13,25,-33,19,-29, 15,-26,22,-12,31,-12]],
 y:[35,[0,-12, 4,-19,5,-23,6,-28, 2,-9,3,16,17,-9, 21,-16,23,-25,24,-28, 20,-6,29,31,13,31, -4,31,9,12,22,3, 29,-3,32,-8,35,-12]],
 ',':[20,[8,-3, 12,-3,10,7,3,10]],
 ':':[16,[7,-24, 9,-26,9,-23,8,-22],[7,-6, 9,-8,9,-5,8,-4]],
 ')':[23,[2,-37, 19,-31,19,0,1,8]],
 '!':[16,[11,-51, 10,-41,9,-20,8,-13],[7,-3, 8,-5,9,-3,8,-1]],
 ' ':[20],
 '♡':[51,[22,0, 12,-10,-5,-27,4,-36, 12,-44,22,-36,22,-25, 37,-56,65,-34,22,0]]
}

export function penPlan(lines){
  const strokes=[]
  let clock=0
  for(let row=0;row<4;row++){
    const text=lines[row]+(row===3?' ♡':'')
    const size=[1.29,.96,.9,1.18][row]
    const width=[...text].reduce((w,ch)=>w+alphabet[ch][0],0)
    const scale=Math.min(size,548/width)
    let left=(600-scale*width)/2
    const baseline=[101,184,275,381][row]
    let pos=0
    for(const ch of text){
      const [advance,...paths]=alphabet[ch]
      const lift=.85*Math.sin(pos++*1.37)
      for(const path of paths){
        const points=[]
        const add=(x,y)=>{
          const X=left+(x-.32*y)*scale,Y=baseline+(y+lift)*scale
          const prev=points.at(-1)
          let weight=0
          if(prev){
            const dy=Y-prev.y,len=Math.hypot(X-prev.x,dy)
            clock+=len
            const pressure=Math.max(0,dy/(len||1))
            weight=scale*(1.72+3.35*pressure*pressure)
            if(path.length===8&&Math.abs(path[7]-path[1])<4)weight=5.3*scale
          }
          points.push({x:X,y:Y,t:clock,weight})
        }
        add(path[0],path[1])
        for(let j=2;j<path.length;j+=6){
          const [x,y,a,b,c,d,u,v]=path.slice(j-2,j+6)
          const n=Math.ceil((Math.hypot(x-a,y-b)+Math.hypot(a-c,b-d)+Math.hypot(c-u,d-v))/2)
          for(let k=1;k<=n;k++){
            const t=k/n,q=1-t
            add(x*q**3+3*a*q*q*t+3*c*q*t*t+u*t**3,y*q**3+3*b*q*q*t+3*d*q*t*t+v*t**3)
          }
        }
        strokes.push({row,points,color:row===0||ch==='♡'?'#ffdf9e':'#fff7e6'})
        clock+=8
      }
      if(ch===' ')clock+=45
      left+=advance*scale
    }
    clock+=120
  }
  return {strokes,length:clock-120}
}

// Paint only the fresh ink. The last point drives a small glint at the nib.
export function pen(ctx,plan){
  ctx.lineCap='round'
  let index=0,point=1,tip
  return fraction=>{
    const end=fraction*plan.length
    while(index<plan.strokes.length){
      const {color,points}=plan.strokes[index]
      ctx.strokeStyle=color
      for(;point<points.length;point++){
        const a=points[point-1],b=points[point]
        if(b.t>end)return tip
        ctx.lineWidth=b.weight;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
        tip=b
      }
      point=1;index++
    }
    return tip
  }
}

export const duration=4000
export function timing(ms,reduced){
  const unit=n=>Math.min(1,Math.max(0,n))
  return {
    ink:reduced?1:unit((ms-70)/2530),
    opacity:reduced?Number(ms<duration):unit((duration-ms)/320)
  }
}

export function startOpening(config,reduced){
  const screen=document.getElementById('opening')
  const stage=document.getElementById('stage')
  const portrait=screen.querySelector('img')
  const paper=screen.querySelector('canvas')
  const nib=screen.querySelector('i')
  const fallback=screen.querySelector('p')
  let frame,deadline
  function finish(){
    clearTimeout(deadline)
    cancelAnimationFrame(frame)
    screen.hidden=true
    stage.inert=false
  }
  if(!config){screen.hidden=true;return}
  const {lines,photo}=config
  screen.setAttribute('aria-label',lines.join(' '))
  fallback.textContent=lines.join('\n')
  const drawable=lines.length===4&&lines.every(row=>[...row].every(ch=>Object.hasOwn(alphabet,ch)))
  const plan=drawable?penPlan(lines):null
  const context=plan&&paper.getContext('2d')
  if(!context)fallback.hidden=false
  portrait.onerror=()=>{portrait.hidden=true;screen.classList.add('no-photo')}
  if(photo){
    if(portrait.getAttribute('src')!==photo)portrait.src=photo
    if(portrait.complete&&!portrait.naturalWidth)portrait.onerror()
  }else portrait.onerror()
  function show(){
    stage.inert=true
    screen.hidden=false
    screen.style.opacity='1'
    nib.hidden=true
    let write
    if(context){
      context.setTransform(3,0,0,3,0,0)
      context.clearRect(0,0,600,432)
      write=pen(context,plan)
    }
    const start=performance.now()
    function render(now){
      const elapsed=now-start
      if(elapsed>=duration)return finish()
      const {ink,opacity}=timing(elapsed,reduced.matches)
      screen.style.opacity=String(opacity)
      if(write){
        const point=write(ink)
        nib.hidden=!point||ink===1
        if(!nib.hidden){
          nib.style.left=point.x/6+'%'
          nib.style.top=point.y/4.32+'%'
        }
      }
      frame=requestAnimationFrame(render)
    }
    render(start)
    deadline=setTimeout(finish,duration)
  }
  const replay=document.createElement('button')
  replay.textContent='Replay opening'
  replay.className='pill'
  const note=document.getElementById('note')
  replay.onclick=()=>{note.close();show()}
  note.append(replay)
  show()
}
