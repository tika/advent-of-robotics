import test from 'node:test'
import assert from 'node:assert/strict'
import {validationSeeds} from '../src/lib/validationSeeds.ts'
test('validation always includes both extremes and five distinct physical worlds',()=>{
 for(let i=0;i<100;i++){const seeds=validationSeeds();assert.equal(seeds.length,5);assert.equal(new Set(seeds.map(n=>n%20)).size,5);assert.ok(seeds.includes(19));assert.ok(seeds.includes(20))}
})
