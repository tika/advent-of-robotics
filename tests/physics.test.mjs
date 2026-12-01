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
