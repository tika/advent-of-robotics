import {emptyProgress,STARTER} from '../../shared/progress.mjs'
export type {Progress} from '../../shared/progress.mjs'
import type {Progress} from '../../shared/progress.mjs'
export function readSaved():Progress{
 try{const s=JSON.parse(localStorage.getItem('aor-progress-v1')||'{}');return {
  parts:[...new Set<number>((Array.isArray(s.parts)?s.parts:Array.isArray(s.stars)?s.stars:[]).filter((v:unknown)=>Number.isInteger(v)&&Number(v)>=1&&Number(v)<=50))],
  best:s.best&&typeof s.best==='object'&&!Array.isArray(s.best)?Object.fromEntries(Object.entries(s.best).filter(([k,v])=>/^(?:[1-9]|[1-4][0-9]|50)$/.test(k)&&Number.isInteger(v)&&Number(v)>=0&&Number(v)<=1000)) as Record<string,number>:{},
  code:typeof s.code==='string'?s.code.slice(0,12000):(localStorage.getItem('aor-code-v1')??STARTER).slice(0,12000)
 }}catch{return emptyProgress()}
}
