import { useEffect, useId, useRef, type ReactNode } from 'react'
import Button from './Button'
import Icon from './Icon'
export default function Dialog({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
 const ref=useRef<HTMLDialogElement>(null),label=useId()
 useEffect(()=>{const d=ref.current;const previous=document.activeElement as HTMLElement;d?.showModal();return()=>{d?.close();previous?.focus()}},[])
 return <dialog className="ds-dialog" ref={ref} aria-labelledby={label} onCancel={e=>{e.preventDefault();onClose()}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose()}}}><div className="ds-dialog-heading"><h2 id={label}>{title}</h2><Button variant="icon" onClick={onClose} aria-label="Close dialog"><Icon name="close" size={20}/></Button></div>{children}</dialog>
}
