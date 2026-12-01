import type { SelectHTMLAttributes } from 'react'
export default function Select({className='',...props}:SelectHTMLAttributes<HTMLSelectElement>){return <select {...props} className={`ds-select ${className}`}/>}
