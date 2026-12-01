import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,baseline,createWorld,DT,observation,result} from '../src/physics.ts'
test('a damped PD reference solves the clean hinge, but not biased stiction',()=>{
 assert.equal(baseline(1).passed,true)
 assert.equal(baseline(2).passed,false)
})
test('pure proportional starter needs improvement',()=>{
 const w=createWorld();while(w.frame.t<9-DT/2){const o=observation(w);advance(w,4*(o.target-o.angle))}
 assert.equal(result(w).passed,false)
})
test('one bounded PID policy can pass every loaded seed without seed access',()=>{
 for(let seed=1;seed<=20;seed++){
  const w=createWorld(2,seed);let integral=0
  while(w.frame.t<9-DT/2){const o=observation(w),error=o.target-o.angle;if(Math.abs(error)<.08)integral=Math.max(-0.4,Math.min(0.4,integral+error*DT));advance(w,32*error-3*o.velocity+100*integral)}
  assert.equal(result(w).passed,true,`seed ${seed}`)
 }
})
test('world is reproducible, clamped and finite; rejects malformed outputs',()=>{
 assert.deepEqual(baseline(2,4),baseline(2,4))
 assert.notDeepEqual(baseline(2,1),baseline(2,4))
 const w=createWorld();advance(w,1e10);assert.equal(w.frame.torque,6)
 assert.throws(()=>advance(w,NaN),/finite/)
 assert.throws(()=>advance(w,Infinity),/finite/)
 for(let i=0;i<1200;i++)advance(w,6)
 assert.ok(w.frame.q<=1.95);assert.ok(w.frame.hits>0);assert.equal(result(w).passed,false)
})
test('observations expose only sensors; disturbance and state remain private',()=>{
 const w=createWorld(2,3);assert.deepEqual(Object.keys(observation(w)).sort(),['angle','target','time','velocity'])
 const initial=observation(w);initial.angle=100;assert.equal(w.frame.q,0)
})
test('leaving an early target revokes its settled time instead of enabling pre-positioning',()=>{
 const w=createWorld();w.frame.q=w.frame.target;w.frame.t=0.5
 for(let i=0;i<40;i++)advance(w,0)
 assert.ok(w.settled[0]<1.5)
 w.frame.q=1.4;advance(w,0)
 assert.equal(w.settled[0],3);assert.equal(w.stable[0],0)
})
test('static friction stops sub-band velocity rather than allowing unforced drift',()=>{
 const w=createWorld(2,1);w.frame.dq=.005
 const q=w.frame.q;advance(w,.92)
 assert.equal(w.frame.dq,0);assert.equal(w.frame.q,q)
})
test('the previously passing high-gain PD shortcut fails the loaded tolerance',()=>{
 for(let seed=1;seed<=20;seed++){const w=createWorld(2,seed);while(w.frame.t<9-DT/2){const o=observation(w);advance(w,64*(o.target-o.angle)-6.2*o.velocity)}assert.equal(result(w).passed,false)}
})
