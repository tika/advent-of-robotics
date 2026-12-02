import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,createWorld,DT,observation,result} from '../src/physics.ts'
import {deliveries,starterPreview} from '../src/lib/sorter.ts'

test('visible deliveries agree with real scoring, not just instantaneous alignment',()=>{
 for(const part of [1,2])for(const seed of [1,3,5])for(const policy of ['starter','damped','loaded']){
  const world=createWorld(part,seed),frames=[]
  let integral=0
  while(world.frame.t<9-DT/2){
   const obs=observation(world),error=obs.target-obs.angle
   if(Math.abs(error)<.08)integral=Math.max(-.4,Math.min(.4,integral+error*DT))
   const torque=policy==='starter'?4*error:policy==='damped'?8*error-1.5*obs.velocity:32*error-3*obs.velocity+100*integral
   frames.push(advance(world,torque))
  }
  assert.equal(deliveries(frames,part===1?1:.25).every(d=>d.passed),result(world).passed,`${part}/${seed}/${policy}`)
 }
})

test('a stopped or incomplete run cannot show a sorted delivery',()=>{
 const world=createWorld(),frames=[]
 world.frame.q=world.frame.target
 for(let i=0;i<90;i++)frames.push(advance(world,0))
 assert.deepEqual(deliveries(frames,1).map(d=>d.complete),[false,false,false])
 assert.equal(deliveries(frames,1).some(d=>d.passed),false)
})

test('starter demonstration is deterministic, shows the broken policy and never a fabricated success',()=>{
 for(const part of [1,2]){
  const frames=starterPreview(part)
  assert.deepEqual(starterPreview(part),frames)
  assert.equal(frames.length,1081)
  assert.equal(deliveries(frames,part===1?1:.25).every(d=>d.complete),true)
  assert.equal(deliveries(frames,part===1?1:.25).every(d=>d.passed),false)
 }
})
