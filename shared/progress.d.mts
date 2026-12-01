export type Progress={parts:number[];best:Record<string,number>;code:string}
export const STARTER:string
export function emptyProgress():Progress
export function releasedDay(date?:Date):number
export function activeDay(parts:number[]):number
export function doorAccess(day:number,parts:number[],released:number):string|null
export function validateProgress(value:unknown):value is Progress
export function mergeProgress(current:Progress,incoming:Progress,released:number,liveDays?:number[]):Progress
