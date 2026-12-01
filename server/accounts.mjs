import express from 'express'
import {createHash,randomBytes,timingSafeEqual} from 'node:crypto'
import {releasedDay,validateProgress} from '../shared/progress.mjs'

const random=()=>randomBytes(32).toString('base64url')
function cookie(req,name){try{return decodeURIComponent((req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name+'='))?.slice(name.length+1)||'')}catch{return ''}}
function equal(a,b){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y)}

export function accountRoutes({store,publicUrl,clientId='',clientSecret='',now=Date.now}){
  const router=express.Router(),base=new URL(publicUrl),secure=base.protocol==='https:',configured=Boolean(clientId&&clientSecret)
  const options={httpOnly:true,secure,sameSite:'lax',path:'/'}
  const sid=secure?'__Host-aor-session':'aor-session',stateCookie=secure?'__Host-aor-oauth':'aor-oauth'
  const session=req=>store.session(cookie(req,sid),now())
  const sameOrigin=(req,res,next)=>{
    if(req.headers.origin!==base.origin)return res.status(403).json({error:'Refresh this page and try again.'})
    if(!req.is('application/json'))return res.status(415).json({error:'Expected JSON.'})
    next()
  }
  router.use((req,res,next)=>{res.setHeader('Cache-Control','no-store');next()})
  router.get('/api/session',(req,res)=>res.json({...session(req),authConfigured:configured,releasedThrough:releasedDay(new Date(now())),serverTime:now()}))
  router.put('/api/progress',sameOrigin,express.json({limit:'64kb'}),(req,res)=>{
    const account=session(req)
    if(!account)return res.status(401).json({error:'Sign in again to save your progress.'})
    if(!validateProgress(req.body))return res.status(400).json({error:'Invalid progress.'})
    res.json({progress:store.save(account.user.id,req.body,releasedDay(new Date(now())))})
  })
  router.post('/auth/logout',sameOrigin,(_req,res)=>{store.signOut(cookie(_req,sid));res.clearCookie(sid,options);res.status(204).end()})
  router.get('/auth/github',(req,res)=>{
    if(!configured)return res.redirect('/?auth=unavailable')
    const state=random(),verifier=random(),returnTo=req.query.returnTo==='day1'?'/#day/1':'/'
    store.prune(now());store.beginOAuth(state,verifier,returnTo,now())
    res.cookie(stateCookie,state,{...options,maxAge:600000})
    const url=new URL('https://github.com/login/oauth/authorize')
    url.search=new URLSearchParams({client_id:clientId,redirect_uri:new URL('/auth/github/callback',base).href,scope:'',state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256'}).toString()
    res.redirect(url.href)
  })
  router.get('/auth/github/callback',async(req,res)=>{
    const state=typeof req.query.state==='string'?req.query.state:'',browserState=cookie(req,stateCookie)
    res.clearCookie(stateCookie,options)
    if(!configured||!state||!equal(state,browserState))return res.redirect('/?auth=failed')
    const pending=store.consumeOAuth(state,now())
    if(!pending||typeof req.query.code!=='string'||req.query.code.length>512)return res.redirect('/?auth=failed')
    try{
      const response=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:clientId,client_secret:clientSecret,code:req.query.code,redirect_uri:new URL('/auth/github/callback',base).href,code_verifier:pending.verifier}),signal:AbortSignal.timeout(10000)})
      const token=await response.json()
      if(!response.ok||typeof token.access_token!=='string')throw Error('OAuth exchange failed')
      const profileResponse=await fetch('https://api.github.com/user',{headers:{Accept:'application/vnd.github+json',Authorization:`Bearer ${token.access_token}`,'User-Agent':'Advent-of-Robotics','X-GitHub-Api-Version':'2026-03-10'},signal:AbortSignal.timeout(10000)})
      const profile=await profileResponse.json()
      if(!profileResponse.ok||!Number.isSafeInteger(profile.id)||profile.id<1||typeof profile.login!=='string'||!/^[a-zA-Z0-9-]{1,39}$/.test(profile.login))throw Error('Invalid GitHub identity')
      const sessionToken=random()
      store.signIn(profile,sessionToken,now())
      res.cookie(sid,sessionToken,{...options,maxAge:30*86400000})
      res.redirect(pending.return_to)
    }catch{res.redirect('/?auth=failed')}
  })
  router.use((error,_req,res,_next)=>{if(error)res.status(error.status===413?413:error.type==='entity.parse.failed'?400:500).json({error:'Could not save. Please try again.'})})
  return router
}
