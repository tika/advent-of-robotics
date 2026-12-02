import {releasedDay,validateProgress} from '../shared/progress.mjs'
import {baseHeaders} from '../shared/headers.mjs'
import {mcpRoutes} from './mcp.mjs'

const base64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
const random=()=>base64url(crypto.getRandomValues(new Uint8Array(32)))
const challenge=async verifier=>base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))))
function cookie(request,name){try{return decodeURIComponent((request.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)||'')}catch{return ''}}
function equal(a,b){
  const x=new TextEncoder().encode(a),y=new TextEncoder().encode(b)
  if(x.length!==y.length)return false
  let diff=0
  for(let i=0;i<x.length;i++)diff|=x[i]^y[i]
  return diff===0
}
const MAX_BODY=64*1024

// Handles /api/* and /auth/*; returns null for every other path.
export function accountRoutes({store,publicUrl,clientId='',clientSecret='',now=Date.now}){
  const base=new URL(publicUrl),secure=base.protocol==='https:',configured=Boolean(clientId&&clientSecret)
  const sid=secure?'__Host-aor-session':'aor-session',stateCookie=secure?'__Host-aor-oauth':'aor-oauth'
  const setCookie=(name,value,maxAge)=>`${name}=${encodeURIComponent(value)}; Max-Age=${Math.floor(maxAge/1000)}; Path=/; HttpOnly;${secure?' Secure;':''} SameSite=Lax`
  const clearCookie=name=>`${name}=; Max-Age=0; Path=/; HttpOnly;${secure?' Secure;':''} SameSite=Lax`
  const callback=new URL('/auth/github/callback',base).href
  const respond=(body,{status=200,cookies=[],location}={})=>{
    const headers=new Headers({...baseHeaders,'Cache-Control':'no-store'})
    if(body!==null)headers.set('Content-Type','application/json; charset=utf-8')
    if(location)headers.set('Location',location)
    for(const value of cookies)headers.append('Set-Cookie',value)
    return new Response(body===null?null:JSON.stringify(body),{status:location?302:status,headers})
  }
  const error=(status,message)=>respond({error:message},{status})
  const session=request=>store.session(cookie(request,sid),now())
  async function readJson(request){
    if(request.headers.get('origin')!==base.origin)return error(403,'Refresh this page and try again.')
    if(!(request.headers.get('content-type')||'').split(';')[0].trim().toLowerCase().endsWith('json'))return error(415,'Expected JSON.')
    const tooLarge=()=>error(413,'Could not save. Please try again.')
    if(Number(request.headers.get('content-length')||0)>MAX_BODY)return tooLarge()
    const chunks=[],reader=request.body?.getReader()
    let size=0
    while(reader){
      const {done,value}=await reader.read()
      if(done)break
      size+=value.length
      if(size>MAX_BODY){await reader.cancel();return tooLarge()}
      chunks.push(value)
    }
    const bytes=new Uint8Array(size);let offset=0
    for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length}
    const text=new TextDecoder().decode(bytes)
    try{return {body:JSON.parse(text)}}catch{return error(400,'Could not save. Please try again.')}
  }
  const routes={
    'GET /api/session':async request=>respond({...await session(request),authConfigured:configured,releasedThrough:releasedDay(new Date(now())),serverTime:now()}),
    'PUT /api/progress':async request=>{
      const parsed=await readJson(request)
      if(parsed instanceof Response)return parsed
      const account=await session(request)
      if(!account)return error(401,'Sign in again to save your progress.')
      // Tabs left open across an account switch must not write their old draft into the new account.
      if(request.headers.get('x-aor-user')!==String(account.user.id))return error(409,'You signed in as someone else. Reload to continue.')
      if(!validateProgress(parsed.body))return error(400,'Invalid progress.')
      return respond({progress:await store.save(account.user.id,parsed.body,releasedDay(new Date(now())))})
    },
    'POST /api/token':async request=>{
      const parsed=await readJson(request)
      if(parsed instanceof Response)return parsed
      const account=await session(request)
      if(!account)return error(401,'Sign in first to generate an agent token.')
      const token=`aor_${random()}`
      await store.issueToken(account.user.id,token,now())
      return respond({token})
    },
    'POST /auth/logout':async request=>{
      const parsed=await readJson(request)
      if(parsed instanceof Response)return parsed
      await store.signOut(cookie(request,sid))
      return respond(null,{status:204,cookies:[clearCookie(sid)]})
    },
    'GET /auth/github':async request=>{
      if(!configured)return respond(null,{location:'/?auth=unavailable'})
      const state=random(),verifier=random(),returnTo=new URL(request.url).searchParams.get('returnTo')==='day1'?'/#day/1':'/'
      await store.prune(now());await store.beginOAuth(state,verifier,returnTo,now())
      const url=new URL('https://github.com/login/oauth/authorize')
      url.search=new URLSearchParams({client_id:clientId,redirect_uri:callback,scope:'',state,code_challenge:await challenge(verifier),code_challenge_method:'S256'}).toString()
      return respond(null,{location:url.href,cookies:[setCookie(stateCookie,state,600000)]})
    },
    'GET /auth/github/callback':async request=>{
      const query=new URL(request.url).searchParams,state=query.get('state')||'',code=query.get('code'),browserState=cookie(request,stateCookie)
      const failed=()=>respond(null,{location:'/?auth=failed',cookies:[clearCookie(stateCookie)]})
      if(!configured||!state||!equal(state,browserState))return failed()
      const pending=await store.consumeOAuth(state,now())
      if(!pending||!code||code.length>512)return failed()
      try{
        const response=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,code,redirect_uri:callback,code_verifier:pending.verifier}),signal:AbortSignal.timeout(10000)})
        const token=await response.json()
        if(!response.ok||typeof token.access_token!=='string')throw Error('OAuth exchange failed')
        const profileResponse=await fetch('https://api.github.com/user',{headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${token.access_token}`,'User-Agent':'Advent-of-Robotics','X-GitHub-Api-Version':'2026-03-10'},signal:AbortSignal.timeout(10000)})
        const profile=await profileResponse.json()
        if(!profileResponse.ok||!Number.isSafeInteger(profile.id)||profile.id<1||typeof profile.login!=='string'||!/^[a-zA-Z0-9-]{1,39}$/.test(profile.login))throw Error('Invalid GitHub identity')
        const sessionToken=random()
        await store.signIn(profile,sessionToken,now())
        return respond(null,{location:pending.return_to,cookies:[clearCookie(stateCookie),setCookie(sid,sessionToken,30*86400000)]})
      }catch{return failed()}
    },
  }
  const mcp=mcpRoutes({store,now})
  return async request=>{
    const {pathname}=new URL(request.url)
    if(pathname==='/mcp')return await mcp(request)
    if(!pathname.startsWith('/api/')&&!pathname.startsWith('/auth/'))return null
    const route=routes[`${request.method} ${pathname}`]
    if(!route)return error(404,'Not found.')
    try{return await route(request)}catch{return error(500,'Could not save. Please try again.')}
  }
}
