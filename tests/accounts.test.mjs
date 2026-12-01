import {test,before,after} from 'node:test'
import {http,HttpResponse} from 'msw'
import {setupServer} from 'msw/node'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createStore} from '../server/store.mjs'
import {sqliteD1} from '../server/sqlite-d1.mjs'
import {accountRoutes} from '../server/accounts.mjs'
import {releasedDay,activeDay,doorAccess,emptyProgress,mergeProgress,validateProgress} from '../shared/progress.mjs'

const calls=[]
const github=setupServer(
 http.post('https://github.com/login/oauth/access_token',async({request})=>{calls.push(await request.text());return HttpResponse.json({access_token:'only-for-this-network-fixture'})}),
 http.get('https://api.github.com/user',()=>{calls.push('profile');return HttpResponse.json({id:123,login:'workshop-elf'})})
)
before(()=>github.listen({onUnhandledRequest:'error'}))
after(()=>github.close())

test('release dates use the fixed UTC season; sequential progress requires both parts',()=>{
 assert.equal(releasedDay(new Date('2026-11-30T23:59:59Z')),0)
 assert.equal(releasedDay(new Date('2026-12-01T00:00:00Z')),1)
 assert.equal(releasedDay(new Date('2026-12-02T01:00:00+05:00')),1)
 assert.equal(releasedDay(new Date('2026-12-31')),25)
 assert.equal(releasedDay(new Date('2027-01-01')),25)
 assert.equal(activeDay([1]),1)
 assert.equal(activeDay([1,2]),2)
 assert.equal(activeDay([3,4]),1)
 assert.equal(doorAccess(2,[1,2],1),'Opens Dec 2')
 assert.equal(doorAccess(2,[1],2),'Finish door 01')
 assert.equal(doorAccess(2,[1,2],2),null)
 assert.equal(doorAccess(1,[1,2],2),null) // Completed doors can be revisited.
})
test('progress merging is monotonic, sequential, live-only and date-gated',()=>{
 const claimed={parts:[1,2,3,4,50],best:{1:748,2:674,3:999,50:999},code:'controller'}
 assert.deepEqual(mergeProgress(emptyProgress(),claimed,0),{...emptyProgress(),code:'controller'})
 const one=mergeProgress(emptyProgress(),claimed,1)
 assert.deepEqual(one.parts,[1,2]);assert.deepEqual(one.best,{1:748,2:674})
 assert.deepEqual(mergeProgress(emptyProgress(),{...claimed,parts:[2]},25).parts,[])
 assert.deepEqual(mergeProgress(emptyProgress(),claimed,25).parts,[1,2])
 assert.deepEqual(mergeProgress(emptyProgress(),claimed,2,[1,2]).parts,[1,2,3,4])
 const stale=mergeProgress(one,{parts:[],best:{1:500},code:''},1)
 assert.deepEqual(stale.parts,[1,2]);assert.equal(stale.best[1],748);assert.equal(stale.code,'')
 assert.ok(validateProgress(one));assert.ok(!validateProgress({...one,code:'x'.repeat(12001)}))
 assert.ok(!validateProgress({...one,best:{1:true}}));assert.ok(!validateProgress({...one,best:{'__proto__':500,51:1}}))
})
test('SQLite survives reopening, isolates accounts, expires sessions and consumes OAuth state once',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'robotics-accounts-')),file=join(dir,'accounts.sqlite')
 let db=sqliteD1(file),store=createStore(db)
 try{
  await store.signIn({id:1,login:'elf'},'secret-one',1000)
  await store.signIn({id:2,login:'robot'},'secret-two',1000)
  await store.save(1,{parts:[1],best:{1:748},code:'def step(obs, dt): return 0'},1)
  await store.beginOAuth('state','verifier','/#day/1',1000)
  assert.equal((await store.consumeOAuth('state',1001)).verifier,'verifier')
  assert.equal(await store.consumeOAuth('state',1002),undefined)
  await store.beginOAuth('expired','verifier','/',1000)
  assert.equal(await store.consumeOAuth('expired',602000),undefined)
  db.close();db=sqliteD1(file);store=createStore(db)
  assert.deepEqual((await store.session('secret-one',1001)).progress.parts,[1])
  assert.deepEqual((await store.session('secret-two',1001)).progress.parts,[])
  assert.equal(await store.session('bad-token',1001),null)
  assert.equal(await store.session('secret-one',31*86400000),null)
  await store.signOut('secret-two');assert.equal(await store.session('secret-two',1002),null)
  const saves=await Promise.all([store.save(1,{parts:[1,2],best:{2:674},code:'a'},1),store.save(1,{parts:[],best:{1:900},code:'b'},1)])
  assert.ok(saves.length===2);const merged=(await store.session('secret-one',1001)).progress
  assert.deepEqual(merged.parts,[1,2]);assert.equal(merged.best[1],900);assert.equal(merged.best[2],674)
 }finally{db.close();rmSync(dir,{recursive:true,force:true})}
})

test('GitHub OAuth uses PKCE/state, public identity only, isolated sessions and CSRF protection',async()=>{
 const db=sqliteD1(':memory:'),store=createStore(db),base='http://advent.test'
 const handle=accountRoutes({store,publicUrl:base,clientId:'test-client',clientSecret:'test-secret',now:()=>Date.parse('2026-12-01')})
 const request=(path,options={})=>handle(new Request(base+path,options))
 try{
  const start=await request('/auth/github?returnTo=day1'),authorize=new URL(start.headers.get('location'))
  const state=authorize.searchParams.get('state'),stateCookie=start.headers.get('set-cookie').split(';')[0]
  assert.equal(authorize.origin,'https://github.com');assert.equal(authorize.searchParams.get('scope'),'')
  assert.equal(authorize.searchParams.get('code_challenge_method'),'S256')
  assert.equal(authorize.searchParams.get('redirect_uri'),base+'/auth/github/callback')
  const forged=await request(`/auth/github/callback?state=${state}&code=bad`)
  assert.equal(forged.headers.get('location'),'/?auth=failed');assert.equal(calls.length,0)
  const callback=await request(`/auth/github/callback?state=${state}&code=authorized`,{headers:{Cookie:stateCookie}})
  assert.equal(callback.headers.get('location'),'/#day/1')
  assert.equal(calls.length,2);assert.ok(new URLSearchParams(calls[0]).get('code_verifier'))
  const cookies=callback.headers.getSetCookie(),sessionCookie=cookies.find(c=>c.startsWith('aor-session=')).split(';')[0]
  assert.match(cookies.join(';'),/HttpOnly/);assert.match(cookies.join(';'),/SameSite=Lax/)
  const replay=await request(`/auth/github/callback?state=${state}&code=authorized`,{headers:{Cookie:stateCookie}})
  assert.equal(replay.headers.get('location'),'/?auth=failed');assert.equal(calls.length,2)
  const data=await (await request('/api/session',{headers:{Cookie:sessionCookie}})).json()
  assert.equal(data.user.login,'workshop-elf');assert.equal(data.releasedThrough,1);assert.ok(!JSON.stringify(data).includes('access_token'))
  const mutation={method:'PUT',headers:{Origin:base,'Content-Type':'application/json',Cookie:sessionCookie,'X-AOR-User':String(data.user.id)},body:JSON.stringify({parts:[1,2,3,4],best:{1:748,2:674},code:'controller'})}
  assert.equal((await request('/api/progress',{...mutation,headers:{...mutation.headers,Origin:'https://attacker.invalid'}})).status,403)
  assert.equal((await request('/api/progress',{...mutation,headers:{...mutation.headers,Cookie:''}})).status,401)
  assert.equal((await request('/api/progress',{...mutation,headers:{...mutation.headers,'X-AOR-User':'999'}})).status,409)
  assert.equal((await request('/api/progress',{...mutation,body:JSON.stringify({parts:[],best:{},code:'x'.repeat(70000)})})).status,413)
  const result=await (await request('/api/progress',mutation)).json()
  assert.deepEqual(result.progress.parts,[1,2])
  assert.equal((await request('/api/progress',{...mutation,body:'{"userId":999}'})).status,400)
  assert.equal((await request('/api/progress',{...mutation,body:'{'})).status,400)
  const another=await (await request('/api/session')).json();assert.equal(another.user,undefined)
  await request('/auth/logout',{method:'POST',headers:mutation.headers,body:'{}'})
  assert.equal((await(await request('/api/session',{headers:{Cookie:sessionCookie}})).json()).user,undefined)
 }finally{db.close()}
})
