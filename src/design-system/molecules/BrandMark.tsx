import {ElfFace} from './ElfBuddy'
export default function BrandMark(){
 return <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
  <rect className="brand-frame" x="3" y="3" width="58" height="58" rx="12"/>
  <g transform="translate(8 9) scale(.75)"><ElfFace mood="happy"/></g>
  <path className="brand-door" d="M40 8h16a5 5 0 0 1 5 5v38a5 5 0 0 1-5 5H40l-6-4V12z"/>
  <circle className="brand-knob" cx="40" cy="33" r="2.4"/>
 </svg>
}
