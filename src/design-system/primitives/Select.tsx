import type { SelectHTMLAttributes } from 'react'
type SelectProps=SelectHTMLAttributes<HTMLSelectElement>&{variant?:'default'|'quiet'}
export default function Select({className='',variant='default',...props}:SelectProps){return <select {...props} data-variant={variant} className={`ds-select ${className}`}/>}
