import { useEffect, useRef, useState } from 'react'
import { days } from '../curriculum/manifest'
import { Controller } from '../controller'
import { advance, baseline, createWorld, DT, observation, result, type Frame } from '../physics'
import type { Progress } from '../lib/progress'
import { runFeedback } from '../lib/runFeedback'
import { validationSeeds } from '../lib/validationSeeds'
import GateCanvas from '../components/GateCanvas'
import Button from '../design-system/primitives/Button'
import Select from '../design-system/primitives/Select'
import CodeEditor from '../design-system/primitives/CodeEditor'
import Equation from '../design-system/molecules/Equation'
const STARTER=`# The gate accepts torque in N·m, clipped to [-6, 6].
# obs: angle, velocity, target (radians), time (seconds).
# Python runs locally. No imports or I/O. Globals persist per run.

def step(obs, dt):
    error = obs["target"] - obs["angle"]
    # Start with P control. Watch what happens after the first turn.
    return 4.0 * error
`
type RunResult=ReturnType<typeof result>
export default function GiftGatePage({saved,onWin}:{saved:Progress;onWin:(part:number,score:number)=>void}){
 const [part,setPart]=useState(1),[seed,setSeed]=useState(1),[code,setCode]=useState(()=>{try{return localStorage.getItem('aor-code-v1')||STARTER}catch{return STARTER}})
 const [frame,setFrame]=useState(createWorld().frame),[frames,setFrames]=useState<Frame[]>([]),[status,setStatus]=useState('Ready when you are. Your first controller is waiting.'),[busy,setBusy]=useState(false),[outcome,setOutcome]=useState<RunResult|null>(null),[hint,setHint]=useState(0),[speed,setSpeed]=useState(1)
 const [audit,setAudit]=useState<{results:{seed:number;passed:boolean;score:number}[];passed:boolean;worst:number}|null>(null)
 const controller=useRef<Controller|null>(null),runId=useRef(0),stopped=useRef(false),speedRef=useRef(1),trace=useRef<Frame[]>([])
 useEffect(()=>()=>{stopped.current=true;controller.current?.stop()},[])
 useEffect(()=>{try{localStorage.setItem('aor-code-v1',code)}catch{/* storage is optional */}},[code])
 useEffect(()=>{speedRef.current=speed},[speed])
 const intern=baseline(part,seed)
 function stop(){runId.current++;stopped.current=true;controller.current?.stop();setBusy(false);setStatus('Run stopped. Your code is safe to edit.');}
 async function run(auditAll=part===2){
   if(busy)return
   const id=++runId.current,seeds=auditAll?validationSeeds():[seed]
   stopped.current=false;setBusy(true);setAudit(null);setOutcome(null);setFrames([]);setFrame(createWorld(part,seed).frame);trace.current=[]
   const results:{seed:number;passed:boolean;score:number}[]=[]
   let c:Controller|null=null
   try{
    for(const worldSeed of seeds){
     if(!auditAll)setSeed(worldSeed);setOutcome(null);setFrame(createWorld(part,worldSeed).frame);setFrames([]);trace.current=[]
     setStatus(`Booting isolated Python runtime${auditAll?` · auditing load ${results.length+1}/5`:''}… first run downloads ~11 MB.`)
     c=new Controller();controller.current=c;await c.start(code)
     if(stopped.current||id!==runId.current)return
     const w=createWorld(part,worldSeed)
     setStatus(auditAll?`Audit ${results.length+1}/5: same controller, fresh Python state, unknown load.`:'Controller running. Watch the angle trace and the target changes.')
     let renderTime=performance.now()
     while(w.frame.t<9-DT/2&&!stopped.current&&id===runId.current){
      const torque=await c.step(observation(w),DT);const f=advance(w,torque);trace.current.push(f)
      if(performance.now()-renderTime>1000/(60*speedRef.current)||trace.current.length%(speedRef.current===4?16:2)===0){setFrame({...f});setFrames([...trace.current]);await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));renderTime=performance.now()}
     }
     if(stopped.current||id!==runId.current)return
     const r=result(w);setOutcome(r);setFrame({...w.frame});setFrames([...trace.current]);results.push({seed:results.length+1,passed:r.passed,score:r.score})
     if(part===1&&r.passed)onWin(1,r.score)
     c.stop();c=null
     if(!auditAll)setStatus(runFeedback(trace.current,r,part))
    }
    if(auditAll){
     const passed=results.every(r=>r.passed),worst=Math.min(...results.map(r=>r.score))
     setAudit({results,passed,worst});if(passed)onWin(2,worst)
     setStatus(passed?`Workshop audit passed: one controller sorted all five loads. Worst-case score: ${worst}. Can you do it with less effort?`:`Workshop audit: ${results.filter(r=>r.passed).length}/5 loads passed. Find the weakest seed before optimizing your score.`)
    }
   }catch(e){if(!stopped.current&&id===runId.current)setStatus(e instanceof Error?e.message:String(e))}
   finally{c?.stop();if(!stopped.current&&id===runId.current)setBusy(false)}
 }
 function clearRun(message:string,nextPart=part,nextSeed=seed){setAudit(null);setOutcome(null);setFrames([]);trace.current=[];setFrame(createWorld(nextPart,nextSeed).frame);setStatus(message)}
 function reset(){setCode(STARTER);clearRun('Starter restored. Begin with proportional control.');}
 function exportReplay(){const blob=new Blob([JSON.stringify({version:1,day:1,part,seed,code,frames:trace.current,result:outcome},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`gift-gate-part-${part}-replay.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 return <main className="play-page"><a className="back-link" href="#">← Back to the calendar</a><div className="play-heading"><div><div className="eyebrow">DAY 01 / THE WORKSHOP FLOOR / 1961</div><h1>The Gift-Chute Gate<span className="gold"> {saved.stars.includes(1)?'★':'☆'}{saved.stars.includes(2)?'★':'☆'}</span></h1><p>One hinge. Three deliveries. How hard could it possibly be?</p></div><span className="duration">◷ 30–45 MIN <span> / </span> PYTHON</span></div>
 <div className="part-tabs" role="group" aria-label="Challenge part"><Button aria-pressed={part===1} variant="tab" selected={part===1} disabled={busy} onClick={()=>{setPart(1);clearRun('Clean world ready. Run your controller.',1)}}>01 <span>The clean world</span> {saved.stars.includes(1)?'★':'☆'}</Button><Button aria-pressed={part===2} variant="tab" selected={part===2} disabled={busy} onClick={()=>{setPart(2);clearRun('Loaded world ready. Run your controller.',2)}}>02 <span>The real-world wrench</span> {saved.stars.includes(2)?'★':'☆'}</Button></div>
 <div className="mission-intro"><span className="mission-icon">{part===1?'⌁':'⚒'}</span><p>{part===1?<>Santa's gift chute is stuck. Move the gate to <strong>30° → 90° → 45°</strong>. Settle within <strong>±1° in 1.5s</strong> and hold for 0.25s at each target. No hard-stop collisions.</>:<>A heavy parcel leans on the gate. Same targets; now with <strong>unknown load, stiction and delayed encoders</strong>. Your clean-world controller may stall. What can remember a persistent error?</>}</p></div>
 <p className="first-experiment"><strong>Your first experiment:</strong> run the starter unchanged. Watch the first turn. Change only the gain, then run again: what got faster, and what got worse?</p><div className="lab-grid"><section className="simulation-panel" aria-label="Robot simulation"><div className="panel-bar"><span><span className={busy?'live-dot':'idle-dot'}/> LIVE WORKSHOP</span><div><label>Speed <Select aria-label="Playback speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}><option value={1}>1×</option><option value={4}>4×</option></Select></label><span>120 Hz</span></div></div><GateCanvas frame={frame} frames={frames} running={busy}/><div className="telemetry"><div><span>ANGLE</span><strong>{(frame.q*180/Math.PI).toFixed(1)}<small>°</small></strong></div><div><span>TARGET</span><strong className="gold">{(frame.target*180/Math.PI).toFixed(0)}<small>°</small></strong></div><div><span>TORQUE</span><strong>{frame.torque.toFixed(2)}<small> N·m</small></strong></div><div><span>TIME</span><strong>{frame.t.toFixed(2)}<small> / 9s</small></strong></div></div><div className="sim-foot"><span>● Encoders: angle + velocity</span><label>World seed <Select aria-label="World seed" value={seed} disabled={busy} onChange={e=>{const value=Number(e.target.value);setSeed(value);clearRun('New seed ready. Run your controller.',part,value)}}>{[1,2,3,4,5].map(n=><option value={n} key={n}>{n}</option>)}</Select></label></div></section>
 <section className="editor-panel" aria-label="Python controller editor"><div className="panel-bar"><span><span className="file-dot"/> controller.py</span><div><span>PYTHON 3.12</span><Button onClick={reset} disabled={busy}>Reset</Button></div></div><CodeEditor value={code} onValueChange={value=>{setCode(value);if(outcome||audit)clearRun('Controller edited. Run it to measure your changes.')}} onRun={()=>void run()} disabled={busy}/><div className="editor-actions"><span className="editor-tip">Change one thing. Run again.</span>{busy?<Button variant="danger" onClick={stop}>■ Stop run</Button>:<Button variant="primary" onClick={()=>void run()}>▶ Run controller <kbd>⌃ ↵</kbd></Button>}</div></section></div>
 <div className={`run-console ${outcome?.passed?'console-success':''}`} role="status" aria-live="polite"><span className="console-prompt">›</span><span>{status}</span>{outcome&&<span className="console-score">{outcome.score} PTS</span>}</div>
 {audit&&<section className="audit-results" aria-label="Five-load workshop audit"><h2>{audit.passed?'Workshop audit passed':'Workshop audit incomplete'}</h2><p>One controller. Five loads. Fresh Python state each time. Only runs that pass every load count; improve the lowest score.</p><div>{audit.results.map(r=><span key={r.seed}>Seed {r.seed}: <strong>{r.passed?`${r.score} pts`:'FAIL'}</strong></span>)}</div></section>}
 {outcome&&<section className="results-grid"><div><span>YOUR RUN</span><strong className={outcome.passed?'mint':''}>{outcome.passed?'★ Star earned':'Not there yet'}</strong><p>{outcome.settled.map(t=>t>=3?'not settled':`${t.toFixed(2)}s`).join(' / ')} · {outcome.hits} stop hits</p></div><div><span>CONTROL EFFORT</span><strong>{outcome.effort.toFixed(1)} <small>N²m²s</small></strong><p>Lower effort + faster settling + less chatter = higher score.</p></div><div><span>SANTA'S INTERN BOT</span><strong>{intern.score} <small>PTS · {intern.passed?'PASS':'FAIL'}</small></strong><p>{outcome.score>intern.score?'You beat the baseline score. Now make sure every target passes.':'A fixed PD baseline. Can you do better?'} <Button onClick={exportReplay}>Export your replay ↓</Button></p></div></section>}
 <div className="workbench-notes"><section><div className="eyebrow">THE MISSION BRIEF</div><h2>Don't just turn it. Control it.</h2><p>It is 1961. The first industrial robots are arriving on factory floors. Here, one motor sorts Christmas presents. Your job is to tell it how hard to push—not where to teleport.</p><Equation tex={String.raw`I\ddot{\theta}=\tau-b\dot{\theta}-\tau_{\mathrm{load}}-\tau_{\mathrm{friction}}`} words="Motor torque accelerates the hinge; damping, load and friction oppose it. Angle is not a command—it is the result of forces over time." origin="The rotational form of Newton’s second law: the sum of torques equals rotational inertia times angular acceleration. This is the one-joint model used by this simulation." reference="Modern Robotics · dynamics of a single rigid body" href="https://modernrobotics.northwestern.edu/nu-gm-book-resource/8-2-dynamics-of-a-single-rigid-body-part-1-of-2/"/><h3>Your interface</h3><pre className="api-card">{'def step(obs, dt):\n    # angle, velocity, target: radians\n    # time, dt: seconds (dt = 1/120)\n    return torque  # clipped to [-6, 6] N·m'}</pre><p>Targets change every 3 seconds. The hinge has inertia, damping and hard stops. In Part 2, encoders lag by about 17 ms and the load varies by seed. Only observations reach your Python code; the physics stays outside it.</p><a className="source-link" href={days[0].source} target="_blank" rel="noreferrer">The reading bench: Michigan's guide to PID ↗</a></section><aside><div className="eyebrow">HINTS</div><h3>Stuck? Follow the failure.</h3>{['Try a higher gain, then a lower one. When the gate rushes past the target, what should the motor have done before it arrived?','You can observe velocity as well as position. A term that opposes velocity removes energy near the target.','In Part 2, the gate may stop short even after the oscillation is fixed. What could remember a small error for longer than one frame?','Accumulate error in a global variable using dt. Keep it bounded: a saturated motor cannot respond to an ever-growing command.'].slice(0,hint).map((h,i)=><p className="hint" key={h}><span>0{i+1}</span>{h}</p>)}{hint<4?<Button variant="secondary" onClick={()=>setHint(h=>h+1)}>Reveal hint {hint+1} of 4 +</Button>:<p className="mint">Now change one thing at a time.</p>}<div className="mastery-challenge"><h3>Already know control theory?</h3><p>One star is feasibility, not mastery. In Part 2, use the same obs-only controller across all five loads. Pass them all, then maximize the worst-case score: settling speed, motor effort and chatter compete.</p>{part===2?<Button variant="secondary" disabled={busy} onClick={()=>void run(true)}>Audit all five loads →</Button>:<p>Open Part 2 for the five-load audit.</p>}</div><div className="sandbox-note"><span>◈ LOCAL EXPERIMENT</span><p>Restricted Python in an opaque-origin frame + terminable worker. No imports, network I/O, accounts, or shared submissions. Infinite loops time out. Your code and progress stay here.</p></div></aside></div>
 <div className="next-door"><div><span className="eyebrow">NEXT IN THE WORKSHOP</span><h3>02 / The Candy-Cane Reach</h3><p>One joint was just the beginning. Next: teach an arm where its hand is.</p></div><a href="#">See the roadmap →</a></div></main>
}
