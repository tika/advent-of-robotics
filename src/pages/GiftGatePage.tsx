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
import Dialog from '../design-system/primitives/Dialog'
import Icon from '../design-system/primitives/Icon'
import day from '../curriculum/doors/day-01'
import {STARTER} from '../../shared/progress.mjs'
type RunResult=ReturnType<typeof result>
type AuditRun={passed:boolean;score:number;seed:number;frame:Frame;frames:Frame[];outcome:RunResult}
type Audit={results:AuditRun[];passed:boolean;worst:number}
export default function GiftGatePage({saved,signedIn,onWin,onCodeChange}:{saved:Progress;signedIn:boolean;onWin:(part:number,score:number)=>void;onCodeChange:(code:string)=>void}){
 const [part,setPart]=useState(1),code=saved.code,setCode=onCodeChange
 const [frame,setFrame]=useState(createWorld().frame),[frames,setFrames]=useState<Frame[]>([])
 const [status,setStatus]=useState(''),[busy,setBusy]=useState(false),[outcome,setOutcome]=useState<RunResult|null>(null)
 const [speed,setSpeed]=useState(1),[audit,setAudit]=useState<Audit|null>(null),[preview,setPreview]=useState(true)
 const [about,setAbout]=useState(false),[agentOpen,setAgentOpen]=useState(false),[agentToken,setAgentToken]=useState(''),[tokenBusy,setTokenBusy]=useState(false),[tokenError,setTokenError]=useState(''),[copied,setCopied]=useState('')
 const [shownLoad,setShownLoad]=useState(1),[shownSeed,setShownSeed]=useState(1),[finishing,setFinishing]=useState(false)
 const controller=useRef<Controller|null>(null),runId=useRef(0),speedRef=useRef(1),trace=useRef<Frame[]>([])
 const flightDone=useRef<(()=>void)|null>(null)
 const completeFlight=useCallback(()=>{flightDone.current?.();flightDone.current=null},[])
 useEffect(()=>()=>{runId.current++;controller.current?.stop();flightDone.current?.()},[])
 useEffect(()=>{speedRef.current=speed},[speed])
 function stop(){runId.current++;controller.current?.stop();controller.current=null;completeFlight();setFinishing(false);setBusy(false);setStatus('Stopped. Edit and run again.')}
 function changePart(next:number){
  if(busy)return
  setPart(next);setOutcome(null);setAudit(null);setFrames([]);trace.current=[];setFrame(createWorld(next).frame);setPreview(true)
  setStatus('')
 }
 function showRun(r:AuditRun,index:number){setShownLoad(index+1);setShownSeed(r.seed);setFrame(r.frame);setFrames(r.frames);trace.current=r.frames;setOutcome(r.outcome);setStatus(`Load ${index+1} · ${runFeedback(r.frames,r.outcome,part)}`)}
 async function run(){
  if(busy)return
  const id=++runId.current,seeds=part===2?validationSeeds():[1]
  setBusy(true);setFinishing(false);setOutcome(null);setAudit(null);setPreview(false)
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
    if(signedIn&&part===1&&r.passed)onWin(1,r.score)
    if(signedIn&&part===2&&results.length===seeds.length&&results.every(load=>load.passed))onWin(2,Math.min(...results.map(load=>load.score)))
    // The audit stays busy, but each load gets its own final parcel flight.
    // The scene resolves this at the selected speed (instantly for reduced motion).
    setFinishing(true)
    await new Promise<void>(resolve=>{flightDone.current=resolve})
    if(id!==runId.current)return
    if(part===1)setStatus(r.passed&&!signedIn?'Three deliveries sorted! Sign in to submit it.':runFeedback(trace.current,r,part))
   }
   if(part===2){
    const passed=results.every(r=>r.passed),worst=Math.min(...results.map(r=>r.score))
    setAudit({results,passed,worst})
    const shown=passed?results.findIndex(r=>r.score===worst):results.findIndex(r=>!r.passed)
    showRun(results[shown],shown)
    if(passed)setStatus(signedIn?'Five loads sorted. Stiction Damper fitted to your sleigh.':'Five loads sorted! Sign in to submit it.')
    else setStatus(`${results.filter(r=>r.passed).length}/5 loads sorted. ${runFeedback(results[shown].frames,results[shown].outcome,part)}`)
   }
  }catch(error){if(id===runId.current)setStatus(error instanceof Error?error.message:'Controller failed. Edit and run again.')}
  finally{c?.stop();if(id===runId.current){controller.current=null;setFinishing(false);setBusy(false)}}
 }
 const passed=part===2?audit?.passed:outcome?.passed
 const intern=baseline(part,shownSeed)
 async function issueToken(){
  setTokenBusy(true);setTokenError('')
  try{
   const res=await fetch('/api/token',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
   const data=await res.json()
   if(!res.ok)throw Error(data.error||'Could not generate token.')
   setAgentToken(data.token)
  }catch(e){setTokenError(e instanceof Error?e.message:'Could not generate token.')}
  finally{setTokenBusy(false)}
 }
 function copyText(key:string,text:string){
  void navigator.clipboard?.writeText(text).then(()=>{setCopied(key);setTimeout(()=>setCopied(c=>c===key?'':c),1800)})
 }
 const mcpUrl=`${location.origin}/mcp`
 const mcpCommand=agentToken
  ?`claude mcp add --transport http advent-of-robotics ${mcpUrl} --header "Authorization: Bearer ${agentToken}"`
  :`claude mcp add --transport http advent-of-robotics ${mcpUrl}`
 return <main className="play-page">
  <div className="play-heading">
   <a className="back-link" href="#"><Icon name="back" size={14}/>Calendar</a>
   <h1><em>01</em> <span>/</span> The Gift-Chute Gate</h1>
   <div className="play-story">{(part===1?day.brief:day.wrench).split('\n\n').map(p=><p key={p}>{p}</p>)}</div>
  </div>
  <div className="lab-grid">
   <section className="simulation-panel" aria-label="Task and robot simulation">
    <div className="sim-card">
     <GiftSorter frame={frame} frames={frames} running={busy&&!finishing} tolerance={part===1?1:.25} part={part} preview={preview} speed={speed} onSpeedChange={setSpeed} onFlightComplete={completeFlight}/>
     {!preview&&<details className="sensor-details"><summary>Sensors</summary><dl><div><dt>Angle</dt><dd>{(frame.q*180/Math.PI).toFixed(1)}°</dd></div><div><dt>Torque</dt><dd>{frame.torque.toFixed(2)} N·m</dd></div><div><dt>Stop hits</dt><dd>{frame.hits}</dd></div></dl></details>}
    </div>
    <div className="task-copy">
     <h2>How it works</h2>
     {part===1?<ol className="how-list">
      <li>Presents ride the conveyor belt to the gate, one every 3 seconds. The gate swings round to point each present at its bin: first 30 degrees, then 90, then 45.</li>
      <li>Your <code>step(obs, dt)</code> runs 120 times a second and decides how hard the motor pushes. Each time, <code>obs</code> tells you:
       <dl className="obs-list"><dt>obs["angle"]</dt><dd>where the gate points now</dd><dt>obs["velocity"]</dt><dd>how fast it’s turning</dd><dt>obs["target"]</dt><dd>where it should point</dd><dt>obs["time"]</dt><dd>seconds since the start</dd></dl>
       Angles are in radians, so 90 degrees is about 1.57.</li>
      <li>Return a number from −6 to 6. Positive pushes the gate up towards 90 degrees, negative pushes it back down, and 0 lets it coast.</li>
      <li>A present lands in its bin when the gate gets within 1 degree of it in under 1.5 seconds and stays there until the next present arrives.</li>
      <li>There’s a stopper at each end of the gate’s swing. Crash into one and the run fails.</li>
      <li>The starter returns 0, so the motor never pushes and every present misses.</li>
     </ol>:<ol className="how-list">
      <li>Same belt, same three bins, but now the gate has to stay within a quarter of a degree.</li>
      <li>The parcel is heavy, so gravity pulls the gate down. The bearings are sticky, and the angle sensor tells you where the gate was a moment ago.</li>
      <li>You don’t know how heavy the parcel is. Your controller runs on five different loads and has to sort every present on all of them. Variables you keep between steps start fresh for each load.</li>
     </ol>}
     {!signedIn&&<p className="signin-note">You can’t submit until you’ve signed in.</p>}
     <div className="help-row">
      <Button variant="text" aria-haspopup="dialog" onClick={()=>setAbout(true)}>Read more about this challenge</Button>
      <Button variant="text" aria-haspopup="dialog" onClick={()=>setAgentOpen(true)}>Connect your agent</Button>
     </div>
    </div>
   </section>
   <div className="editor-column">
    <section className="editor-panel" aria-label="Python controller editor">
     <div className="panel-bar"><span>controller.py <span className="muted">Python</span></span><Button variant="ghost" disabled={busy} onClick={()=>{setCode(STARTER);}}>Reset</Button></div>
     <div className="sensor-reference"><code>obs["angle"] · obs["velocity"] · obs["target"] · obs["time"]</code><span>rad · rad/s · rad · s &nbsp;/&nbsp; dt = 1/120 s</span></div>
     <CodeEditor value={code} onValueChange={value=>{setCode(value);}} onRun={()=>void run()} disabled={busy}/>
     <div className="editor-actions">{busy?<Button variant="danger" onClick={stop}><Icon name="stop"/>Stop</Button>:<Button variant="primary" title="Run (Ctrl+Enter)" onClick={()=>void run()}><Icon name="play"/>{part===2?'Test five loads':'Run'}</Button>}<div className={`run-status ${passed?'run-passed':''}`} role="status" aria-live="polite"><span>{status}</span></div></div>
    </section>
    {audit&&<div className="audit-results" aria-label="Five-load results">{audit.results.map((r,i)=><Button key={i} variant="tab" selected={shownLoad===i+1} onClick={()=>showRun(r,i)}>Load {i+1} · {r.passed?`${r.score} pts`:'retry'}</Button>)}<strong>Worst {audit.worst} pts</strong></div>}
    {outcome&&<details className="score-breakdown"><summary>{part===2?`Load ${shownLoad} · `:''}{outcome.score} pts · {outcome.hits} stop {outcome.hits===1?'hit':'hits'} · Score breakdown</summary><dl><div><dt>Settling</dt><dd>{outcome.settled.map(t=>t>=3?'miss':t.toFixed(2)+'s').join(' / ')}</dd></div><div><dt>Effort</dt><dd>{outcome.effort.toFixed(1)} N²m²s</dd></div><div><dt>Chatter</dt><dd>{outcome.chatter.toFixed(1)} N·m</dd></div><div><dt>Intern Bot</dt><dd>{intern.score} pts · {intern.passed?'pass':'fail'}</dd></div></dl><p>1000 − 90 × settling seconds − 3 × effort − 0.12 × chatter − 100 × hits. Part 2 records the worst of five passing loads.</p></details>}
    <div className="part-nav">{part===1?<Button variant="ghost" disabled={busy||!saved.parts.includes(1)} title={saved.parts.includes(1)?undefined:'Sort all three presents first.'} onClick={()=>changePart(2)}>Next part<Icon name="next"/></Button>:<Button variant="text" disabled={busy} onClick={()=>changePart(1)}><Icon name="back"/>Back to part 1</Button>}</div>
   </div>
  </div>
  {about&&<Dialog title="Why a gate is tricky" onClose={()=>setAbout(false)}>
   <p className="lead">Almost every robot joint, from a factory arm to a camera gimbal, has this job: get to an angle quickly, then stay there. Your gate is one joint with one motor.</p>
   <h3>Why it’s hard</h3>
   <p>The motor doesn’t set the angle. It pushes, and pushing changes how fast the gate turns. If you keep pushing until the gate reaches its bin, it’s still moving when it gets there and swings past. You have to start slowing down before you arrive.</p>
   <p>Then the gate has to stop and stay inside the bin’s window, not just pass through it.</p>
   <h3>In part 2</h3>
   <p>A heavy parcel pulls the gate down, sticky bearings ignore small pushes, and the sensor reports where the gate was a moment ago. You don’t know the parcel’s weight, so one controller has to cope with all five loads.</p>
   <h3>The physics</h3>
   <Equation tex={String.raw`I\ddot{\theta}=\tau-b\dot{\theta}-\tau_{\mathrm{load}}-\tau_{\mathrm{friction}}`} words="Motor torque accelerates the hinge. Damping, gravity and friction resist it." origin="Newton’s second law for rotation: torque equals inertia times angular acceleration." reference="Modern Robotics · rigid-body dynamics" href="https://modernrobotics.northwestern.edu/nu-gm-book-resource/8-2-dynamics-of-a-single-rigid-body-part-1-of-2/"/>
   <p>Your Python only sees the sensors. It can’t import modules or open files.</p>
  </Dialog>}
  {agentOpen&&<Dialog title="Connect your agent" onClose={()=>setAgentOpen(false)}>
   <p className="lead">You supply the physical intuition; your agent grills you first, then simulates and submits the controller for you.</p>
   <h3>1. Add the MCP server</h3>
   <p>Works in Claude Code, Cursor, Codex and Claude Desktop. Without a token you can read the door and run simulations; sign in and generate a token to submit.</p>
   <pre className="code-snippet"><code>{mcpCommand}</code></pre>
   <div className="agent-actions">
    <Button variant="ghost" onClick={()=>copyText('mcp',mcpCommand)}>{copied==='mcp'?'Copied':'Copy command'}</Button>
    {signedIn&&<Button variant="primary" disabled={tokenBusy} onClick={()=>void issueToken()}>{agentToken?'Rotate token':'Generate submit token'}</Button>}
   </div>
   {!signedIn&&<p className="signin-note">Sign in with GitHub first to generate a submit token.</p>}
   {tokenError&&<p className="danger">{tokenError}</p>}
   {agentToken&&<p className="token-note">This token is shown once and replaces any previous token. Keep it private.</p>}
   <h3>2. Install the tutor skill</h3>
   <p>Tells your agent to quiz you on the physics before testing or submitting.</p>
   <pre className="code-snippet"><code>npx skills add tika/advent-of-robotics</code></pre>
   <div className="agent-actions">
    <Button variant="ghost" onClick={()=>copyText('skill','npx skills add tika/advent-of-robotics')}>{copied==='skill'?'Copied':'Copy command'}</Button>
    <a className="skill-link" href="/skill.md" download="SKILL.md">Download SKILL.md</a>
   </div>
  </Dialog>}
 </main>
}
