import test,{before} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
const worker=readFileSync(new URL('../public/controller-worker.js',import.meta.url),'utf8')
const guard=worker.match(/const guard = `([\s\S]*?)`;/)[1]
const numericReturn=worker.match(/py\.runPython\("import json\\n([\s\S]*?)"\)/)[1].replaceAll('\\n','\n')

const valid='total = 0\ndef step(obs, dt):\n    global total\n    total += dt\n    return 2 ** -2 + total'
const invalid=['def step(obs,dt):\n    x=2\n    x **= 1000000\n    return x','def step(obs,dt):\n    return [0] * 1000000000',"def step(obs,dt):\n    x='a'\n    x *= 1000000000\n    return x",'def _hidden(obs,dt):\n    return 0\ndef step(obs,dt):\n    return 0','def step(obs,dt):\n    global __builtins__\n    return 0','def step(obs,dt):\n    return min(_private=1)','import os\ndef step(obs,dt):\n    return 0','def step(obs,dt):\n    return obs.__class__']
const invalidReturns=['True',"'1.0'",'[]'].map(value=>`def step(obs,dt):\n    return ${value}`)
const nan="def step(obs,dt):\n    return float('nan')"
const sources=[valid,...invalid,...invalidReturns,nan]
let results
before(()=>{
 const fixture=spawnSync('python3',['-c',`
import json
payload=json.loads(input())
results=[]
for source in payload['sources']:
    env={'source':source,'observation_json':'{}','dt_value':0.01,'json':json}
    try:
        exec(payload['guard']+'\\n'+payload['numeric'],env)
        results.append({'status':0,'value':str(env['value'])})
    except Exception as error:
        results.append({'status':1,'error':str(error)})
print(json.dumps(results))
`],{input:JSON.stringify({guard,numeric:numericReturn,sources}),encoding:'utf8',timeout:2000})
 assert.equal(fixture.status,0,fixture.stderr)
 results=JSON.parse(fixture.stdout)
})
test('controller guard supports bounded arithmetic, negative powers and numeric globals',()=>{
 assert.equal(results[0].status,0,results[0].error);assert.equal(Number(results[0].value),0.26)
})
test('controller guard rejects power assignment, sequence allocation and private declarations',()=>{
 for(const r of results.slice(1,1+invalid.length))assert.equal(r.status,1)
})
test('controller return rejects booleans and numeric strings',()=>{
 for(const r of results.slice(1+invalid.length,-1))assert.equal(r.status,1)
 assert.equal(results.at(-1).value,'nan') // The worker's finite check rejects Python's numeric NaN.
 assert.match(worker,/Number\.isFinite\(value\)/)
})
