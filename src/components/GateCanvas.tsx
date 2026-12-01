import {useEffect,useRef,useState} from 'react'
import type {Frame} from '../physics'
export default function GateCanvas({frame,frames,running,tolerance}:{frame:Frame;frames:Frame[];running:boolean;tolerance:number}){
 const ref=useRef<HTMLCanvasElement>(null),[fontsLoaded,setFontsLoaded]=useState(false)
 useEffect(()=>{let live=true;void document.fonts.ready.then(()=>{if(live)setFontsLoaded(true)});return()=>{live=false}},[])
 useEffect(()=>{
  const c=ref.current,ctx=c?.getContext('2d');if(!c||!ctx)return
  const style=getComputedStyle(document.documentElement),role=(n:string)=>style.getPropertyValue(n).trim()
  const bg=role('--background'),fg=role('--foreground'),muted=role('--muted-foreground'),surface=role('--surface'),border=role('--border'),green=role('--primary'),gold=role('--gold'),red=role('--danger')
  c.width=1600;c.height=820;ctx.scale(2,2);ctx.fillStyle=bg;ctx.fillRect(0,0,800,410)
  const rect=(x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
  const line=(x:number,y:number,x2:number,y2:number,color:string,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
  // A little workshop robot watches the same physical experiment as the player.
  ctx.lineWidth=1;ctx.strokeStyle=border;ctx.beginPath();ctx.moveTo(24,28);ctx.quadraticCurveTo(400,92,776,28);ctx.stroke()
  for(let i=0;i<13;i++){const x=34+i*60,y=29+29*Math.sin(i/12*Math.PI);line(x,y,x,y+9,border);ctx.fillStyle=i%3===0?red:i%3===1?gold:green;ctx.beginPath();ctx.ellipse(x,y+12,3,5,0,0,7);ctx.fill()}
  rect(67,128,76,66,19,surface,border);rect(57,87,98,65,23,fg);rect(68,99,77,36,13,surface)
  ctx.fillStyle=green;for(const x of [89,123]){ctx.beginPath();ctx.arc(x,116,5,0,7);ctx.fill()}
  line(92,137,116,137,muted,2);rect(45,107,11,25,5,gold);rect(156,107,11,25,5,gold)
  ctx.fillStyle=red;ctx.beginPath();ctx.moveTo(63,91);ctx.quadraticCurveTo(70,35,133,68);ctx.lineTo(149,89);ctx.fill();rect(55,83,104,15,7,fg);ctx.fillStyle=fg;ctx.beginPath();ctx.arc(135,66,12,0,7);ctx.fill()
  line(76,163,57,205,gold,12);line(134,163,161,201,gold,12)
  const ox=364,oy=272,len=170
  rect(28,220,310,68,12,surface,border)
  for(let x=44;x<330;x+=22){line(x,230,x,278,border,2)}
  for(let i=0;i<3;i++){const x=48+i*81+(running?frame.t*43%42:0);rect(x,232,34,34,3,i%2?red:gold);line(x+17,232,x+17,266,fg,3);line(x,249,x+34,249,fg,3)}
  ctx.strokeStyle=border;ctx.lineWidth=1;ctx.setLineDash([3,6]);ctx.beginPath();ctx.arc(ox,oy,len,-1.95,.12);ctx.stroke();ctx.setLineDash([])
  for(const [i,a] of [Math.PI/6,Math.PI/2,Math.PI/4].entries()){
   const x=i===1?ox+45:ox+Math.cos(a)*220,y=i===1?117:oy-Math.sin(a)*220
   rect(x-30,y-17,60,34,5,i===frame.stage?green:surface,i===frame.stage?green:border)
   ctx.fillStyle=i===frame.stage?bg:muted;ctx.font='15px '+role('--font-math');ctx.textAlign='center';ctx.fillText(['30°','90°','45°'][i],x,y+5)
  }
  const target=-frame.target,band=tolerance*Math.PI/180
  ctx.globalAlpha=.15;ctx.fillStyle=gold;ctx.beginPath();ctx.moveTo(ox,oy);ctx.arc(ox,oy,len+10,target-band,target+band);ctx.closePath();ctx.fill();ctx.globalAlpha=1
  line(ox,oy,ox+Math.cos(target)*len,oy+Math.sin(target)*len,gold,2)
  for(const a of [-.12,1.95]){const x=ox+Math.cos(a)*(len+6),y=oy-Math.sin(a)*(len+6);ctx.save();ctx.translate(x,y);ctx.rotate(-a);rect(-5,-13,10,26,3,red);ctx.restore()}
  ctx.save();ctx.translate(ox,oy);ctx.rotate(-frame.q);rect(0,-9,len,18,6,green);rect(len-18,-12,14,24,3,fg);for(let x=30;x<len-25;x+=32){ctx.fillStyle=surface;ctx.beginPath();ctx.arc(x,0,2,0,7);ctx.fill()}ctx.restore()
  rect(ox-27,oy-26,54,52,10,surface,border);ctx.fillStyle=gold;ctx.beginPath();ctx.arc(ox,oy,13,0,7);ctx.fill();ctx.fillStyle=bg;ctx.beginPath();ctx.arc(ox,oy,5,0,7);ctx.fill()
  ctx.textAlign='left';ctx.fillStyle=muted;ctx.font='12px '+role('--font-mono');ctx.fillText('ANGLE',28,330);ctx.fillStyle=green;ctx.fillText('— measured',105,330);ctx.fillStyle=gold;ctx.fillText('— target ±'+tolerance+'°',270,330)
  const plot={x:28,y:348,w:744,h:44}
  rect(plot.x,plot.y,plot.w,plot.h,3,surface);for(let i=1;i<3;i++)line(plot.x+i*plot.w/3,plot.y,plot.x+i*plot.w/3,plot.y+plot.h,border)
  for(const [key,color] of [['target',gold],['q',green]] as const){ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();frames.forEach((f,i)=>{const x=plot.x+f.t/9*plot.w,y=plot.y+plot.h-f[key]/1.95*plot.h;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.stroke()}
  let hits=0
  for(const f of frames){if(f.hits>hits){const x=plot.x+f.t/9*plot.w;line(x,plot.y,x,plot.y+plot.h,red,2);hits=f.hits}}
 },[frame,frames,running,tolerance,fontsLoaded])
 return <canvas ref={ref} className="gate-canvas" aria-label={`Gift gate angle ${(frame.q*180/Math.PI).toFixed(1)} degrees; target ${(frame.target*180/Math.PI).toFixed(0)} degrees; ${frame.hits} hard-stop hits`}/>
}
