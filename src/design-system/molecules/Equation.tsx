import { useState } from 'react'
import Button from '../primitives/Button'
import Dialog from '../primitives/Dialog'
import MathText from '../primitives/MathText'
import Icon from '../primitives/Icon'
export default function Equation({tex,words,origin,reference,href}:{tex:string;words:string;origin:string;reference:string;href:string}){
 const [open,setOpen]=useState(false)
 return <><Button variant="equation" aria-label="Explain the hinge dynamics equation" aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><MathText tex={tex}/></Button>{open&&<Dialog title="The hinge dynamics" onClose={()=>setOpen(false)}><MathText tex={tex}/><h3>In words</h3><p>{words}</p><h3>Origin</h3><p>{origin}</p><h3>Reference</h3><a className="source-link" href={href} target="_blank" rel="noreferrer">{reference} <Icon name="external" size={12}/></a></Dialog>}</>
}
