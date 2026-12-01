export default function MissionDoor({number,title,concept,live,collected,onOpen}:{number:number;title:string;concept:string;live:boolean;collected:number;onOpen:()=>void}){
 return <a className={`door ${live?'door-live':''}`} href={live?'#day/1':`#door/${number}`} onClick={e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();onOpen()}} aria-label={`Day ${number}: ${title}. ${live?'Play now':'Read mission preview'}. ${collected} of 2 parts.`}>
  <div className="door-top"><span className="door-number">{String(number).padStart(2,'0')}</span><span className="door-availability">{live?'PLAY →':'PREVIEW'}</span></div>
  <div className="door-title">{title}</div><div className="door-bottom"><span>{concept}</span>{live&&<span className="mint">{collected}/2 parts</span>}</div>
 </a>
}
