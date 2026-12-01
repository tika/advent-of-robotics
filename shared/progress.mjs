export const STARTER=`# Return torque, clipped to [-6, 6] N·m.
# Angles in radians. dt in seconds.

def step(obs, dt):
    return 0.0
`
export const emptyProgress=()=>({parts:[],best:{},code:STARTER})

// The season uses UTC, not the visitor's clock/time zone. Later years retain access.
export function releasedDay(date=new Date()){
  if(date.getUTCFullYear()<2026)return 0
  if(date.getUTCFullYear()>2026)return 25
  return date.getUTCMonth()<11?0:Math.min(25,date.getUTCDate())
}
export function activeDay(parts){
  let day=1
  while(day<=25&&parts.includes(day*2-1)&&parts.includes(day*2))day++
  return day
}
export function doorAccess(day,parts,released){
  if(day>released)return `Opens Dec ${day}`
  const active=activeDay(parts)
  return day>active?`Finish door ${String(active).padStart(2,'0')}`:null
}
export function validateProgress(value){
  if(!value||typeof value!=='object'||Array.isArray(value))return false
  if(!Array.isArray(value.parts)||value.parts.length>50||!value.parts.every(p=>Number.isInteger(p)&&p>=1&&p<=50))return false
  if(!value.best||typeof value.best!=='object'||Array.isArray(value.best)||Object.entries(value.best).some(([k,v])=>!/^([1-9]|[1-4][0-9]|50)$/.test(k)||!Number.isInteger(v)||v<0||v>1000))return false
  return typeof value.code==='string'&&value.code.length<=12000
}
export function mergeProgress(current,incoming,released,liveDays=[1]){
  const parts=new Set(current.parts)
  for(const part of [...incoming.parts].sort((a,b)=>a-b)){
    const day=Math.ceil(part/2)
    if(!liveDays.includes(day)||doorAccess(day,[...parts],released)||part%2===0&&!parts.has(part-1))continue
    parts.add(part)
  }
  const best={...current.best}
  for(const [key,score] of Object.entries(incoming.best))if(parts.has(Number(key)))best[key]=Math.max(best[key]||0,score)
  return {parts:[...parts].sort((a,b)=>a-b),best,code:incoming.code}
}
