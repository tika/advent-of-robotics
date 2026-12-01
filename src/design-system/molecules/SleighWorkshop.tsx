export default function SleighWorkshop({servo,damper}:{servo:boolean;damper:boolean}){
 return <div className="sleigh-workshop">
  <div className="workshop-frame">
   <img className="workshop-art" src="/hero.webp" width="1536" height="1024" alt="Two robot elves build a green sleigh; a servo, a spring damper and a present float beside it."/>
   <svg className="sleigh-fittings" viewBox="0 0 1536 1024" aria-label={`Hinge servo ${servo?'fitted':'missing'}; stiction damper ${damper?'fitted':'missing'}`}>
    <ellipse className={servo?'fitting fitted':'fitting'} cx="1356" cy="266" rx="112" ry="74"/>
    <ellipse className={damper?'fitting fitted':'fitting'} cx="1324" cy="516" rx="72" ry="102"/>
   </svg>
  </div>
  <div className="fitting-status"><span data-earned={servo}>{servo?'✓':'○'} Hinge Servo</span><span data-earned={damper}>{damper?'✓':'○'} Stiction Damper</span></div>
 </div>
}
