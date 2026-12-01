export type Progress={parts:number[];best:Record<string,number>}
export function readSaved():Progress{
 try{const s=JSON.parse(localStorage.getItem('aor-progress-v1')||'{}');return {
  parts:[...new Set<number>((Array.isArray(s.parts)?s.parts:Array.isArray(s.stars)?s.stars:[]).filter((v:unknown)=>Number.isInteger(v)&&Number(v)>=1&&Number(v)<=50))],
  best:s.best&&typeof s.best==='object'?s.best:{}
 }}catch{return {parts:[],best:{}}}
}
