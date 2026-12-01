import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const worker=readFileSync(new URL('../public/controller-worker.js',import.meta.url),'utf8')
const guard=worker.match(/const guard = `([\s\S]*?)`;/)[1]
const numericReturn=worker.match(/py\.runPython\("import json\\n([\s\S]*?)"\)/)[1].replaceAll('\\n','\n')
function execute(source){return spawnSync('python3',['-c',`source=${JSON.stringify(source)}\n${guard}\nimport json\nobservation_json='{}'\ndt_value=0.01\n${numericReturn}\nprint(value)`],{encoding:'utf8',timeout:2000})}
test('controller guard supports bounded arithmetic, negative powers and numeric globals',()=>{
 const r=execute('total = 0\ndef step(obs, dt):\n    global total\n    total += dt\n    return 2 ** -2 + total')
 assert.equal(r.status,0,r.stderr);assert.equal(Number(r.stdout),0.26)
})
test('controller guard rejects power assignment, sequence allocation and private declarations',()=>{
 for(const source of ['def step(obs,dt):\n    x=2\n    x **= 1000000\n    return x','def step(obs,dt):\n    return [0] * 1000000000',"def step(obs,dt):\n    x='a'\n    x *= 1000000000\n    return x",'def _hidden(obs,dt):\n    return 0\ndef step(obs,dt):\n    return 0','def step(obs,dt):\n    global __builtins__\n    return 0','def step(obs,dt):\n    return min(_private=1)','import os\ndef step(obs,dt):\n    return 0','def step(obs,dt):\n    return obs.__class__']){
  const r=execute(source);assert.notEqual(r.status,0,source);assert.notEqual(r.signal,'SIGTERM',source)
 }
})
test('controller return rejects booleans and numeric strings',()=>{
 for(const value of ['True',"'1.0'",'[]',"float('nan')"]){const r=execute(`def step(obs,dt):\n    return ${value}`);if(value.includes('nan'))assert.match(r.stdout,/nan/);else assert.notEqual(r.status,0,value)}
 assert.match(worker,/Number\.isFinite\(value\)/)
})
