type Pending={resolve:(value:unknown)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}
export class Controller {
  private iframe:HTMLIFrameElement|null=null
  private port:MessagePort|null=null
  private pending=new Map<number,Pending>()
  private id=0
  start(code:string) {
    const iframe=document.createElement('iframe')
    iframe.hidden=true;iframe.sandbox.add('allow-scripts');iframe.title='Isolated Python controller';iframe.src='/sandbox.html'
    this.iframe=iframe
    const channel=new MessageChannel();this.port=channel.port1
    channel.port1.onmessage=e=>{
      const data=e.data
      if(data?.type==='runtime-ready'){
        const pending=this.pending.get(0)
        if(pending){clearTimeout(pending.timer);pending.timer=this.watchdog(2000)}
        return
      }
      if(data?.type==='fatal'){this.stop(new Error(String(data.error||'Python worker crashed. Run again.')));return}
      if(!data||typeof data.id!=='number')return
      const pending=this.pending.get(data.id)
      if(!pending)return
      clearTimeout(pending.timer);this.pending.delete(data.id)
      if(data.error)pending.reject(new Error(String(data.error).slice(0,1600)))
      else pending.resolve(data.value)
    }
    channel.port1.onmessageerror=()=>this.stop(new Error('Python response could not be read. Run again.'))
    const ready=this.promise(0,45000)
    iframe.onload=()=>iframe.contentWindow?.postMessage({code},'*',[channel.port2])
    iframe.onerror=()=>this.stop(new Error('Python could not load. Check your connection and run again.'))
    document.body.append(iframe)
    return ready
  }
  private watchdog(timeout:number){return setTimeout(()=>this.stop(new Error('Controller timed out. Simplify loops and run again.')),timeout)}
  private promise(id:number,timeout:number){return new Promise<unknown>((resolve,reject)=>this.pending.set(id,{resolve,reject,timer:this.watchdog(timeout)}))}
  async step(obs:unknown,dt:number){
    if(!this.port)throw new Error('Python is not running. Run the controller again.')
    const id=++this.id,promise=this.promise(id,2000)
    try{this.port.postMessage({id,type:'step',obs,dt})}catch{this.stop(new Error('Python worker disconnected. Run again.'))}
    const value=await promise
    if(typeof value!=='number'||!Number.isFinite(value))throw new Error('Return a finite numeric torque.')
    return value
  }
  stop(reason=new Error('Run stopped.')){
    for(const pending of this.pending.values()){clearTimeout(pending.timer);pending.reject(reason)}
    this.pending.clear()
    try{this.port?.postMessage({type:'stop'})}catch{/* Already disconnected. */}
    this.port?.close();this.iframe?.remove();this.iframe=null;this.port=null
  }
}
