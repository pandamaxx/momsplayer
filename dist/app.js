import {startOpening} from './opening.js'
import {createLights,surprise} from './lights.js'
import {offline} from './offline.js'
const $=id=>document.getElementById(id)
const audio=$('audio'), seek=$('seek'), play=$('play')
const compactMotion=matchMedia('(prefers-reduced-motion: reduce)')
const time=sec=>Math.floor(sec/60)+':'+String(Math.floor(sec%60)).padStart(2,'0')
function show(id){document.querySelector('dialog[open]')?.close();$(id).showModal()}
document.querySelectorAll('dialog').forEach(d=>{
  d.querySelector('.close').onclick=()=>d.close()
  d.onclick=e=>{if(e.target===d&&e.clientX!==0&&!inside(d,e))d.close()}
})
function inside(el,e){let r=el.getBoundingClientRect();return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom}
let warning
function toast(s){
  clearTimeout(warning);$('notice').textContent=s;$('notice').classList.add('visible')
  warning=setTimeout(()=>$('notice').classList.remove('visible'),3300)
}
function status(name,label,symbol){
  $(name).title=label;$(name).setAttribute('aria-label',label)
  if(symbol)$(name).querySelector('use').setAttribute('href','#i-'+symbol)
}
function mark(el,state){el.setAttribute('aria-pressed',String(state))}
function paint(el){el.style.setProperty('--filled',(el.value-el.min)/(el.max-el.min)*100+'%')}
let saved={}
try{saved=JSON.parse(localStorage.getItem('mom-player')||'{}')}catch{}
let album
try{album=await fetch('album.json').then(r=>r.json())}
catch(e){
  $('opening').hidden=true
  $('title').textContent='Album not installed'
  $('artist').textContent='See the project README to load your music.'
  throw e
}
$('artist').textContent=album.artist
if(album.note)$('note').querySelector('p').textContent=album.note
startOpening(album.opening,compactMotion)
const songs=album.tracks,lights=createLights(audio,album)
let idx=Math.max(0,songs.findIndex(t=>t.id===saved.id)),order=[],pointer=0,mode=saved.repeat||0,shuffle=!!saved.shuffle
let config={mode:compactMotion.matches?'off':saved.fx||'live',level:saved.level||.8,golden:!!saved.golden,unlocked:!!saved.unlocked}
let dragging=false,stamp=0
function persist(){
  try{localStorage.setItem('mom-player',JSON.stringify({id:songs[idx].id,pos:audio.ended?0:audio.currentTime,repeat:mode,shuffle,vol:audio.volume,fx:config.mode,level:config.level,golden:config.golden,unlocked:config.unlocked}))}catch{}
}
function reorder(){
  order=songs.map((t,i)=>i)
  if(shuffle){
    order.splice(idx,1)
    for(let i=order.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]
    }
    order.unshift(idx)
  }
  pointer=order.indexOf(idx)
  mark($('shuffle'),shuffle)
}
function refreshRepeat(){
  mark($('repeat'),mode>0);$('repeat').classList.toggle('one',mode===2)
  status('repeat',['Repeat off','Repeat album','Repeat track'][mode])
}
function updatePos(){
  if(dragging)return
  seek.value=audio.currentTime;paint(seek)
  $('elapsed').textContent=time(audio.currentTime)
  seek.setAttribute('aria-valuetext',time(audio.currentTime)+' of '+time(+seek.max))
  if(Date.now()-stamp>2500){persist();stamp=Date.now()}
}
function onPlay(){
  const playing=!audio.paused
  status('play',playing?'Pause':'Play',playing?'pause':'play')
  document.querySelectorAll('#songs button').forEach((el,i)=>{
    el.setAttribute('aria-current',String(idx===i))
    el.querySelector('use').setAttribute('href',idx===i&&playing?'#i-wave':'#i-play')
  })
  if(navigator.mediaSession)navigator.mediaSession.playbackState=playing?'playing':'paused'
}
function start(){
  if(audio.error)audio.load()
  audio.play().catch(err=>{if(err.name!=='AbortError')toast(navigator.onLine?'Unable to play. Tap play to retry.':'Save this song while online first.')})
}
function toggle(){if(audio.paused)start();else audio.pause()}
function select(n,auto=true,pos=0){
  idx=n;pointer=order.indexOf(n)
  const t=songs[idx], art='media/'+t.id+'.jpg?v='+t.rev
  audio.src='media/'+t.id+'.mp3?v='+t.rev
  if(pos&&pos<t.duration-1)audio.currentTime=pos
  if(auto)start()
  $('cover').src=art;$('cover').alt=t.title+' album cover'
  $('title').classList.toggle('long',t.title.length>12)
  $('title').textContent=t.title;document.title=t.title+' · For Mom'
  $('duration').textContent=time(Math.round(t.duration));seek.max=t.duration
  lights.setTrack(t,config)
  updatePos();onPlay()
  if('mediaSession'in navigator&&'MediaMetadata'in window){
    navigator.mediaSession.metadata=new MediaMetadata({artist:album.artist,title:t.title,album:album.title,artwork:[{src:new URL(art,document.baseURI).href,type:'image/jpeg'}]})
  }
}
function step(dir){select(order[(pointer+dir+order.length)%order.length])}
function jump(seconds){audio.currentTime=Math.max(0,Math.min(seconds,songs[idx].duration));updatePos()}
function volume(){
  const muted=audio.muted||audio.volume===0
  status('mute',muted?'Unmute':'Mute',muted?'mute':'vol')
  $('volume').value=muted?0:audio.volume;paint($('volume'))
}
let celebrating=false
function celebrate(heart){
  if(celebrating)return
  celebrating=true
  surprise(heart,compactMotion.matches,()=>{celebrating=false})
}
audio.onended=()=>{
  if(mode===2){audio.currentTime=0;start()}
  else if(pointer<order.length-1)step(1)
  else{
    if(document.hidden)document.addEventListener('visibilitychange',()=>celebrate(true),{once:true})
    else celebrate(true)
    if(mode===1)step(1)
    else{audio.currentTime=0;updatePos();onPlay();persist()}
  }
}
audio.onplay=onPlay;audio.onpause=()=>{onPlay();persist()}
audio.ontimeupdate=updatePos
audio.onerror=()=>{onPlay();toast('Track unavailable. Reconnect or choose a saved song.')}
window.addEventListener('pagehide',persist)
document.addEventListener('visibilitychange',()=>{if(document.hidden)persist()})
seek.oninput=()=>{dragging=true;paint(seek);$('elapsed').textContent=time(+seek.value)}
seek.onchange=()=>{dragging=false;jump(+seek.value);persist()}
seek.onpointercancel=()=>{dragging=false;updatePos()}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);play.onclick=toggle
$('shuffle').onclick=()=>{shuffle=!shuffle;reorder();persist();toast(shuffle?'Shuffle on':'Shuffle off')}
$('repeat').onclick=()=>{mode=(mode+1)%3;refreshRepeat();persist();toast($('repeat').title)}
$('mute').onclick=()=>{if(!audio.volume){audio.volume=.75;audio.muted=false}else audio.muted=!audio.muted;volume()}
$('volume').oninput=()=>{audio.muted=false;audio.volume=+$('volume').value;volume();persist()}
audio.volume=saved.vol??1;volume()
if(navigator.mediaSession){
  const actions={play:start,pause:()=>audio.pause(),nexttrack:()=>step(1),previoustrack:()=>step(-1),seekto:e=>jump(e.seekTime),seekforward:e=>jump(audio.currentTime+(e.seekOffset||10)),seekbackward:e=>jump(audio.currentTime-(e.seekOffset||10))}
  for(const [name,fn] of Object.entries(actions))try{navigator.mediaSession.setActionHandler(name,fn)}catch{}
}
$('total').textContent=songs.length+' tracks · '+time(Math.round(songs.reduce((n,t)=>n+t.duration,0)))
songs.forEach((t,i)=>{
  const b=document.createElement('button')
  b.innerHTML='<img alt=""><span class="track"></span><small></small><svg><use href="#i-play"/></svg>'
  b.querySelector('img').src='media/'+t.id+'.jpg?v='+t.rev
  b.querySelector('span').textContent=t.title
  b.querySelector('small').textContent=time(Math.round(t.duration))
  b.onclick=()=>{$('queue').close();select(i)}
  $('songs').append(b)
})
$('list').onclick=()=>show('queue')
$('effects').onclick=()=>show('settings')
function apply(){
  document.querySelectorAll('[data-fx]').forEach(b=>mark(b,b.dataset.fx===config.mode))
  $('level').value=config.level;paint($('level'));$('level').disabled=config.mode==='off'
  $('gold').hidden=!config.unlocked;mark($('gold'),config.golden)
  lights.update(config);persist()
}
document.querySelectorAll('[data-fx]').forEach(b=>b.onclick=()=>{config.mode=b.dataset.fx;apply();$('settings').close()})
$('level').oninput=()=>{config.level=+$('level').value;apply()}
compactMotion.onchange=()=>{if(compactMotion.matches){config.mode='off';apply()}}
function golden(){
  config.unlocked=true;config.golden=!config.golden;apply()
  toast(config.golden?'Golden Serpent unlocked':'Original colors restored')
}
$('gold').onclick=golden
function many(id,count,handler){
  let taps=0,timer
  $(id).onclick=()=>{
    clearTimeout(timer)
    if(++taps>=count){taps=0;handler()}
    else timer=setTimeout(()=>{taps=0},1450)
  }
}
many('brand',3,()=>show('note'));many('moon',5,()=>celebrate(false))
let hold
function begin(){clearTimeout(hold);hold=setTimeout(golden,1100)}
for(const evt of ['pointerup','pointercancel','pointerleave','keyup','blur'])$('serpent').addEventListener(evt,()=>clearTimeout(hold))
$('serpent').onpointerdown=begin
$('serpent').onkeydown=e=>{if(!e.repeat&&['Enter',' '].includes(e.key))begin()}
$('serpent').oncontextmenu=e=>e.preventDefault()
function movie(active){
  document.body.classList.toggle('movie',active)
  if(!active&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})
  lights.layout()
}
$('expand').onclick=$('cinema').onclick=()=>{
  $('settings').close();movie(true)
  document.documentElement.requestFullscreen?.().catch(()=>{})
}
$('stage').addEventListener('click',e=>{
  if(document.body.classList.contains('movie')&&!e.target.closest('header'))movie(false)
})
document.onfullscreenchange=()=>{if(!document.fullscreenElement)movie(false)}
document.addEventListener('keydown',e=>{
  if($('stage').inert)return
  if(e.key==='Escape'&&document.body.classList.contains('movie'))movie(false)
  if(document.querySelector('dialog[open]')||e.target.closest('button,input'))return
  if(e.code==='Space'){e.preventDefault();toggle()}
  if(e.key==='ArrowRight')jump(audio.currentTime+10)
  if(e.key==='ArrowLeft')jump(audio.currentTime-10)
})
reorder();refreshRepeat();select(idx,false,saved.pos);apply();offline(album,show)
