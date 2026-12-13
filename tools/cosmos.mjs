// Render a deterministic two-scale, domain-warped cloud field for the stage.
import {spawnSync} from 'node:child_process'
let seed=1132
const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const grid=Float64Array.from({length:512*512},rnd)
function field(x,y) {
 let a=Math.floor(x), b=Math.floor(y), f=x-a,g=y-b
 f=f*f*(3-2*f);g=g*g*(3-2*g)
 let i=(a&511)+((b&511)<<9),j=((a+1)&511)+((b&511)<<9)
 return (grid[i]*(1-f)+grid[j]*f)*(1-g)+(grid[(i+512)&262143]*(1-f)+grid[(j+512)&262143]*f)*g
}
function fb(x,y,it){
 let v=0,w=.52
 for(let i=0;i<it;i++){v+=field(x,y)*w;w*=.51;let t=x;x=x*1.62-y*1.29+2.5;y=y*1.62+t*1.29+7.21}
 return v
}
const W=2200,H=1400, pixels=Buffer.alloc(W*H*3)
const clamp=x=>Math.max(0,Math.min(255,x))
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 const u=i/W,v=j/H,x=u*5,y=v*3,dx=Math.abs(u-.5),dy=v-.39
 let a=fb(x,y,6),b=fb(x+27,y,6)
 let c=fb(x+1.9*a,y+1.8*b,8),d=fb(x+9+1.5*b,y+a*2,8)
 let line=dy+.23*(a-.5)+.14*Math.sin(4*x+1)*(dx+.3)
 let diffuse=Math.exp(-line*line*16),center=Math.exp(-dy*dy*23-dx*dx*12)
 let clouds=fb(x+c*3,y+d*3,10)
 let n=(clouds*.55+c*.45),p=(n**3.2*2.4+.025)*diffuse
 let veil=.12*Math.exp(-Math.abs(d-.47)*37)*diffuse
 let m=3*rnd()-1.5,idx=(j*W+i)*3
 pixels[idx]=clamp(7+m+62*p+26*center+58*veil)
 pixels[idx+1]=clamp(5+m+16*p+6*center+17*veil)
 pixels[idx+2]=clamp(13+m+111*p+43*center+92*veil)
}
for(let k=0;k<8800;k++){
 let x=Math.floor(rnd()*W),y=Math.floor(rnd()*H),s=.28+rnd()**6*.68
 let f=rnd(),lum=(.12+.88*rnd())*(.4+.6*Math.exp(-((y/H-.38)**2)*9))
 let tint=f<.35?[255,187,116]:f<.7?[211,155,255]:[255,238,233]
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
  let p=((y+j)*W+x+i)*3
  for(let a=0;a<3;a++) pixels[p+a]=clamp(pixels[p+a]+lum*tint[a]*Math.exp(-(i*i+j*j)/(s*s*1.65)))
 }
}
let res=spawnSync('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s',W+'x'+H,'-i','-','-quality','92','dist/cosmos.webp'],{input:pixels})
if(res.status)throw Error(res.stderr.toString())
