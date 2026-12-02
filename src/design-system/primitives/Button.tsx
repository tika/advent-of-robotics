import type { ButtonHTMLAttributes } from 'react'
export type ButtonProps=ButtonHTMLAttributes<HTMLButtonElement>&{variant?:'primary'|'secondary'|'ghost'|'text'|'danger'|'tab'|'icon'|'equation';selected?:boolean}
export default function Button({variant='ghost',selected=false,className='',type='button',...props}:ButtonProps){return <button {...props} type={type} aria-pressed={variant==='tab'?selected:undefined} data-variant={variant} data-selected={selected||undefined} className={`ds-button ${className}`}/>}
