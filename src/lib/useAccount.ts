import {useEffect,useRef,useState} from 'react'
import {releasedDay,mergeProgress,STARTER,validateProgress,type Progress} from '../../shared/progress.mjs'
import {readSaved} from './progress'
type User={id:number;login:string}
type Session={user?:User;progress?:Progress;authConfigured:boolean;releasedThrough:number;serverTime:number}
const headers={'Content-Type':'application/json'}
async function save(progress:Progress,signal?:AbortSignal){
 const response=await fetch('/api/progress',{method:'PUT',headers,body:JSON.stringify(progress),signal})
 if(!response.ok)throw Error(response.status===401?'Sign in again to save.':'Could not sync. Your work is saved on this device.')
 return response.json() as Promise<{progress:Progress}>
}
function clearImportedGuest(guest:Progress|null){
 if(!guest||JSON.stringify(readSaved())!==JSON.stringify(guest))return
 try{localStorage.removeItem('aor-progress-v1');localStorage.removeItem('aor-code-v1')}catch{/* Server progress is already saved. */}
}
export function useAccount(){
 const [saved,setSaved]=useState(readSaved),[user,setUser]=useState<User|null>(null),[ready,setReady]=useState(false),[configured,setConfigured]=useState(false)
 const [released,setReleased]=useState(()=>releasedDay()),[message,setMessage]=useState(''),[retry,setRetry]=useState(0)
 const clockOffset=useRef(0),revision=useRef(0),pendingGuest=useRef<Progress|null>(null)
 useEffect(()=>{
  const abort=new AbortController()
  async function load(){
   try{
    const response=await fetch('/api/session',{signal:abort.signal})
    if(!response.ok)throw Error('Unavailable')
    const data:Session=await response.json()
    if(abort.signal.aborted)return
    setConfigured(data.authConfigured);setReleased(data.releasedThrough);clockOffset.current=data.serverTime-Date.now()
    if(data.user&&data.progress){
     let progress=data.progress
     const guest=readSaved();pendingGuest.current=null
     if(guest.parts.length||guest.code!==STARTER){
      pendingGuest.current=guest
      progress=mergeProgress(progress,{...guest,code:progress.code===STARTER?guest.code:progress.code},data.releasedThrough)
      try{
       progress=(await save(progress,abort.signal)).progress
       clearImportedGuest(guest);pendingGuest.current=null
      }catch{setMessage('Your guest work could not sync yet. Retry to keep it in your account.')}
     }
     if(abort.signal.aborted)return
     // Unsynced edits are account-scoped and never copied to another GitHub user.
     try{
      const cached=JSON.parse(localStorage.getItem(`aor-account-${data.user.id}`)||'null') as Progress|null
      if(validateProgress(cached))progress=mergeProgress(progress,cached,data.releasedThrough)
     }catch{/* A damaged cache must not hide server progress. */}
     setUser(data.user);setSaved(progress)
    }else{setUser(null);setSaved(readSaved())}
    const error=new URLSearchParams(location.search).get('auth')
    if(error){setMessage(error==='unavailable'?'GitHub sign-in is not connected yet.':'GitHub sign-in failed. Try again.');history.replaceState(null,'',location.pathname+location.hash)}
   }catch{if(!abort.signal.aborted)setMessage('Account sync is unavailable. You can still play on this device.')}
   finally{if(!abort.signal.aborted)setReady(true)}
  }
  void load()
  return()=>abort.abort()
 },[retry])
 useEffect(()=>{const timer=setInterval(()=>setReleased(releasedDay(new Date(Date.now()+clockOffset.current))),30000);return()=>clearInterval(timer)},[])
 useEffect(()=>{
  if(!ready)return
  try{localStorage.setItem(user?`aor-account-${user.id}`:'aor-progress-v1',JSON.stringify(saved))}catch{/* Saving to the server still works without local storage. */}
  if(!user)return
  const id=++revision.current
  let active=true
  const timer=setTimeout(()=>{void save(saved).then(()=>{if(active&&id===revision.current){setMessage('');clearImportedGuest(pendingGuest.current);pendingGuest.current=null;try{localStorage.removeItem(`aor-account-${user.id}`)}catch{/* Optional cache. */}}}).catch(error=>{if(active&&id===revision.current)setMessage(error.message)})},600)
  return()=>{active=false;clearTimeout(timer)}
 },[saved,user,ready,retry])
 async function logout(){
  try{
   // Flush the current draft before ending this session.
   await save(saved)
   const response=await fetch('/auth/logout',{method:'POST',headers,body:'{}'})
   if(!response.ok)throw Error()
   location.assign('/')
  }catch{setMessage('Could not sign out yet. Your work is saved on this device.')}
 }
 return {saved,setSaved,user,ready,configured,released,message,logout,retry:()=>setRetry(n=>n+1)}
}
