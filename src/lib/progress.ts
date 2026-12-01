export type Progress={stars:number[];best:Record<string,number>}
export function readSaved():Progress{try{const s=JSON.parse(localStorage.getItem('aor-progress-v1')||'{}');return {stars:Array.isArray(s.stars)?s.stars.filter((v:unknown)=>v===1||v===2):[],best:s.best&&typeof s.best==='object'?s.best:{}}}catch{return {stars:[],best:{}}}}
