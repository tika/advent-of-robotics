export type ElfMood='idle'|'think'|'cheer'|'oops'
const label:Record<ElfMood,string>={idle:'Workshop elf waving',think:'Workshop elf thinking',cheer:'Workshop elf cheering',oops:'Workshop elf looking worried'}
export default function ElfBuddy({mood}:{mood:ElfMood}){
 return <img key={mood} className="elf-buddy" data-mood={mood} src={`/elf/elf-${mood}.webp`} width="256" height="256" alt={label[mood]}/>
}
