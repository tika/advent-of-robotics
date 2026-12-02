import {useCallback,useEffect,useRef,useState} from 'react'
import {Controller} from '../controller'
import {advance,baseline,createWorld,DT,observation,result,type Frame} from '../physics'
import type {Progress} from '../lib/progress'
import {runFeedback} from '../lib/runFeedback'
import {validationSeeds} from '../lib/validationSeeds'
import GiftSorter from '../components/GiftSorter'
import Button from '../design-system/primitives/Button'
import CodeEditor from '../design-system/primitives/CodeEditor'
import Equation from '../design-system/molecules/Equation'
const STARTER=`# Return torque, clipped to [-6, 6] N·m.
# Angles in radians. dt in seconds.

def step(obs, dt):
    error = obs["target"] - obs["angle"]
    return 4.0 * error
`
type RunResult=ReturnType<typeof result>
type AuditRun={passed:boolean;score:number;seed:number;frame:Frame;frames:Frame[];outcome:RunResult}
type Audit={results:AuditRun[];passed:boolean;worst:number}
const hints=[
 'Faster arrival, bigger overshoot? Think about braking before the target.',
 'Position tells you where to go. Velocity tells you when to brake.',
 'A loaded gate can stop short. What could remember a small, persistent error?',
 'Accumulate error with dt. Avoid winding up that memory while torque is saturated.'
]
export default function GiftGatePage({onWin}:{saved:Progress;onWin:(part:number,score:number)=>void}){
 const [part,setPart]=useState(1),[code,setCode]=useState(()=>{try{return localStorage.getItem('aor-code-v1')||STARTER}catch{return STARTER}})
 const [frame,setFrame]=useState(createWorld().frame),[frames,setFrames]=useState<Frame[]>([])
 const [status,setStatus]=useState('The starter keeps swinging past the chutes. Edit the controller, then run it.'),[busy,setBusy]=useState(false),[outcome,setOutcome]=useState<RunResult|null>(null)
 const [hint,setHint]=useState(0),[speed,setSpeed]=useState(1),[audit,setAudit]=useState<Audit|null>(null),[edited,setEdited]=useState(false),[preview,setPreview]=useState(true)
 const [shownLoad,setShownLoad]=useState(1),[shownSeed,setShownSeed]=useState(1),[finishing,setFinishing]=useState(false)
 const controller=useRef<Controller|null>(null),runId=useRef(0),speedRef=useRef(1),trace=useRef<Frame[]>([])
 const flightDone=useRef<(()=>void)|null>(null)
 const completeFlight=useCallback(()=>{flightDone.current?.();flightDone.current=null},[])
 useEffect(()=>()=>{runId.current++;controller.current?.stop();flightDone.current?.()},[])
 useEffect(()=>{try{localStorage.setItem('aor-code-v1',code)}catch{/* Storage is optional. */}},[code])
 useEffect(()=>{speedRef.current=speed},[speed])
 function stop(){runId.current++;controller.current?.stop();controller.current=null;completeFlight();setFinishing(false);setBusy(false);setStatus('Stopped. Edit and run again.')}
 function changePart(next:number){
  if(busy)return
  setPart(next);setOutcome(null);setAudit(null);setFrames([]);trace.current=[];setFrame(createWorld(next).frame);setEdited(false);setPreview(true)
  setStatus(next===1?'The starter keeps swinging past the chutes. Edit the controller, then run it.':'Same sorter, heavier parcel. Make one controller work for five unknown loads.')
 }
 function showRun(r:AuditRun,index:number){setShownLoad(index+1);setShownSeed(r.seed);setFrame(r.frame);setFrames(r.frames);trace.current=r.frames;setOutcome(r.outcome);setStatus(`Load ${index+1} · ${runFeedback(r.frames,r.outcome,part)}`)}
 async function run(){
  if(busy)return
  const id=++runId.current,seeds=part===2?validationSeeds():[1]
  setBusy(true);setFinishing(false);setOutcome(null);setAudit(null);setEdited(false);setPreview(false)
  const results:Audit['results']=[]
  let c:Controller|null=null
  try{
   for(const seed of seeds){
    if(id!==runId.current)return
    setFinishing(false);setOutcome(null);setFrames([]);trace.current=[];setFrame(createWorld(part,seed).frame);setShownLoad(results.length+1);setShownSeed(seed)
    setStatus(part===2?`Starting load ${results.length+1}/5…`:'Starting Python…')
    c=new Controller();controller.current=c;await c.start(code)
    if(id!==runId.current)return
    const w=createWorld(part,seed)
    setStatus(part===2?`Load ${results.length+1}/5 · fresh controller state.`:'Sorting deliveries…')
    while(w.frame.t<9-DT/2&&id===runId.current){
     const torque=await c.step(observation(w),DT)
     if(id!==runId.current)return
     const f=advance(w,torque);trace.current.push(f)
     if(trace.current.length%(speedRef.current===4?8:2)===0){
      setFrame({...f});setFrames([...trace.current]);await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()))
     }
    }
    if(id!==runId.current)return
    const r=result(w);setOutcome(r);setFrame({...w.frame});setFrames([...trace.current]);results.push({passed:r.passed,score:r.score,seed,frame:{...w.frame},frames:[...trace.current],outcome:r})
    c.stop();controller.current=null;c=null
    // Earned progress belongs to the completed simulation, not its animation.
    if(part===1&&r.passed)onWin(1,r.score)
    if(part===2&&results.length===seeds.length&&results.every(load=>load.passed))onWin(2,Math.min(...results.map(load=>load.score)))
    // The audit stays busy, but each load gets its own final parcel flight.
    // The scene resolves this at the selected speed (instantly for reduced motion).
    setFinishing(true)
    await new Promise<void>(resolve=>{flightDone.current=resolve})
    if(id!==runId.current)return
    if(part===1)setStatus(runFeedback(trace.current,r,part))
   }
   if(part===2){
    const passed=results.every(r=>r.passed),worst=Math.min(...results.map(r=>r.score))
    setAudit({results,passed,worst})
    const shown=passed?results.findIndex(r=>r.score===worst):results.findIndex(r=>!r.passed)
    showRun(results[shown],shown)
    if(passed)setStatus('Five loads sorted. Stiction Damper fitted to your sleigh.')
    else setStatus(`${results.filter(r=>r.passed).length}/5 loads sorted. ${runFeedback(results[shown].frames,results[shown].outcome,part)}`)
   }
  }catch(error){if(id===runId.current)setStatus(error instanceof Error?error.message:'Controller failed. Edit and run again.')}
  finally{c?.stop();if(id===runId.current){controller.current=null;setFinishing(false);setBusy(false)}}
 }
 const passed=part===2?audit?.passed:outcome?.passed
 const intern=baseline(part,shownSeed)
 return <main className="play-page">
  <div className="play-heading"><div><a className="back-link" href="#">← Calendar</a><h1>01 <span>/</span> The Gift-Chute Gate</h1></div><div className="part-switch" role="group" aria-label="Challenge part"><Button variant="tab" selected={part===1} disabled={busy} onClick={()=>changePart(1)}>1 · Clean world</Button><Button variant="tab" selected={part===2} disabled={busy} onClick={()=>changePart(2)}>2 · Heavy parcel</Button></div></div>
  <div className="lab-grid">
   <section className="simulation-panel" aria-label="Task and robot simulation">
    <div className="task-copy"><h2>Sort 3 deliveries</h2>
     <ol className="delivery-order" aria-label="Delivery order"><li>30°</li><li>90°</li><li>45°</li></ol>
     <p className="task-rules">Aim in <strong>1.5s</strong> · Hold <strong>±{part===1?'1':'0.25'}°</strong> until the next delivery · No stop hits</p>
     {part===2&&<p className="load-note">Five unknown loads. One controller.</p>}
    </div>
    <GiftSorter frame={frame} frames={frames} running={busy&&!finishing} tolerance={part===1?1:.25} part={part} preview={preview} speed={speed} onSpeedChange={setSpeed} onFlightComplete={completeFlight}/>
    {!preview&&<details className="sensor-details"><summary>Sensors</summary><dl><div><dt>Angle</dt><dd>{(frame.q*180/Math.PI).toFixed(1)}°</dd></div><div><dt>Torque</dt><dd>{frame.torque.toFixed(2)} N·m</dd></div><div><dt>Stop hits</dt><dd>{frame.hits}</dd></div></dl></details>}
    <div className="help-row"><Button variant="text" disabled={busy} onClick={()=>setHint(h=>h%4+1)}>Hint {hint||''}</Button><details><summary>Physics & reading</summary><div className="physics-note"><Equation tex={String.raw`I\ddot{\theta}=\tau-b\dot{\theta}-\tau_{\mathrm{load}}-\tau_{\mathrm{friction}}`} words="Motor torque accelerates the hinge. Damping, gravity and friction resist it." origin="Newton’s second law for rotation: torque equals inertia times angular acceleration." reference="Modern Robotics · rigid-body dynamics" href="https://modernrobotics.northwestern.edu/nu-gm-book-resource/8-2-dynamics-of-a-single-rigid-body-part-1-of-2/"/><p>Targets change every 3s. Python receives sensors only. Globals persist per load. Restricted Python: no imports or I/O.</p><a className="source-link" href="https://ctms.engin.umich.edu/CTMS/index.php?example=Introduction&section=ControlPID" target="_blank" rel="noreferrer">Michigan · PID control ↗</a></div></details></div>
    {hint>0&&<p className="hint-copy">{hints[hint-1]}</p>}
   </section>
   <section className="editor-panel" aria-label="Python controller editor">
    <div className="panel-bar"><span>controller.py <span className="muted">/ Python</span></span><Button disabled={busy} onClick={()=>{setCode(STARTER);setEdited(true);setStatus('Starter restored. Previous run remains below.')}}>Reset</Button></div>
    <div className="sensor-reference"><code>obs["angle"] · obs["velocity"] · obs["target"] · obs["time"]</code><span>rad · rad/s · rad · s &nbsp; / &nbsp; dt = 1/120 s</span></div>
    <CodeEditor value={code} onValueChange={value=>{setCode(value);setEdited(true)}} onRun={()=>void run()} disabled={busy}/>
    <div className="editor-actions"><span>Local Python. No setup.</span>{busy?<Button variant="danger" onClick={stop}>■ Stop</Button>:<Button variant="primary" onClick={()=>void run()}>▶ {part===2?'Test five loads':'Run'} <kbd>⌃ ↵</kbd></Button>}</div>
   </section>
  </div>
  <div className={`run-console ${passed?'console-success':''}`} role="status" aria-live="polite"><span>{edited&&outcome?'Previous run · ':''}{status}</span>{part===1&&passed&&!busy&&<Button variant="primary" onClick={()=>changePart(2)}>Fit the damper →</Button>}</div>
  {audit&&<div className="audit-results" aria-label="Five-load results">{audit.results.map((r,i)=><Button key={i} variant="tab" selected={shownLoad===i+1} onClick={()=>showRun(r,i)}>Load {i+1} · {r.passed?`${r.score} pts`:'retry'}</Button>)}<strong>Worst {audit.worst} pts</strong></div>}
  {outcome&&<details className="score-breakdown"><summary>{edited?'Previous run · ':''}{part===2?`Load ${shownLoad} · `:''}{outcome.score} pts · {outcome.hits} stop {outcome.hits===1?'hit':'hits'} · Score breakdown</summary><dl><div><dt>Settling</dt><dd>{outcome.settled.map(t=>t>=3?'miss':t.toFixed(2)+'s').join(' / ')}</dd></div><div><dt>Effort</dt><dd>{outcome.effort.toFixed(1)} N²m²s</dd></div><div><dt>Chatter</dt><dd>{outcome.chatter.toFixed(1)} N·m</dd></div><div><dt>Intern Bot</dt><dd>{intern.score} pts · {intern.passed?'pass':'fail'}</dd></div></dl><p>1000 − 90 × settling seconds − 3 × effort − 0.12 × chatter − 100 × hits. Part 2 records the worst of five passing loads.</p></details>}
 </main>
}
