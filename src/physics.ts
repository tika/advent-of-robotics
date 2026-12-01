export const DT = 1 / 120
export const TARGETS = [Math.PI / 6, Math.PI / 2, Math.PI / 4]
export type Frame = { t: number; q: number; dq: number; target: number; torque: number; effort: number; hits: number; stage: number }
export type World = { frame: Frame; history: {q:number;dq:number}[]; part: number; seed: number; stable: number[]; settled: number[]; chatter: number; previous: number }
export function createWorld(part = 1, seed = 1): World {
  return {frame:{t:0,q:0,dq:0,target:TARGETS[0],torque:0,effort:0,hits:0,stage:0},history:[{q:0,dq:0}],part,seed,stable:[0,0,0],settled:[3,3,3],chatter:0,previous:0}
}
export function observation(w:World) {
  const f=w.frame, delayed=w.history[Math.max(0,w.history.length-(w.part===2?3:1))]
  return {angle:delayed.q,velocity:delayed.dq,target:f.target,time:f.t}
}
export function advance(w:World, input:number):Frame {
  if (!Number.isFinite(input)) throw new Error('step() must return a finite number, not NaN or infinity.')
  const f=w.frame, u=Math.max(-6,Math.min(6,input)), old=f.q
  const bias=w.part===2?(0.8+0.12*(w.seed%5))*Math.cos(f.q):0
  const friction=w.part===2?0.17+0.025*(w.seed%4):0
  const drive=u-bias-0.12*f.dq
  const stuck=Math.abs(f.dq)<0.008&&Math.abs(drive)<friction*1.4
  if(stuck)f.dq=0
  const net=stuck?0:drive-friction*Math.sign(Math.abs(f.dq)>0.008?f.dq:drive)
  f.dq+=net/0.16*DT; f.q+=f.dq*DT
  if(f.q < -0.12 || f.q > 1.95){f.q=Math.max(-0.12,Math.min(1.95,f.q)); f.dq=0;f.hits++}
  f.t+=DT; f.torque=u;f.effort+=u*u*DT;w.chatter+=Math.abs(u-w.previous);w.previous=u
  const stage=Math.min(2,Math.floor((f.t+1e-8)/3))
  if(Math.abs(f.q-f.target)<(w.part===2?0.25:1)*Math.PI/180 && Math.abs(f.dq)<0.07){
    w.stable[f.stage]+=DT
    if(w.stable[f.stage]>=0.25)w.settled[f.stage]=Math.min(w.settled[f.stage],f.t-f.stage*3-0.25)
  } else {w.stable[f.stage]=0;w.settled[f.stage]=3}
  if(stage!==f.stage){f.stage=stage;f.target=TARGETS[stage]}
  w.history.push({q:f.q,dq:f.dq});if(w.history.length>5)w.history.shift()
  if(!Number.isFinite(f.q)||Math.abs(f.q-old)>1)throw new Error('Simulation limit reached.')
  return {...f}
}
export function result(w:World) {
  const passed=w.settled.every(t=>t<1.5)&&w.stable[2]>=0.25&&w.frame.hits===0
  const score=Math.max(0,Math.round(1000-w.settled.reduce((a,b)=>a+b,0)*90-w.frame.effort*3-w.chatter*0.12-w.frame.hits*100))
  return {passed,score,settled:[...w.settled],effort:w.frame.effort,chatter:w.chatter,hits:w.frame.hits}
}
export function baseline(part:number,seed=1){const w=createWorld(part,seed);while(w.frame.t<9-DT/2){const o=observation(w);advance(w,8*(o.target-o.angle)-1.5*o.velocity)}return result(w)}
