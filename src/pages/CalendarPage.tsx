import {activeDay,doorAccess} from '../../shared/progress.mjs'
import {days,type Day} from '../curriculum/manifest'
import type {Progress} from '../lib/progress'
import Button from '../design-system/primitives/Button'
import MissionDoor from '../design-system/molecules/MissionDoor'
import SleighWorkshop from '../design-system/molecules/SleighWorkshop'
import {dayArt} from '../lib/dayArt'
export default function CalendarPage({saved,released,play,onDossier}:{saved:Progress;released:number;play:()=>void;onDossier:(day:Day)=>void}){
 const next=days[Math.min(activeDay(saved.parts),released||1,25)-1]
 return <main className="calendar-page">
  <section className="hero">
   <div className="hero-copy"><div className="eyebrow">DECEMBER 01—25, 2026</div><h1>Advent of<br/><em>Robotics.</em></h1><div className="story"><p>Up at the North Pole, Santa has a brand-new plan: a sleigh that packs itself! The elves have already built the frame. The trouble is the robots. The gates, arms, rovers and one very wobbly reindeer are still in bits all over the workshop floor.</p><p>That's where you come in. Behind each door is a robot with a job it can't do yet, and you'll write the Python that teaches it how. Every part you finish gets bolted onto the sleigh. There are 50 of them, and Christmas morning won't wait!</p></div><Button variant="primary" disabled={released===0} onClick={()=>next.live?play():onDossier(next)}>{saved.parts.includes(next.n*2)?'Replay':'Open'} door {String(next.n).padStart(2,'0')} <span aria-hidden="true">→</span></Button></div>
   <SleighWorkshop servo={saved.parts.includes(1)} damper={saved.parts.includes(2)}/>
  </section>
  <section id="calendar" aria-label="Advent calendar">
   <div className="section-heading"><h2>The workshop doors</h2><span>{saved.parts.length} / 50 parts fitted</span></div>
   <div className="calendar-grid">{days.map(d=><MissionDoor key={d.n} number={d.n} title={d.title} concept={d.concept} art={dayArt(d.n)} live={d.live} lockReason={doorAccess(d.n,saved.parts,released)} collected={Number(saved.parts.includes(d.n*2-1))+Number(saved.parts.includes(d.n*2))} onOpen={()=>d.live?play():onDossier(d)}/>)}</div>
   <p className="release-note">A new door opens at 00:00 UTC. Finish both parts to unlock the next.</p>
  </section>
 </main>
}
