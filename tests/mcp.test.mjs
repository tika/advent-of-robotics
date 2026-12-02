import assert from 'node:assert/strict'
import {describe,it} from 'node:test'
import {createStore} from '../server/store.mjs'
import {sqliteD1} from '../server/sqlite-d1.mjs'
import {accountRoutes} from '../server/accounts.mjs'

const ORIGIN='https://advent.capon.io'
const DEC_2026=Date.UTC(2026,11,2)

function setup(){
  const db=sqliteD1(':memory:')
  const store=createStore(db)
  const handle=accountRoutes({store,publicUrl:ORIGIN,clientId:'id',clientSecret:'secret',now:()=>DEC_2026})
  const mcp=(body,token)=>handle(new Request(`${ORIGIN}/mcp`,{
    method:'POST',
    headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},
    body:JSON.stringify(body),
  }))
  return {db,store,handle,mcp}
}

describe('Remote MCP server',()=>{
  it('initializes and lists tools',async()=>{
    const {db,mcp}=setup()
    try{
      const init=await (await mcp({jsonrpc:'2.0',id:1,method:'initialize',params:{}})).json()
      assert.equal(init.result.serverInfo.name,'advent-of-robotics')
      assert.ok(init.result.instructions.includes('grill'))

      const list=await (await mcp({jsonrpc:'2.0',id:2,method:'tools/list'})).json()
      const names=list.result.tools.map(t=>t.name)
      assert.deepEqual(names,['get_door','simulate_day1','submit_day1','get_progress'])
    }finally{db.close()}
  })

  it('simulates Day 1 without a token and rejects unauthenticated submit',async()=>{
    const {db,mcp}=setup()
    try{
      const door=await (await mcp({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'get_door',arguments:{day:1}}})).json()
      assert.equal(JSON.parse(door.result.content[0].text).day,1)

      const fail=await (await mcp({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'simulate_day1',arguments:{part:1,kp:0,kd:0}}})).json()
      assert.equal(JSON.parse(fail.result.content[0].text).passed,false)

      const pass=await (await mcp({jsonrpc:'2.0',id:3,method:'tools/call',params:{name:'simulate_day1',arguments:{part:1,kp:40,kd:2.8}}})).json()
      const passData=JSON.parse(pass.result.content[0].text)
      assert.equal(passData.passed,true)
      assert.ok(passData.score>700)

      const unauth=await (await mcp({jsonrpc:'2.0',id:4,method:'tools/call',params:{name:'submit_day1',arguments:{part:1,kp:40,kd:2.8}}})).json()
      assert.equal(unauth.result.isError,true)
    }finally{db.close()}
  })

  it('issues an agent token and submits passing Part 1 and Part 2 solutions to D1',async()=>{
    const {db,store,handle,mcp}=setup()
    try{
      await store.signIn({id:42,login:'tika'},'sess-tok',DEC_2026)
      const tokRes=await handle(new Request(`${ORIGIN}/api/token`,{
        method:'POST',
        headers:{Origin:ORIGIN,'Content-Type':'application/json',Cookie:'__Host-aor-session=sess-tok'},
        body:'{}',
      }))
      assert.equal(tokRes.status,200)
      const {token}=await tokRes.json()
      assert.ok(token.startsWith('aor_'))

      const sub1=await (await mcp({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'submit_day1',arguments:{part:1,kp:40,kd:2.8}}},token)).json()
      const d1=JSON.parse(sub1.result.content[0].text)
      assert.equal(d1.submitted,true)
      assert.deepEqual(d1.sleigh_parts,[1])

      const sub2=await (await mcp({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'submit_day1',arguments:{part:2,kp:60,kd:3.2,ki:120}}},token)).json()
      const d2=JSON.parse(sub2.result.content[0].text)
      assert.equal(d2.submitted,true)
      assert.deepEqual(d2.sleigh_parts,[1,2])

      const acct=await store.userByToken(token)
      assert.deepEqual(acct.progress.parts,[1,2])
      assert.ok(acct.progress.code.includes('def step(obs, dt):'))
      assert.ok(acct.progress.code.includes('KP = 60'))
    }finally{db.close()}
  })
})
