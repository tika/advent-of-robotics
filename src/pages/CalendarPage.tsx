import {days,type Day} from '../curriculum/manifest'
import type {Progress} from '../lib/progress'
import Button from '../design-system/primitives/Button'
import MissionDoor from '../design-system/molecules/MissionDoor'
import SleighWorkshop from '../design-system/molecules/SleighWorkshop'
export default function CalendarPage({saved,play,onDossier}:{saved:Progress;play:()=>void;onDossier:(day:Day)=>void}){
 return <main className="calendar-page">
  <section className="hero">
   <div className="hero-copy"><div className="eyebrow">DECEMBER 01—25, 2026</div><h1>Advent of<br/><em>Robotics.</em></h1><p>25 robotics challenges.<br/>50 parts. One very ambitious sleigh.</p><Button variant="primary" onClick={play}>Open door 01 <span aria-hidden="true">→</span></Button></div>
   <SleighWorkshop servo={saved.parts.includes(1)} damper={saved.parts.includes(2)}/>
  </section>
  <section id="calendar" aria-label="Advent calendar">
   <div className="section-heading"><h2>The workshop doors</h2><span>{saved.parts.length} / 50 parts fitted</span></div>
   <div className="calendar-grid">{days.map(d=><MissionDoor key={d.n} number={d.n} title={d.title} concept={d.concept} live={d.live} collected={Number(saved.parts.includes(d.n*2-1))+Number(saved.parts.includes(d.n*2))} onOpen={()=>d.live?play():onDossier(d)}/>)}</div>
   <p className="release-note">Door 01 is playable. Doors 02–25 preview the journey from servo control to world models.</p>
  </section>
 </main>
}
