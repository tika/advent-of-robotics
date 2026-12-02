import {useEffect,useId,useMemo,useRef,useState} from 'react'
import type {Frame} from '../physics'
import {deliveries,starterPreview} from '../lib/sorter'
import Button from '../design-system/primitives/Button'
import Select from '../design-system/primitives/Select'
import Icon from '../design-system/primitives/Icon'
import './GiftSorter.css'

const angles=[30,90,45],pivot={x:248,y:318},armLength=170,mouth=207
const clamp=(n:number)=>Math.max(0,Math.min(1,n))
const along=(angle:number,r:number)=>({x:pivot.x+Math.cos(angle)*r,y:pivot.y-Math.sin(angle)*r})
const mix=(a:number,b:number,t:number)=>a+(b-a)*t
const arc=(start:number,end:number)=>{const a=along(start,mouth),b=along(end,mouth);return `M${a.x} ${a.y}A${mouth} ${mouth} 0 0 0 ${b.x} ${b.y}`}

function Mark({index}:{index:number}){
 return index===0?<circle r="5"/>:index===1?<path d="M-6 0 0-6 6 0 0 6Z"/>:<path d="m0-7 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
}
function Present({x,y,angle=0,index,failed=false}:{x:number;y:number;angle?:number;index:number;failed?:boolean}){
 return <g className="sorter-present" data-failed={failed||undefined} transform={`translate(${x} ${y}) rotate(${angle})`}>
  <rect className="parcel-shadow" x="-13" y="-9" width="29" height="29" rx="3"/>
  <rect className="parcel-box" x="-15" y="-15" width="30" height="30" rx="3"/>
  <path className="parcel-ribbon" d="M-15-3H15M-3-15V15"/>
  <path className="parcel-bow" d="M-3-3C-22-9-8-22-3-3-2-22 15-12-3-3Z"/>
  <g className="parcel-mark" transform="translate(7 7) scale(.55)"><Mark index={index}/></g>
 </g>
}

export default function GiftSorter({frame,frames,running,tolerance,part,preview,speed,onSpeedChange,onFlightComplete}:{
 frame:Frame;frames:Frame[];running:boolean;tolerance:number;part:number;preview:boolean;speed:number;onSpeedChange:(speed:number)=>void;onFlightComplete:()=>void
}){
 const id=useId(),demo=useMemo(()=>starterPreview(part),[part])
 const [clock,setClock]=useState({key:'',time:0}),[replay,setReplay]=useState(0)
 const playbackSpeed=useRef(speed)
 useEffect(()=>{playbackSpeed.current=speed},[speed])
 const [reducedMotion,setReducedMotion]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
 const finished=frame.t>=8.99,phase=preview?'preview':!running&&finished?'outro':'run'
 const playbackKey=`${part}-${replay}-${phase}`,duration=preview?9.9:phase==='outro'?.9:0
 useEffect(()=>{const query=window.matchMedia('(prefers-reduced-motion: reduce)'),change=()=>setReducedMotion(query.matches);query.addEventListener('change',change);return()=>query.removeEventListener('change',change)},[])
 useEffect(()=>{
  // Only the initial starter demonstration and the final parcel's flight need
  // a clock of their own. During a run the physics frame is the only clock.
  if(reducedMotion)return
  let request=0,previous:number|undefined,elapsed=0
  const tick=(now:number)=>{
   // RAF's timestamp can precede the wall-clock time of effect setup. Start
   // the clock on its first callback rather than indexing before frame zero.
   if(previous!==undefined)elapsed=Math.min(duration,elapsed+Math.max(0,now-previous)/1000*playbackSpeed.current)
   previous=now;setClock({key:playbackKey,time:elapsed})
   if(elapsed<duration)request=requestAnimationFrame(tick)
  }
  request=requestAnimationFrame(tick)
  return()=>cancelAnimationFrame(request)
 },[duration,playbackKey,reducedMotion])
 const elapsed=reducedMotion?duration:clock.key===playbackKey?clock.time:0
 const flightFinished=phase==='outro'&&elapsed>=duration
 useEffect(()=>{if(flightFinished)onFlightComplete()},[flightFinished,onFlightComplete])
 const time=preview?elapsed:frame.t+(phase==='outro'?elapsed:0)
 const shown=preview?demo[Math.max(0,Math.min(demo.length-1,Math.floor(time*120)))]:frame
 const history=preview?demo:frames
 const results=useMemo(()=>deliveries(history,tolerance),[history,tolerance])
 const stage=Math.min(2,Math.floor(time/3)),done=time>=9.85
 const sorted=results.filter(r=>r.complete&&r.passed).length
 const end=along(shown.q,armLength)
 const misses=results.filter((r,i)=>r.complete&&!r.passed&&time>=(i+1)*3+.8).length
 const verdicts=results.map((r,i)=>`${angles[i]} degrees: ${r.passed?'sorted':'missed'}`).join('. ')
 const description=done?`${sorted} of 3 presents sorted. ${verdicts}.`:`Present ${stage+1} of 3. Gate at ${Math.round(shown.q*180/Math.PI)} degrees, aiming for the ${angles[stage]} degree chute.`
 return <figure className="gift-sorter">
  <svg className="sorter-scene" viewBox="0 0 600 414" role="img" aria-labelledby={`${id}-title ${id}-description`}>
   <title id={`${id}-title`}>{preview?'Broken starter demonstration':'Gift sorter'}</title>
   <desc id={`${id}-description`}>{description} Presents ride the hinged flap toward three matching chutes. A moving or misaligned flap sends them bouncing into the catch tray.</desc>
   <defs>
    <pattern id={`${id}-rollers`} width="20" height="40" patternUnits="userSpaceOnUse"><path className="sorter-roller-line" d="M10 0V40"/></pattern>
    <pattern id={`${id}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path className="sorter-hatch-line" d="M0 0V8"/></pattern>
   </defs>
   {/* Real-world context: an incoming conveyor, three open chutes and a catch tray. */}
   {[[1.7,1.95],[.9,1.44],[.63,.68],[-.12,.42]].map(([start,end])=><path key={start} className="sorter-guard" d={arc(start,end)}/>)}
   <rect className="sorter-belt" x="22" y="296" width="226" height="44" rx="5"/>
   <rect className="sorter-rollers" x="24" y="299" width="218" height="38" fill={`url(#${id}-rollers)`}/>
   <path className="sorter-feed-arrow" d="m39 361 8 5-8 5m19-10 8 5-8 5m19-10 8 5-8 5"/>
   <path className="sorter-tray" d="M447 329H574V389H447Z"/>
   <path className="sorter-tray-hatch" d="M447 379H574V389H447Z" fill={`url(#${id}-hatch)`}/>
   <path className="sorter-reject-mark" d="m552 342 9 9m0-9-9 9"/>
   {angles.map((angle,i)=>{
    const active=stage===i&&time<9
    return <g key={angle} className="sorter-chute" data-active={active||undefined} transform={`translate(${pivot.x} ${pivot.y}) rotate(${-angle})`}>
     <path className="chute-bed" d={`M${mouth}-21H289V21H${mouth}Z`}/>
     <path className="chute-rails" d={`M${mouth}-24H292V24H${mouth}`}/>
     <path className="chute-lip" d={`M${mouth}-24V24`}/>
     <path className="chute-arrow" d="m236-7 8 7-8 7"/>
     <g className="chute-symbol" transform={`translate(272 0) rotate(${angle})`}><Mark index={i}/></g>
    </g>
   })}
   {[[548,174],[294,42],[482,88]].map(([x,y],i)=>{
    const finished=time>=(i+1)*3+.8,result=results[i]
    return <g key={i} className="chute-label" data-active={stage===i&&time<9||undefined} data-result={finished?(result.passed?'sorted':'missed'):undefined} transform={`translate(${x} ${y})`}>
     <text className="chute-angle" dy=".35em" textAnchor="middle">{angles[i]}°</text>
     {finished&&<g className="chute-verdict" transform="translate(34 0)">{result.passed?<path d="m-7 0 5 5 10-11"/>:<path d="m-5-5 10 10m0-10-10 10"/>}</g>}
    </g>
   })}
   {/* The dashed, matching outline is where the physical flap needs to land. */}
   <g className="sorter-aim" transform={`translate(${pivot.x} ${pivot.y}) rotate(${-angles[stage]})`}>
    <rect x="20" y="-11" width={armLength-8} height="22" rx="3"/>
    <path d={`M${armLength+14} -7 l8 7-8 7`}/>
   </g>
   {[-.12,1.95].map(a=>{const p=along(a,armLength+5);return <g key={a} className="sorter-stop" data-hit={shown.hits>0&&Math.abs(shown.q-a)<.015||undefined} transform={`translate(${p.x} ${p.y}) rotate(${-a*180/Math.PI})`}><rect x="-7" y="-17" width="14" height="34" rx="2"/><path d="M-3-12V12M3-12V12"/></g>})}
   <g className="sorter-flap" transform={`translate(${pivot.x} ${pivot.y}) rotate(${-shown.q*180/Math.PI})`}>
    <path className="flap-shadow" d={`M0-10H${armLength}V18H0Z`}/>
    <rect className="flap-bed" x="0" y="-13" width={armLength} height="26" rx="4"/>
    <path className="flap-edge" d={`M15-13H${armLength}M15 13H${armLength}`}/>
    <path className="flap-arrow" d="m134-5 7 5-7 5"/>
   </g>
   <rect className="sorter-motor" x={pivot.x-25} y={pivot.y-25} width="50" height="50" rx="8"/>
   <circle className="sorter-hub" cx={pivot.x} cy={pivot.y} r="14"/>
   <path className="sorter-hub-slot" d={`M${pivot.x-5} ${pivot.y}H${pivot.x+5}`}/>
   <circle className="sorter-tip" cx={end.x} cy={end.y} r="3"/>
   {angles.map((_,i)=>{
    const local=time-i*3,delivery=results[i]
    let x:number,y:number,rotation=0
    if(local<0){x=154+(i-stage)*-58;y=pivot.y}
    else if(local<.75){const p=along(shown.q,38),t=local/.75;x=mix(154,p.x,t);y=mix(pivot.y,p.y,t);rotation=-shown.q*180/Math.PI*t}
    else if(local<3){const p=along(shown.q,mix(38,armLength-16,clamp((local-.75)/1.8)));x=p.x;y=p.y;rotation=-shown.q*180/Math.PI}
    else{
     const flight=clamp((local-3)/.8),a=delivery.angle,start=along(a,armLength-16)
     if(delivery.passed){const p=along(angles[i]*Math.PI/180,mix(armLength-16,262,flight));x=p.x;y=p.y;rotation=-angles[i]}
     else{
      const impact=along(a,mouth-8)
      if(flight<.3){x=mix(start.x,impact.x,flight/.3);y=mix(start.y,impact.y,flight/.3);rotation=-a*180/Math.PI}
      else{const fall=(flight-.3)/.7;x=mix(impact.x,470+i*34,fall);y=mix(impact.y,365,fall)-Math.sin(fall*Math.PI)*58;rotation=fall*145+i*12}
     }
    }
    return <Present key={i} index={i} x={x} y={y} angle={rotation} failed={local>=3&&!delivery.passed}/>
   })}
   {misses>0&&<path className="sorter-failure" d="m500 351 8 8m0-8-8 8"/>}
  </svg>
  <figcaption className="sorter-toolbar">
   <div className="sorter-caption"><span>{preview?'Starter preview':running?`Delivery ${stage+1} of 3`:frames.length?time>=9?`${sorted} of 3 sorted`:'Paused':'Ready'}</span>{preview&&!reducedMotion&&<Button variant="text" aria-label="Replay broken starter demonstration" onClick={()=>setReplay(n=>n+1)}><Icon name="replay" size={14}/>Replay</Button>}</div>
   <label>Playback <Select variant="quiet" aria-label="Playback speed" value={speed} onChange={e=>onSpeedChange(Number(e.target.value))}><option value={1}>1×</option><option value={4}>4×</option></Select></label>
  </figcaption>
  <p className="sorter-accessible-status" role="status">{done?description:''}</p>
 </figure>
}
