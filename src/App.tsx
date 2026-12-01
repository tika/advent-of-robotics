import { useEffect, useState } from 'react'
import { days, type Day } from './curriculum/manifest'
import { readSaved, type Progress } from './lib/progress'
import CalendarPage from './pages/CalendarPage'
import GiftGatePage from './pages/GiftGatePage'
import Button from './design-system/primitives/Button'
import Dialog from './design-system/primitives/Dialog'
import { roundSelection } from './lib/selection'
import './App.css'
import './design-system/styles.css'

export default function App(){
 const [route,setRoute]=useState(location.hash)
 const [saved,setSaved]=useState<Progress>(readSaved)
 const [about,setAbout]=useState(false)
 const play=()=>{location.hash='day/1'}
 const closeDossier=()=>{history.replaceState(null,'',location.pathname+location.search+'#');setRoute('')}
 const match=route.match(/^#door\/(\d+)$/)
 const dossier:Day|undefined=match?days.find(d=>d.n===Number(match[1])):undefined
 const isPlay=route==='#day/1'
 useEffect(()=>{const fn=()=>{setRoute(location.hash);window.scrollTo(0,0)};window.addEventListener('hashchange',fn);return()=>window.removeEventListener('hashchange',fn)},[])
 useEffect(()=>{try{localStorage.setItem('aor-progress-v1',JSON.stringify(saved))}catch{/* Browsers without storage can still play. */}},[saved])
 useEffect(()=>roundSelection(),[])
 return <><header className="site-header"><a className="brand" href="#">[ A / R ] <span>ADVENT OF ROBOTICS</span></a><nav aria-label="Main navigation"><a href="#" aria-current={!isPlay?'page':undefined}>Calendar</a><Button onClick={()=>setAbout(true)}>How it works</Button><span className="nav-stars" aria-label={`${saved.stars.length} of 50 stars`}>{saved.stars.length}<span> / 50 ★</span></span></nav></header>
 {isPlay?<GiftGatePage saved={saved} onWin={(part,score)=>setSaved(s=>({stars:[...new Set([...s.stars,part])],best:{...s.best,[part]:Math.max(s.best[part]||0,score)}}))}/>:<CalendarPage saved={saved} play={play} onDossier={d=>{location.hash=`door/${d.n}`}}/>}
 <footer><a className="footer-brand" href="#">Advent of Robotics</a><span>Personal progress stays in this browser.</span></footer>
 {dossier&&<Dialog title={dossier.title} onClose={closeDossier}><div className="eyebrow">DAY {String(dossier.n).padStart(2,'0')} · {dossier.era} · {dossier.time}</div><p className="lead">{dossier.brief}</p><p className="preview-banner">Mission preview. This simulation is not built yet.</p><h3><span className="gold">★</span> Part 1 · The clean world</h3><p>{dossier.clean}</p><h3><span className="gold">★</span> Part 2 · The real-world wrench</h3><p>{dossier.wrench}</p><h3>What carries forward</h3><p>{dossier.carry}</p><a className="source-link" href={dossier.source} target="_blank" rel="noreferrer">{dossier.sourceName} ↗</a></Dialog>}
 {about&&<Dialog title="Learn by making the robot work." onClose={()=>setAbout(false)}><p className="lead">A robotics challenge for each day of December. Day 1 is playable; the other doors show the planned curriculum.</p><h3>Two parts, two stars</h3><p>First solve the clean world. Then adapt to a physical failure mode: friction, delays or noisy sensors. Use any tools you like, including AI.</p><h3>Small enough to finish</h3><p>Day 1 takes about 30–45 minutes. Later missions aim for 1–2 hours with starter scaffolding; Christmas Day is a shorter finale. No hardware required.</p><h3>What runs here</h3><p>Python and deterministic 2D physics run locally. Santa's Intern Bot is a fixed PD baseline, not a live model. There is no cloud verifier, shared leaderboard or MCP endpoint. Local scores are not tamper-proof.</p></Dialog>}</>
}
