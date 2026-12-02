export type ElfMood='cheer'|'oops'
const label:Record<ElfMood,string>={cheer:'Workshop elf cheering',oops:'Workshop elf looking worried'}
export function ElfFace({mood}:{mood:ElfMood|'happy'}){
 return <>
  <path className="elf-ear" d="M14 34 2 26l13-1zM50 34l12-8-13-1z"/>
  <rect className="elf-head" x="12" y="22" width="40" height="34" rx="13"/>
  <rect className="elf-visor" x="17" y="28" width="30" height="21" rx="9"/>
  {mood==='oops'
   ?<><circle className="elf-eye" cx="26" cy="38" r="3.2"/><circle className="elf-eye" cx="38" cy="38" r="3.2"/><path className="elf-line" d="M28 45q4-2.5 8 0"/></>
   :<><path className="elf-line" d="M22.5 39q3.5-5 7 0M34.5 39q3.5-5 7 0"/>{mood==='cheer'&&<path className="elf-line" d="M28.5 43.5q3.5 3 7 0"/>}</>}
  <path className="elf-hat" d="M12 25q2-19 24-21 13 1 20 13l-6 2q-6-8-14-7-12 2-14 13z"/>
  <rect className="elf-band" x="10" y="20" width="44" height="7" rx="3.5"/>
  <circle className="elf-bell" cx="54" cy="19" r="4"/>
 </>
}
export default function ElfBuddy({mood}:{mood:ElfMood}){
 return <svg key={mood} className="elf-buddy" data-mood={mood} viewBox="0 0 64 60" role="img" aria-label={label[mood]}><ElfFace mood={mood}/></svg>
}
