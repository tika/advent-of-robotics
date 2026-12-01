import {useId} from 'react'
export default function CodeEditor({value,onValueChange,onRun,disabled=false}:{value:string;onValueChange:(value:string)=>void;onRun:()=>void;disabled?:boolean}){
 const id=useId()
 return <div className="ds-code-editor"><div className="ds-line-numbers" aria-hidden="true">{value.split('\n').map((_,i)=><div key={i}>{i+1}</div>)}</div><textarea id={id} name="code" className="ds-code-input" aria-label="Python controller code" value={value} spellCheck={false} disabled={disabled} onChange={e=>onValueChange(e.target.value.slice(0,12000))} onKeyDown={e=>{if(e.key==='Tab'){e.preventDefault();const t=e.currentTarget,a=t.selectionStart,b=t.selectionEnd;onValueChange(value.slice(0,a)+'    '+value.slice(b));requestAnimationFrame(()=>{t.selectionStart=t.selectionEnd=a+4})}if((e.metaKey||e.ctrlKey)&&e.key==='Enter'){e.preventDefault();if(!disabled)onRun()}}}/></div>
}
