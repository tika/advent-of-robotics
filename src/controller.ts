export class Controller {
  private iframe:HTMLIFrameElement|null=null
  private port:MessagePort|null=null
  private pending=new Map<number,{resolve:(value:unknown)=>void;reject:(error:Error)=>void;timer:ReturnType<typeof setTimeout>}>()
  private id=0
  async start(code:string) {
    const source=await fetch('/controller-worker.js').then(r=>r.text())
    const base=location.origin+'/pyodide/'
    const iframe=document.createElement('iframe');iframe.hidden=true;iframe.sandbox.add('allow-scripts');iframe.title='Isolated Python controller'
    // Opaque-origin frame: no DOM, cookies, storage or parent access. Worker policy
    // only permits loading our immutable Python runtime, not arbitrary URLs.
    iframe.src='/sandbox.html'
    this.iframe=iframe
    const channel=new MessageChannel();this.port=channel.port1
    channel.port1.onmessage=e=>{const data=e.data;if(!data||typeof data.id!=='number')return;const p=this.pending.get(data.id);if(!p)return;clearTimeout(p.timer);this.pending.delete(data.id);if(data.error)p.reject(new Error(String(data.error).slice(0,1600)));else p.resolve(data.value)}
    const ready=this.promise(0,45000)
    iframe.onload=()=>iframe.contentWindow?.postMessage({source,base,code},'*',[channel.port2])
    document.body.append(iframe)
    await ready
  }
  private promise(id:number,timeout:number){return new Promise<unknown>((resolve,reject)=>{this.pending.set(id,{resolve,reject,timer:setTimeout(()=>{reject(new Error('Controller timed out. Infinite loops are stopped; simplify your code and run again.'));this.stop()},timeout)})})}
  async step(obs:unknown,dt:number){const id=++this.id;const p=this.promise(id,2000);this.port?.postMessage({id,type:'step',obs,dt});const value=await p;if(typeof value!=='number'||!Number.isFinite(value))throw new Error('step(obs, dt) must return a finite numeric torque.');return value}
  stop(){this.port?.postMessage({type:'stop'});this.port?.close();this.iframe?.remove();this.iframe=null;this.port=null;for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(new Error('Run stopped.'))}this.pending.clear()}
}
