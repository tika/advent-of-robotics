import {useEffect,useRef,useState} from 'react'
import type {Frame} from '../physics'
export default function GateCanvas({frame,frames,tolerance}:{frame:Frame;frames:Frame[];tolerance:number}){
 const ref=useRef<HTMLCanvasElement>(null),[fontsLoaded,setFontsLoaded]=useState(false)
 useEffect(()=>{let live=true;void document.fonts.ready.then(()=>{if(live)setFontsLoaded(true)});return()=>{live=false}},[])
 useEffect(()=>{
  const c=ref.current,ctx=c?.getContext('2d');if(!c||!ctx)return
  const style=getComputedStyle(document.documentElement),role=(n:string)=>style.getPropertyValue(n).trim()
  const bg=role('--background'),muted=role('--muted-foreground'),surface=role('--surface'),border=role('--border'),green=role('--primary'),gold=role('--gold'),red=role('--danger')
  c.width=1600;c.height=820;ctx.scale(2,2);ctx.fillStyle=bg;ctx.fillRect(0,0,800,410)
  const rect=(x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
  const line=(x:number,y:number,x2:number,y2:number,color:string,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
  const ox=330,oy=262,len=170,R=238,mono=(px:number)=>px+'px '+role('--font-mono')
  const present=(x:number,y:number,w:number)=>{rect(x-w/2,y-w*.8,w,w*.8,3,red);ctx.fillStyle=gold;ctx.fillRect(x-w*.09,y-w*.8,w*.18,w*.8);ctx.beginPath();ctx.arc(x-w*.14,y-w*.86,w*.13,0,7);ctx.arc(x+w*.14,y-w*.86,w*.13,0,7);ctx.fill()}
  rect(ox-250,oy-20,220,40,20,surface,border);present(ox-140,oy+11,26)
  ctx.fillStyle=muted;ctx.font=mono(13);ctx.textAlign='center';ctx.fillText('GIFT CHUTE',ox-140,oy+42)
  ctx.strokeStyle=border;ctx.lineWidth=1.5;ctx.setLineDash([2,8]);ctx.lineCap='round';ctx.beginPath();ctx.arc(ox,oy,len+16,-1.95,.12);ctx.stroke();ctx.setLineDash([])
  for(const [i,a] of [Math.PI/6,Math.PI/2,Math.PI/4].entries()){
   const x=ox+Math.cos(a)*R,y=oy-Math.sin(a)*R,active=i===frame.stage,done=i<frame.stage
   if(done)present(x,y-14,22)
   rect(x-28,y-14,56,30,9,active?green:surface,active?green:border)
   ctx.fillStyle=active?bg:muted;ctx.font='15px '+role('--font-math');ctx.textAlign='center';ctx.fillText(['30°','90°','45°'][i],x,y+6)
  }
  ctx.fillStyle=muted;ctx.font=mono(13);ctx.textAlign='left';ctx.fillText('BINS',ox+Math.cos(Math.PI/6)*R+36,oy-Math.sin(Math.PI/6)*R+5)
  const target=-frame.target,band=Math.max(tolerance,1.5)*Math.PI/180
  ctx.globalAlpha=.22;ctx.fillStyle=gold;ctx.beginPath();ctx.moveTo(ox,oy);ctx.arc(ox,oy,R-18,target-band,target+band);ctx.closePath();ctx.fill();ctx.globalAlpha=1
  for(const a of [-.12,1.95]){const x=ox+Math.cos(a)*(len+16),y=oy-Math.sin(a)*(len+16);ctx.save();ctx.translate(x,y);ctx.rotate(-a);rect(-7,-14,14,28,7,red);ctx.restore();ctx.fillStyle=red;ctx.font=mono(13);ctx.textAlign='center';ctx.fillText('STOP',ox+Math.cos(a)*(len+44),oy-Math.sin(a)*(len+44)+4)}
  ctx.save();ctx.translate(ox,oy);ctx.rotate(-frame.q);rect(0,-14,len,28,14,green);ctx.fillStyle=bg;ctx.font=mono(13);ctx.textAlign='center';ctx.fillText('GATE',len*.62,5);ctx.restore()
  ctx.fillStyle=surface;ctx.beginPath();ctx.arc(ox,oy,26,0,7);ctx.fill();ctx.strokeStyle=border;ctx.lineWidth=1;ctx.stroke()
  ctx.fillStyle=gold;ctx.beginPath();ctx.arc(ox,oy,15,0,7);ctx.fill();ctx.fillStyle=bg;ctx.beginPath();ctx.arc(ox,oy,5,0,7);ctx.fill()
  ctx.textAlign='left';ctx.fillStyle=muted;ctx.font='12px '+role('--font-mono');ctx.fillText('ANGLE',28,330);ctx.fillStyle=green;ctx.fillText('— measured',105,330);ctx.fillStyle=gold;ctx.fillText('— target ±'+tolerance+'°',270,330)
  const plot={x:28,y:348,w:744,h:44}
  rect(plot.x,plot.y,plot.w,plot.h,3,surface);for(let i=1;i<3;i++)line(plot.x+i*plot.w/3,plot.y,plot.x+i*plot.w/3,plot.y+plot.h,border)
  for(const [key,color] of [['target',gold],['q',green]] as const){ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();frames.forEach((f,i)=>{const x=plot.x+f.t/9*plot.w,y=plot.y+plot.h-f[key]/1.95*plot.h;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.stroke()}
  let hits=0
  for(const f of frames){if(f.hits>hits){const x=plot.x+f.t/9*plot.w;line(x,plot.y,x,plot.y+plot.h,red,2);hits=f.hits}}
 },[frame,frames,tolerance,fontsLoaded])
 return <canvas ref={ref} className="gate-canvas" aria-label={`Gift gate angle ${(frame.q*180/Math.PI).toFixed(1)} degrees; target ${(frame.target*180/Math.PI).toFixed(0)} degrees; ${frame.hits} hard-stop hits`}/>
}
