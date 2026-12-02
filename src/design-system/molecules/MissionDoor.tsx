import Icon from '../primitives/Icon'
export default function MissionDoor({number,title,concept,art,live,collected,lockReason,onOpen}:{number:number;art:string;title:string;concept:string;live:boolean;collected:number;lockReason:string|null;onOpen:()=>void}){
 return <a className={`door ${lockReason?'door-locked':live?'door-live':''}`} href={lockReason?undefined:live?'#day/1':`#door/${number}`} aria-disabled={!!lockReason} tabIndex={lockReason?-1:0} onClick={e=>{if(lockReason){e.preventDefault();return}if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();onOpen()}} aria-label={`Day ${number}: ${title}. ${lockReason|| (live?'Play now':'Read mission preview')}. ${collected} of 2 parts.`}>
  <img className="door-art" draggable={false} src={art} width="512" height="512" alt="" loading="lazy"/>
  <div className="door-top"><span className="door-number">{String(number).padStart(2,'0')}</span><span className="door-availability">{lockReason|| (live?<>Play <Icon name="next" size={12}/></>:'Preview')}</span></div>
  <div className="door-title">{title}</div><div className="door-bottom"><span>{concept}</span>{live&&<span className="mint">{collected}/2 parts</span>}</div>
 </a>
}
