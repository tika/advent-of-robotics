let worker
onmessage=e=>{
  if(e.source!==parent||worker||!e.ports[0])return
  const p=e.ports[0]
  // A second policy constrains the worker to the static runtime path only.
  const policy=document.createElement('meta')
  policy.httpEquiv='Content-Security-Policy'
  policy.content=`default-src 'none'; script-src blob: 'unsafe-eval' ${e.data.base}; connect-src ${e.data.base}; worker-src blob:`
  document.head.append(policy)
  worker=new Worker(URL.createObjectURL(new Blob([e.data.source],{type:'text/javascript'})))
  p.onmessage=m=>{if(m.data.type==='stop'){worker.terminate();return}worker.postMessage(m.data)}
  worker.onmessage=m=>p.postMessage(m.data)
  worker.onerror=()=>p.postMessage({id:0,error:'Python worker failed to load. Reload and try again.'})
  worker.postMessage({id:0,type:'init',base:e.data.base,code:e.data.code})
}
