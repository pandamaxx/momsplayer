// All motion on the album stage is driven by the audio clock, including after a seek.
const TAU=Math.PI*2, {sin,cos,pow,abs,max,min,exp}=Math
const el=id=>document.getElementById(id)
const colors={
  eclipse:['#a237ff','#ed90ff','#fa9a41','#ffe497'],
  serpent:['#952cff','#ff4fec','#fda947','#ffecbe'],
  constellation:['#902dc8','#ed7ad7','#ef942c','#ffedab'],
  threshold:['#5344ff','#63cbff','#8cdfff','#ffe9a0'],
  star:['#9637d5','#f884c2','#ff992b','#fff3a8'],
  cards:['#c00b42','#ff4694','#f58c35','#ffddaa'],
  golden:['#df771b','#ffd17a','#ffac23','#fff8b8']
}
function size(canvas,w,h,mult=1) {
  const ratio=min(window.devicePixelRatio||1,1.65)*mult
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
  const ctx=canvas.getContext('2d')
  ctx.setTransform(ratio,0,0,ratio,0,0)
  return ctx
}
function bloom(c,x,y,r,color,alpha) {
  if(alpha<=0||r<.1)return
  const fill=c.createRadialGradient(x,y,0,x,y,r)
  fill.addColorStop(0,color);fill.addColorStop(.28,color+'77');fill.addColorStop(1,color+'00')
  c.globalAlpha=min(1,alpha);c.fillStyle=fill;c.fillRect(x-r,y-r,r*2,r*2)
}
function star(c,x,y,r,color,a=1) {
  if(a<=0)return
  bloom(c,x,y,1.4*r,color,a*.46)
  c.globalAlpha=min(1,a);c.fillStyle=color;c.beginPath()
  c.moveTo(x,y-r);c.quadraticCurveTo(x+.05*r,y-.06*r,x+.66*r,y)
  c.quadraticCurveTo(x+.05*r,y+.06*r,x,y+r)
  c.quadraticCurveTo(x-.05*r,y+.06*r,x-.66*r,y)
  c.quadraticCurveTo(x-.05*r,y-.06*r,x,y-r);c.fill()
}
function arc(c,x,y,r,color,alpha,stroke=1,start=0,end=TAU){
  c.globalAlpha=min(1,alpha);c.strokeStyle=color;c.lineWidth=stroke;c.beginPath()
  c.arc(x,y,r,start,end);c.stroke()
}
const random=(seed=17)=>()=> (seed=Math.imul(48271,seed)&2147483647)/2147483648
function mist(c,W,H,x,y,side,col){
  const r=side*.638, gold='#e4ae6d'
  const rnd=random()
  bloom(c,x,y,r*1.75,col[0],.17)
  c.save();c.translate(x,y)
  for(let i=0;i<2;i++){
    c.scale(-1,1)
    for(let j=0;j<5;j++){
      const rr=r*(.89+j*.064)
      arc(c,0,0,rr,gold,[.2,.49,.27,.14,.34][j],.8,-1.1,1.1)
    }
    for(let k=-51;k<=51;k++){
      const t=k*.0205, r1=r*1.02, r2=r1+(k%5===0?12:k%2?4:6)
      c.globalAlpha=.38;c.beginPath();c.moveTo(r1*cos(t),r1*sin(t));c.lineTo(r2*cos(t),r2*sin(t));c.stroke()
    }
    for(const a of [-.835,-.54,.54,.835]){
      let xx=r*1.146*cos(a),yy=r*1.146*sin(a)
      arc(c,xx,yy,5,gold,.7,.75);star(c,xx,yy,4.5,'#ffde94',.95)
    }
    c.save();c.rotate(-.435)
    c.beginPath();c.ellipse(0,0,side*.923,side*.24,0,0,TAU)
    c.globalAlpha=.33;c.lineWidth=.7;c.strokeStyle=gold;c.stroke()
    star(c,side*.923,0,8,'#ffd694',.91)
    c.restore()
  }
  c.restore()
  for(let i=0;i<48;i++){
    const xx=rnd()*W,yy=rnd()*H
    star(c,xx,yy,1.5+pow(rnd(),3)*7,rnd()<.38?col[1]:'#ffda9b',rnd()*.61+.15)
  }
}
function waves(c,{W,H,x,y,side},t,col,amount,mode,data,playing){
  let [lo,mid,hi,hit]=data
  const compact=W<side*1.6
  if(compact)y+=side*.511
  const length=max(x,W-x)+10
  const unit=compact?min(side*.10,W*.085):min(side*.235,W*.14)
  const factor=.52+amount*(.52+lo*.62+mid*.22+hit*.34)
  const rnd=random(251)
  c.save();c.translate(x,y);c.globalCompositeOperation='lighter'
  for(let dir of [-1,1]){
    c.save();c.scale(dir,1)
    const start=compact?0:side*.47, span=length-start
    const Y=(v,p)=>{
      const b=v*6.27+p*.7+t*.67+dir*.18
      const env=compact?1:.88+.22*sin(5*v-.2)
      return env*unit*factor*(sin(b)*.34+sin(b*1.79+t*.3+p*1.8)*.32+cos(3.35*b-t*.77+p*.34)*.086+.28*p*sin(v*11+1+t*.23)+.08*sin(p*.6+v*23+t*.57))
    }
    bloom(c,start+span*.27,0,unit*2.1,col[0],.24)
    if(mode==='live'){
      // Layer translucent violet silk, bright filaments and a warm counter-melody.
      const count=W<600?24:36, steps=Math.ceil(span/3.2)
      for(let k=-4;k<count;k++){
        let p=(k/count-.5)*2.65
        if(k===-1||k===-2)p=.13
        if(k===-3||k===-4)p=-1.46
        const gold=k===-3||k===-4||k>count-4
        c.beginPath()
        for(let i=0;i<=steps;i++){
          let v=i/steps, yy=Y(v,p), ripple=(sin(i*.63+t*2.2)+sin(i*1.83-t*2.8))*(.4+hi*.76)
          if(k<0)yy+=ripple*(k===-1?1:.48)
          c.lineTo(start+span*v,yy)
        }
        if(k===-2||k===-4){
          for(const [s,a] of [[.46,.024],[.24,.05],[.115,.09],[.046,.19]]){
            c.lineWidth=unit*s;c.strokeStyle=gold?col[2]:col[0];c.globalAlpha=a;c.stroke()
          }
        }
        c.strokeStyle=k===-1?'#f9c8ff':k===-3?col[3]:gold?col[2]:k%5===0?col[1]:col[0]
        c.globalAlpha=k<0?.74:gold?.17:.12+rnd()*.25
        c.lineWidth=k<0?1.46:.56+rnd()*.58;c.stroke()
        if(k===-1||k===-3){
          for(let i=0;i<24;i++){
            const u=rnd()
            star(c,start+span*u,Y(u,p),1+pow(rnd(),3)*7*(.82+hi*.4),gold?col[2]:col[1],.65*amount)
          }
        }
      }
      for(let i=0;i<Math.min(750,span*1.7);i++){
        const u=(rnd()+t*.012)%1,v=rnd()-.5,xx=start+span*u
        const yy=Y(u,.13)+unit*v*abs(v)*(rnd()*4+.2)
        const r=.42+rnd()*1.1
        c.fillStyle=rnd()<.52?col[1]:col[3];c.globalAlpha=.17+.75*rnd()
        c.fillRect(xx,yy,r,r)
      }
      // Each line samples a different frequency band.
      if(playing)for(let i=0;i<48;i++){
        const u=i/48,yy=Y(u,.13),z=data[4+i%24]
        c.fillStyle=col[1];c.globalAlpha=.13+.12*hit
        c.fillRect(start+span*u,yy-unit*z*.34,1.25,unit*z*.68)
      }
    }
    for(let k=0;k<62;k++){
      const u=(rnd()+t*.009)%1, xx=start+span*u, yy=(rnd()-.5)*unit*(mode==='live'?3.9:5.6)
      const brightness=.42+.39*sin(t*1.5+k)+hi*.21
      star(c,xx,yy,1+rnd()**6*7+hit*3,k%3?col[3]:col[1],brightness)
    }
    c.restore()
  }
  c.restore()
}
function coverLights(c,s,t,col,data,scene,amount,mode) {
  const [lo,mid,hi,hit]=data
  c.clearRect(0,0,s,s)
  if(mode==='off')return
  c.save();c.scale(s,s);c.globalCompositeOperation='lighter'
  const glint=(x,y,hue,v)=>{bloom(c,x,y,.045+.12*lo,hue,v*amount);star(c,x,y,.012+.042*hit,col[3],(hi+.24)*amount)}
  if(scene==='eclipse'){
    glint(.643,.176,col[2],.25+lo*.8)
    arc(c,.643,.176,.035+lo*.03,col[3],(.15+hit*.4)*amount,.0016)
    glint(.85,.255,col[0],.12+.55*mid)
    glint(.41,.57,col[1],.1+hit*.6)
  }else if(scene==='constellation'){
    // Glints sit on the cover's compass rose, embroidered stars and winged eye.
    glint(.187,.154,col[2],.18+.59*lo)
    glint(.601,.326,col[1],.12+.4*mid)
    bloom(c,.458,.662,.026+.047*lo,col[0],amount*(.14+.38*lo))
    const stars=[[.083,.073],[.259,.041],[.554,.045],[.302,.417],[.895,.533],
      [.901,.587],[.721,.61],[.605,.634],[.125,.646],[.11,.889],[.895,.891]]
    stars.forEach(([x,y],i)=>{
      const power=.5*data[4+i*2]+.5*hit
      star(c,x,y,.004+power*.022,i%2?col[1]:col[3],amount*(.12+power*.86))
    })
  }else if(scene==='threshold'){
    bloom(c,.53,.82,.15+lo*.25,col[1],(.18+.5*lo)*amount)
    let gr=c.createLinearGradient(.55,.73,.55,1)
    gr.addColorStop(0,'#b2f3ff');gr.addColorStop(1,'#4ba3ff00')
    c.fillStyle=gr;c.globalAlpha=(.12+.43*mid)*amount;c.beginPath()
    c.moveTo(.435,.78);c.lineTo(.65,.78);c.lineTo(.84,1);c.lineTo(.16,1);c.fill()
  }else if(scene==='star'){
    // Follow the gold filament from the guitar to the star above the hand.
    const path=[[.421,.516],[.452,.488],[.489,.48],[.56,.487],[.607,.477],[.654,.444],
      [.693,.431],[.707,.38],[.746,.363],[.762,.344],[.751,.324],[.735,.299],[.729,.26]]
    for(let i=0;i<4;i++){
      const u=((t*.42+i*.25)%1)*(path.length-1),k=Math.floor(u),f=u-k
      const [x,y]=path[k],[xx,yy]=path[k+1]
      star(c,x+(xx-x)*f,y+(yy-y)*f,.005+.018*hi,col[3],(.3+.6*mid)*amount)
    }
    glint(.729,.261,col[2],.16+.67*lo)
    glint(.665,.52,col[3],.07+.38*mid)
    glint(.246,.698,col[2],.08+.54*hit)
  }else if(scene==='cards'){
    // Light the pips, the ink spiral and the crown, leaving the portrait clear.
    const marks=[[.17,.301],[.734,.337],[.76,.69],[.538,.25]]
    marks.forEach(([x,y],i)=>{
      const strength=(data[5+5*i]+hit)*.5
      bloom(c,x,y,.02+.06*strength,col[i%2],amount*(.12+strength*.75))
      star(c,x,y,.006+strength*.029,col[3],amount*(.15+.8*strength))
    })
    glint(.37,.143,col[2],.08+lo*.52)
    glint(.952,.23,col[0],.09+mid*.46)
  }else if(scene==='serpent'){
    glint(.856,.538,col[1],.16+.62*lo);glint(.464,.155,col[0],.27+.5*hi)
    for(let i=0;i<16;i++){
      let v=(i/16+t*.14)%1
      bloom(c,.721+.045*sin(11*v-.2),.18+v*.37,.032,col[2],(.19+mid*.45)*amount)
    }
  }
  const rnd=random(401)
  // Light filaments track a strip above the lettering. The mix stays low at rest.
  if(mode==='live'){
    const strength=amount*(.24+.55*mid+.45*lo+.5*hit)
    const curve=(x,p)=>.708+(.028+lo*.019)*sin(9*x+1.3*t+p)+(.009+.015*mid)*sin(19*x-1.1*t-p)+p*.017*sin(6*x-t)
    for(let k=-2;k<12;k++){
      let phase=k===-2?.05:k===-1?-1.1:(k-6)/6
      c.beginPath()
      for(let j=0;j<=165;j++){
        const x=j/165
        c.lineTo(x,curve(x,phase)+.0018*(sin(j*2.43)+cos(j*.96+t)))
      }
      if(k<0){
        for(const [w,a] of [[.056,.08],[.024,.15],[.009,.24],[.0026,.82]]){
          c.globalAlpha=min(1,strength*a)
          c.lineWidth=w;c.strokeStyle=k===-1?col[2]:w<.008?col[1]:col[0];c.stroke()
        }
      }else{
        c.globalAlpha=min(.22,.19*strength);c.lineWidth=.00125;c.strokeStyle=col[1];c.stroke()
      }
    }
    for(let j=1;j<15;j++){
      const u=(j*.056+t*.028)%1
      star(c,u,curve(u,.05),.004+.012*hi+(j%3===0?.007:0),col[3],strength)
    }
  }
  // A low spectrum hugs the inside of the artwork, away from the portrait.
  if(mode==='live')for(let j=0;j<2;j++)for(let k=0;k<72;k++){
    const a=k/72, x=j===0?.5-a*.495:.5+a*.495
    const y=.708+(.028+lo*.019)*sin(9*x+1.3*t)+(.009+.015*mid)*sin(19*x-1.1*t)
    const h=.082*data[4+(k%24)]*amount
    c.fillStyle=k%4?col[1]:col[3];c.globalAlpha=.22+hi*.21
    c.fillRect(x,y-h*.5,.002,h+.001)
  }
  for(let i=0;i<100;i++){
    const x=rnd(),y=(rnd()+400-(.018+rnd()*.034)*t)%1
    if(x>.24&&x<.76&&y<.54)continue
    star(c,x,y,.0014+rnd()**5*.011+hit*.004,i%3?col[3]:col[1],amount*(.29+.37*sin(i+t*2)+hi*.47))
  }
  c.restore()
}
export function createLights(audio,album){
  let base=document.createElement('canvas'),scene,points,take=0,config,board,art,geo,prev=-1
  const c=el('universe'),v=el('veil'),f=el('frame'),host=el('stage')
  const zero=new Array(album.stride).fill(0)
  const active=()=>colors[config.golden?'golden':scene]||colors.eclipse
  function layout(){
    if(!config)return
    const W=host.clientWidth,H=host.clientHeight,side=f.offsetWidth,x=f.offsetLeft+side/2,y=f.offsetTop+side/2
    geo={W,H,side,x,y}
    board=size(c,W,H);art=size(v,side,side)
    mist(size(base,W,H),W,H,x,y,side,active())
    draw()
  }
  function draw(){
    if(!geo)return
    const time=audio.currentTime||0,tick=time*album.fps,step=Math.floor(tick),u=tick-step
    const signal=points?zero.map((_,k)=>{
      const index=step*album.stride+k
      const val=points[index]||0, next=points[index+album.stride]??val
      return (val+(next-val)*u)/255
    }):zero
    const {W,H,side}=geo, col=active(),t=time*.77
    board.clearRect(0,0,W,H);board.drawImage(base,0,0,W,H)
    if(config.mode!=='off')waves(board,geo,t,col,config.level,config.mode,signal,!audio.paused)
    coverLights(art,side,t,col,signal,scene,config.level,config.mode)
  }
  let raf=0
  function loop(now){
    raf=0
    if(document.hidden||audio.paused||config.mode==='off')return
    if(now-prev>=31){draw();prev=now}
    raf=requestAnimationFrame(loop)
  }
  function restart(){if(!raf)raf=requestAnimationFrame(loop)}
  audio.addEventListener('playing',restart)
  for(const e of ['seeked','pause','loadedmetadata'])audio.addEventListener(e,draw)
  document.addEventListener('visibilitychange',restart)
  new ResizeObserver(layout).observe(host);new ResizeObserver(layout).observe(f)
  document.fonts.ready.then(layout)
  return {
    layout,
    update(settings){config=settings;layout();restart()},
    async setTrack(track,settings){
      const token=++take
      scene=track.scene;config=settings;points=null;layout()
      try{
        const response=await fetch('media/'+track.id+'.bin?v='+track.rev)
        if(!response.ok)throw Error('No cue data')
        const bytes=new Uint8Array(await response.arrayBuffer())
        if(token===take){points=bytes;draw();restart()}
      }catch{ /* Playback can continue without the effect data. */ }
    }
  }
}
export function surprise(heart,reduced,onFinish){
  const canvas=el('surprise'),W=innerWidth,H=innerHeight,ctx=size(canvas,W,H)
  const start=performance.now(),rnd=random(),stars=Array.from({length:heart?164:72},()=>[rnd(),rnd(),rnd(),rnd()])
  function frame(now){
    let t=reduced?2:(now-start)/1000
    ctx.clearRect(0,0,W,H)
    if(now-start>(reduced?2200:4700)){onFinish();return}
    if(heart){ctx.fillStyle='#0c0619';ctx.globalAlpha=Math.min(.79,t,4.7-t);ctx.fillRect(0,0,W,H)}
    stars.forEach(([a,b,d,k],i)=>{
      if(heart){
        const ang=i/stars.length*TAU,z=min(W,H)*.023,progress=1-(1-min(1,t/(1.05+d*.78)))**3
        const x=W*.5+z*16*sin(ang)**3,y=H*.46-z*(13*cos(ang)-5*cos(2*ang)-2*cos(3*ang)-cos(4*ang))
        star(ctx,a*W*(1-progress)+x*progress,b*H*(1-progress)+y*progress,3+9*k,i%4?'#ffce7a':'#f8b4ff',min(1,4.7-t))
      }else{
        let v=(t-a*3.5)/1.1
        if(v<0||v>1)return
        const x=b*W*1.4-v*W*.42,y=v*H
        ctx.globalAlpha=.53;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+22,y-22*H/(.42*W));ctx.strokeStyle='#ffdb93';ctx.stroke()
        star(ctx,x,y,4+k*9,'#ffe09c')
      }
    })
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
}
