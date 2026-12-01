let initialized=false
onmessage=async e=>{
  const expectedOrigin=new URL(document.URL).origin
  if(initialized||self===parent||globalThis.origin!=='null'||e.source!==parent||e.origin!==expectedOrigin||e.origin==='null'||!e.ports[0])return
  if(typeof e.data?.code!=='string'||e.data.code.length>12000)return
  initialized=true
  const port=e.ports[0],abort=new AbortController()
  let worker,stopped=false
  const stop=()=>{stopped=true;abort.abort();worker?.terminate()}
  const fail=()=>{port.postMessage({type:'fatal',error:'Python worker crashed. Simplify the controller and run again.'});stop()}
  port.onmessage=m=>{if(m.data?.type==='stop')stop();else if(!stopped)worker?.postMessage(m.data)}
  port.onmessageerror=fail
  // Both the runtime and worker source come from fixed same-site URLs, never message data.
  const runtime=new URL('/pyodide/',document.URL).href
  const policy=document.createElement('meta')
  policy.httpEquiv='Content-Security-Policy'
  policy.content=`default-src 'none'; script-src blob: 'unsafe-eval' ${runtime}; connect-src ${runtime} ${expectedOrigin}/controller-worker.js; worker-src blob:`
  document.head.append(policy)
  try{
    const response=await fetch(new URL('/controller-worker.js',document.URL),{credentials:'omit',signal:abort.signal})
    if(!response.ok)throw new Error('Worker unavailable')
    const source=await response.text()
    if(stopped)return
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
    worker=new Worker(url);URL.revokeObjectURL(url)
    worker.onmessage=m=>port.postMessage(m.data)
    worker.onerror=fail;worker.onmessageerror=fail
    worker.postMessage({id:0,type:'init',base:runtime,code:e.data.code})
  }catch{if(!stopped)fail()}
}
