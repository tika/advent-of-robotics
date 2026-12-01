import { useEffect, useRef } from 'react'
import type { Frame } from '../physics'
export default function GateCanvas({frame,frames,running}:{frame:Frame;frames:Frame[];running:boolean}){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const c=ref.current;if(!c)return;const ctx=c.getContext('2d');if(!ctx)return
  const role=(name:string)=>getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const w=800,h=420;c.width=w*2;c.height=h*2;ctx.scale(2,2)
  ctx.fillStyle=role('--canvas');ctx.fillRect(0,0,w,h)
  ctx.strokeStyle=role('--figure-grid');ctx.lineWidth=1
  for(let x=0;x<w;x+=25){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
  for(let y=0;y<h;y+=25){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
  ctx.font='14px '+role('--font-math');ctx.fillStyle=role('--muted-foreground');ctx.fillText('NORTH POLE / GATE TEST RIG',24,29);ctx.fillText('TOP VIEW · 120 Hz',w-168,29)
  const ox=375,oy=263,len=168
  ctx.strokeStyle=role('--figure-axis');ctx.lineWidth=1;ctx.setLineDash([3,6]);ctx.beginPath();ctx.arc(ox,oy,len,-Math.PI/2,0);ctx.stroke();ctx.setLineDash([])
  for(const [i,a] of [Math.PI/6,Math.PI/2,Math.PI/4].entries()){
    const x=ox+Math.cos(a)*220,y=oy-Math.sin(a)*220
    ctx.fillStyle=i===frame.stage?role('--primary'):role('--surface-raised');ctx.fillRect(x-28,y-15,56,30);ctx.fillStyle=i===frame.stage?role('--primary-foreground'):role('--muted-foreground');ctx.fillText(['30°','90°','45°'][i],x-10,y+4)
  }
  ctx.strokeStyle=role('--gold');ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath();ctx.moveTo(ox,oy);ctx.lineTo(ox+Math.cos(frame.target)*len,oy-Math.sin(frame.target)*len);ctx.stroke();ctx.setLineDash([])
  ctx.save();ctx.translate(ox,oy);ctx.rotate(-frame.q);ctx.shadowColor=role('--primary');ctx.shadowBlur=12;ctx.fillStyle=role('--figure-arm');ctx.fillRect(0,-7,len,14);ctx.shadowBlur=0;ctx.fillStyle=role('--foreground');ctx.fillRect(len-14,-10,12,20);ctx.restore()
  ctx.fillStyle=role('--surface-raised');ctx.fillRect(ox-23,oy-22,46,44);ctx.strokeStyle=role('--figure-axis');ctx.strokeRect(ox-23,oy-22,46,44);ctx.fillStyle=role('--primary');ctx.beginPath();ctx.arc(ox,oy,9,0,Math.PI*2);ctx.fill();ctx.fillStyle=role('--primary-foreground');ctx.beginPath();ctx.arc(ox,oy,3,0,Math.PI*2);ctx.fill()
  for(let i=0;i<3;i++){const px=80+i*63;const progress=running?(frame.t*55+i*63)%180:0;ctx.fillStyle=i===1?role('--figure-parcel'):role('--gold');ctx.fillRect(px+progress,oy-10,27,26);ctx.strokeStyle=role('--figure-ribbon');ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(px+progress+13,oy-10);ctx.lineTo(px+progress+13,oy+16);ctx.moveTo(px+progress,oy+2);ctx.lineTo(px+progress+27,oy+2);ctx.stroke()}
  ctx.strokeStyle=role('--border');ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(52,oy-27);ctx.lineTo(333,oy-27);ctx.moveTo(52,oy+32);ctx.lineTo(333,oy+32);ctx.stroke()
  ctx.fillStyle=role('--muted-foreground');ctx.font='13px '+role('--font-math');ctx.fillText('INCOMING GIFTS →',70,oy+53)
  ctx.fillStyle=role('--canvas-track');ctx.fillRect(24,345,752,53);ctx.strokeStyle=role('--figure-grid');ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(24,372);ctx.lineTo(776,372);ctx.stroke()
  for(const [key,color] of [['target',role('--gold')],['q',role('--figure-arm')]] as const){ctx.strokeStyle=color;ctx.beginPath();frames.forEach((f,i)=>{const x=24+f.t/9*752,y=395-f[key]/1.9*46;if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y)});ctx.stroke()}
  ctx.fillStyle=role('--muted-foreground');ctx.fillText('ANGLE',27,337);ctx.fillStyle=role('--gold');ctx.fillText('--- TARGET',672,337)
 },[frame,frames,running])
 return <canvas ref={ref} className="gate-canvas" aria-label={`Gift gate angle ${(frame.q*180/Math.PI).toFixed(1)} degrees; target ${(frame.target*180/Math.PI).toFixed(0)} degrees`} />
}
