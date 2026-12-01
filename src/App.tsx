import { useEffect, useRef, useState } from 'react'
import { days, type Day } from './curriculum/manifest'
import {useAccount} from './lib/useAccount'
import {doorAccess} from '../shared/progress.mjs'
import CalendarPage from './pages/CalendarPage'
import GiftGatePage from './pages/GiftGatePage'
import Button from './design-system/primitives/Button'
import Dialog from './design-system/primitives/Dialog'
import { partPairs } from './lib/parts'
import { roundSelection } from './lib/selection'
import './App.css'
import './design-system/styles.css'

export default function App(){
 const [route,setRoute]=useState(location.hash)
 const {saved,setSaved,user,ready,configured,released,message,logout,retry}=useAccount()
 const [about,setAbout]=useState(false)
 const play=()=>{if(!doorAccess(1,saved.parts,released))location.hash='day/1'}
 const closeDossier=()=>{history.replaceState(null,'',location.pathname+location.search+'#');setRoute('')}
 const match=route.match(/^#door\/(\d+)$/)
 const dossier:Day|undefined=match?days.find(d=>d.n===Number(match[1])):undefined
 const isPlay=route==='#day/1'&&!doorAccess(1,saved.parts,released)
 const locked=dossier?doorAccess(dossier.n,saved.parts,released):route==='#day/1'?doorAccess(1,saved.parts,released):null
 const wasPlaying=useRef(isPlay)
 useEffect(()=>{if(wasPlaying.current&&!isPlay)document.querySelector<HTMLAnchorElement>('.door[href="#day/1"]')?.focus();wasPlaying.current=isPlay},[isPlay])
 useEffect(()=>{const fn=()=>{setRoute(location.hash);window.scrollTo(0,0)};window.addEventListener('hashchange',fn);return()=>window.removeEventListener('hashchange',fn)},[])
 useEffect(()=>roundSelection(),[])
 return <><header className="site-header"><a className="brand" href="#">[ A / R ] <span>ADVENT OF ROBOTICS</span></a><nav aria-label="Main navigation">{isPlay&&<a href="#">Calendar</a>}<span className="nav-parts" aria-label={`${saved.parts.length} of 50 sleigh parts`}>{saved.parts.length}<span> / 50 parts</span></span>{user?<><span className="account-name">@{user.login}</span><Button onClick={()=>void logout()}>Sign out</Button></>:<Button disabled={!ready||!configured} title={configured?undefined:'GitHub sign-in is being connected.'} onClick={()=>location.assign(`/auth/github${isPlay?'?returnTo=day1':''}`)}>GitHub sign in</Button>}</nav></header>
 {message&&<div className="account-message" role="status">{message} <Button onClick={retry}>Retry</Button></div>}
 {!ready?<main className="calendar-page"><p className="release-note">Opening the workshop…</p></main>:isPlay?<GiftGatePage saved={saved} onCodeChange={code=>setSaved(s=>({...s,code}))} onWin={(part,score)=>setSaved(s=>({...s,parts:[...new Set([...s.parts,part])],best:{...s.best,[part]:Math.max(s.best[part]||0,score)}}))}/>:<CalendarPage saved={saved} released={released} play={play} onDossier={d=>{location.hash=`door/${d.n}`}}/>}
 {!isPlay&&<footer><a className="footer-brand" href="#">Advent of Robotics</a><span>{user?`Progress saved to @${user.login}’s account.`:'Sign in to take your sleigh to another device.'}</span><Button onClick={()=>setAbout(true)}>About</Button></footer>}
 {ready&&locked&&<Dialog title="Not quite yet." onClose={closeDossier}><p>{locked}.</p></Dialog>}
 {ready&&dossier&&!locked&&<Dialog title={dossier.title} onClose={closeDossier}><div className="eyebrow">DAY {String(dossier.n).padStart(2,'0')} · {dossier.era} · {dossier.time}</div><p className="lead">{dossier.brief}</p><p className="preview-banner">Mission preview. This simulation is not built yet.</p><h3>Part 1 · {partPairs[dossier.n-1][0]}</h3><p>{dossier.clean}</p><h3>Part 2 · {partPairs[dossier.n-1][1]}</h3><p>{dossier.wrench}</p><a className="source-link" href={dossier.source} target="_blank" rel="noreferrer">{dossier.sourceName} ↗</a></Dialog>}
 {about&&<Dialog title="Learn by making the robot work." onClose={()=>setAbout(false)}><p className="lead">A robotics challenge for each day of December. Day 1 is playable; the other doors show the planned curriculum.</p><h3>Two challenges, two sleigh parts</h3><p>Solve the clean world, then the real-world wrench. Each earns a robotic part for your sleigh.</p><h3>Small enough to finish</h3><p>Day 1 takes about 30–45 minutes. Later missions aim for 1–2 hours with starter scaffolding; Christmas Day is a shorter finale. No hardware required.</p><h3>What runs here</h3><p>Python and deterministic 2D physics run locally. Santa's Intern Bot is a fixed PD baseline, not a live model. There is no cloud verifier, shared leaderboard or MCP endpoint. GitHub sign-in saves parts, best scores and code to your account. Personal scores are not tamper-proof.</p></Dialog>}</>
}
