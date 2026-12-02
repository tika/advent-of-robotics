import {doorAccess} from '../../shared/progress.mjs'
import {days,type Day} from '../curriculum/manifest'
import type {Progress} from '../lib/progress'
import MissionDoor from '../design-system/molecules/MissionDoor'
import {dayArt} from '../lib/dayArt'
export default function CalendarPage({saved,released,signedIn,play,onDossier}:{saved:Progress;signedIn:boolean;released:number;play:()=>void;onDossier:(day:Day)=>void}){
 return <main className="calendar-page">
  <section className="calendar-intro">
   <h1>Advent of Robotics</h1>
   <p>Santa wants a sleigh that packs itself this year! The elves have built the frame, but the robots that load it are still in pieces all over the workshop floor.</p>
   <p>Behind each door is one robot that can’t do its job yet. Write the Python that teaches it, and its parts get bolted onto the sleigh. A new door opens at midnight UTC each day, once you’ve finished the one before.</p>
  </section>
  <section id="calendar" aria-label="Advent calendar">
   <div className="calendar-grid">{(signedIn?days:days.slice(0,1)).map(d=><MissionDoor key={d.n} number={d.n} title={d.title} concept={d.concept} art={dayArt(d.n)} live={d.live} lockReason={doorAccess(d.n,saved.parts,released)} collected={Number(saved.parts.includes(d.n*2-1))+Number(saved.parts.includes(d.n*2))} onOpen={()=>d.live?play():onDossier(d)}/>)}</div>
   {!signedIn&&<p className="release-note">Sign in to see the other 24 doors.</p>}
  </section>
 </main>
}
