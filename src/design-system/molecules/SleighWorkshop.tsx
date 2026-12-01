export default function SleighWorkshop({servo,damper}:{servo:boolean;damper:boolean}){
 return <div className="sleigh-workshop">
  <img className="workshop-art" src="/workshop.webp" width="1536" height="1024" alt="Two little workshop robots assemble a forest-green sleigh, with motors, sensors and gifts in an exploded engineering drawing."/>
  <svg className="sleigh-fittings" viewBox="0 0 1536 1024" aria-label={`Hinge servo ${servo?'fitted':'missing'}; stiction damper ${damper?'fitted':'missing'}`}>
   <g className={servo?'fitting fitted':'fitting'} transform="translate(1050 385)">
    <path d="M-16 28V-22H80V28Z M0-22V-35H63V-22 M80-11H101V13H80"/><circle cx="37" cy="3" r="19"/><circle cx="37" cy="3" r="5"/>
   </g>
   <g className={damper?'fitting fitted':'fitting'} transform="translate(1200 380)">
    <path d="M0 0H100 M100-13V13H161V-13Z M161 0H210 M-8-12V12 M218-12V12 M108-13L117 13 126-13 135 13 144-13 153 13"/>
   </g>
  </svg>
  <div className="fitting-status"><span data-earned={servo}>{servo?'✓':'○'} Hinge Servo</span><span data-earned={damper}>{damper?'✓':'○'} Stiction Damper</span></div>
 </div>
}
