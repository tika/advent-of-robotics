import {useEffect,useRef,useState} from 'react'
import type {Frame} from '../physics'
export default function GateCanvas({frame,frames,tolerance}:{frame:Frame;frames:Frame[];tolerance:number}){
 const ref=useRef<HTMLCanvasElement>(null),[fontsLoaded,setFontsLoaded]=useState(false),[W,setW]=useState(800)
 useEffect(()=>{const c=ref.current;if(!c)return;const o=new ResizeObserver(([e])=>setW(Math.max(340,Math.min(800,Math.round(e.contentRect.width)))));o.observe(c);return()=>o.disconnect()},[])
 useEffect(()=>{let live=true;void document.fonts.ready.then(()=>{if(live)setFontsLoaded(true)});return()=>{live=false}},[])
 useEffect(()=>{
  const c=ref.current,ctx=c?.getContext('2d');if(!c||!ctx)return
  const style=getComputedStyle(document.documentElement),role=(n:string)=>style.getPropertyValue(n).trim()
  const bg=role('--background'),muted=role('--muted-foreground'),surface=role('--surface'),border=role('--border'),green=role('--primary'),gold=role('--gold'),red=role('--danger')
  const narrow=W<560,oy=narrow?240:300,legendY=oy+(narrow?70:80),H=legendY+80,dpr=Math.min(2,Math.max(1,devicePixelRatio))
  c.width=W*dpr;c.height=H*dpr;ctx.scale(dpr,dpr);ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)
  const rect=(x:number,y:number,w:number,h:number,r:number,fill:string,stroke?:string)=>{ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}}
  const line=(x:number,y:number,x2:number,y2:number,color:string,width=1)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.stroke()}
  const ox=narrow?Math.round(Math.min(W-210,W*.42)):Math.round(Math.min(340,W*.45)),len=narrow?110:150,R=narrow?200:250,bw=narrow?52:56,bh=narrow?36:40,left=narrow?12:28,mono=(px:number)=>px+'px '+role('--font-mono'),label=(t:string,x:number,y:number,color=muted,align:CanvasTextAlign='center')=>{ctx.fillStyle=color;ctx.font=mono(13);ctx.textAlign=align;ctx.fillText(t,x,y)}
  const present=(x:number,y:number,w:number)=>{rect(x-w/2,y-w*.8,w,w*.8,3,red);ctx.fillStyle=gold;ctx.fillRect(x-w*.09,y-w*.8,w*.18,w*.8);ctx.beginPath();ctx.arc(x-w*.14,y-w*.86,w*.13,0,7);ctx.arc(x+w*.14,y-w*.86,w*.13,0,7);ctx.fill()}
  rect(left,oy-22,ox-18-left,44,22,surface,border);present(left+(ox-left)*.3,oy+10,24);if(!narrow)present(left+(ox-left)*.6,oy+10,24);label('PRESENTS IN →',(left+ox-18)/2,oy-34)
  for(const [i,a] of [Math.PI/6,Math.PI/2,Math.PI/4].entries()){
   const x=ox+Math.cos(a)*R,y=oy-Math.sin(a)*R,active=i===frame.stage,done=i<frame.stage
   ctx.strokeStyle=active?green:border;ctx.lineWidth=2;ctx.setLineDash([3,7]);ctx.beginPath();ctx.moveTo(ox+Math.cos(a)*(len+14),oy-Math.sin(a)*(len+14));ctx.lineTo(ox+Math.cos(a)*(R-30),oy-Math.sin(a)*(R-30));ctx.stroke();ctx.setLineDash([])
   rect(x-bw/2,y-bh/2,bw,bh,8,active?green:surface,active?green:border)
   if(done)present(x,y+12,24)
   else{ctx.fillStyle=active?bg:muted;ctx.font='16px '+role('--font-math');ctx.textAlign='center';ctx.fillText(['30°','90°','45°'][i],x,y+6)}
   ctx.fillStyle=active?gold:surface;ctx.beginPath();ctx.arc(x+bw/2,y-bh/2,11,0,7);ctx.fill();if(!active){ctx.strokeStyle=border;ctx.lineWidth=1;ctx.stroke()}
   ctx.fillStyle=active?bg:muted;ctx.font=mono(12);ctx.textAlign='center';ctx.fillText(String(i+1),x+bw/2,y-bh/2+4)
   if(active)label('NEXT',narrow?[x,x+62,x-62][i]:x+70,narrow&&i===0?y+36:y+5,green)
  }
  for(const a of [-.12,1.95]){const x=ox+Math.cos(a)*(len+16),y=oy-Math.sin(a)*(len+16);ctx.save();ctx.translate(x,y);ctx.rotate(-a);rect(-7,-14,14,28,7,red);ctx.restore();label('STOP',ox+Math.cos(a)*(len+46),oy-Math.sin(a)*(len+46)+5,red)}
  ctx.save();ctx.translate(ox,oy);ctx.rotate(-frame.q);rect(0,-17,len,34,17,green);ctx.fillStyle=bg;ctx.font=mono(13);ctx.textAlign='center';ctx.fillText('GATE',narrow?44:58,5);if(frame.stage<3)present(len-(narrow?20:30),9,22);ctx.restore()
  ctx.fillStyle=surface;ctx.beginPath();ctx.arc(ox,oy,24,0,7);ctx.fill();ctx.strokeStyle=border;ctx.lineWidth=1;ctx.stroke()
  ctx.fillStyle=gold;ctx.beginPath();ctx.arc(ox,oy,14,0,7);ctx.fill();ctx.fillStyle=bg;ctx.beginPath();ctx.arc(ox,oy,5,0,7);ctx.fill()
  ctx.textAlign='left';ctx.fillStyle=muted;ctx.font='12px '+role('--font-mono');ctx.fillText('ANGLE',left,legendY);ctx.fillStyle=green;ctx.fillText('— measured',narrow?left+54:105,legendY);ctx.fillStyle=gold;ctx.fillText('— target ±'+tolerance+'°',narrow?left+150:270,legendY)
  const plot={x:left,y:legendY+18,w:W-left*2,h:44}
  rect(plot.x,plot.y,plot.w,plot.h,3,surface);for(let i=1;i<3;i++)line(plot.x+i*plot.w/3,plot.y,plot.x+i*plot.w/3,plot.y+plot.h,border)
  for(const [key,color] of [['target',gold],['q',green]] as const){ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();frames.forEach((f,i)=>{const x=plot.x+f.t/9*plot.w,y=plot.y+plot.h-f[key]/1.95*plot.h;if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y)});ctx.stroke()}
  let hits=0
  for(const f of frames){if(f.hits>hits){const x=plot.x+f.t/9*plot.w;line(x,plot.y,x,plot.y+plot.h,red,2);hits=f.hits}}
 },[frame,frames,tolerance,fontsLoaded,W])
 return <canvas ref={ref} className="gate-canvas" aria-label={`Gift gate angle ${(frame.q*180/Math.PI).toFixed(1)} degrees; target ${(frame.target*180/Math.PI).toFixed(0)} degrees; ${frame.hits} hard-stop hits`}/>
}
