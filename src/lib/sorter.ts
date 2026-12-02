import {advance,createWorld,DT,observation,TARGETS,type Frame} from '../physics.ts'

export type Delivery={complete:boolean;passed:boolean;angle:number}

// Reconstruct each delivery's verdict from the same hold/settling rules as the
// physics scorer. A parcel isn't sorted just because the arm crosses a target.
export function deliveries(frames:Frame[],tolerance:number):Delivery[]{
 return TARGETS.map((target,stage)=>{
  let stable=0,settled=3,angle=0,lastTime=0
  for(const frame of frames){
   // The sample on a target boundary still integrates the preceding target.
   if(Math.min(2,Math.floor((frame.t-DT/2)/3))!==stage)continue
   angle=frame.q;lastTime=frame.t
   if(Math.abs(frame.q-target)<tolerance*Math.PI/180&&Math.abs(frame.dq)<.07){
    stable+=DT
    if(stable>=.25)settled=Math.min(settled,frame.t-stage*3-.25)
   }else{stable=0;settled=3}
  }
  const before=frames.findLast(f=>f.t<=stage*3+DT/2)?.hits||0
  const end=frames.findLast(f=>f.t<=(stage+1)*3+DT/2)?.hits||0
  const hits=end-before
  const complete=lastTime>=(stage+1)*3-DT/2
  return {complete,passed:complete&&settled<1.5&&stable>=.25&&hits===0,angle}
 })
}

// This is an explicitly labelled demonstration of the actual starter policy,
// not a player run: no Python, score, progress or reward is produced.
export function starterPreview(part:number):Frame[]{
 const world=createWorld(part),frames=[{...world.frame}]
 while(world.frame.t<9-DT/2){
  const obs=observation(world)
  frames.push(advance(world,4*(obs.target-obs.angle)))
 }
 return frames
}
